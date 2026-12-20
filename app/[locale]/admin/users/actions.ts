"use server";

import { refresh } from "next/cache";

import { queueMembershipMail } from "@/app/[locale]/auth/membership-data";
import { isRequestId, type AuthActionFeedback } from "@/app/[locale]/auth/managed-types";
import { resendMembershipCode } from "@/app/lib/supabase/membership-operations";
import { createServiceSupabaseClient } from "@/app/lib/supabase/service";
import { getEditorialAccess } from "@/app/lib/supabase/session";

const blockDuration = "876000h";

function failed(message: string): AuthActionFeedback {
  return { status: "error", message };
}

export async function updateEditorialUser(_previous: AuthActionFeedback, form: FormData): Promise<AuthActionFeedback> {
  const access = await getEditorialAccess();
  if (access.status !== "active" || access.role !== "admin") return failed("Acceso no autorizado");

  const userId = form.get("userId");
  const action = form.get("userAction");
  if (!isRequestId(userId) || userId === access.userId ||
      (action !== "block-user" && action !== "unblock-user" && action !== "delete-user" && action !== "resend-user-code" && action !== "change-role")) {
    return failed("Selecciona una cuenta y una acción válidas.");
  }
  const actorId = access.userId;
  const targetId = userId;
  const event = action;

  try {
    const service = createServiceSupabaseClient();
    async function audit(result: "applied" | "cooldown" | "not-eligible" | "unavailable") {
      const { error } = await service.rpc("record_editorial_user_action", {
        p_actor_id: actorId, p_user_id: targetId, p_action: event, p_result: result,
      });
      if (error) console.warn("[admin-users] audit unavailable", { action, result });
    }

    if (action === "change-role") {
      const role = form.get("role");
      if (role !== "editor" && role !== "revisor") return failed("Selecciona un rol válido.");
      const { data, error } = await (service as unknown as {
        rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
      }).rpc("change_editorial_role", { p_actor_id: actorId, p_user_id: targetId, p_role: role });
      if (error || data !== "applied") {
        return failed(data === "protected"
          ? "La cuenta administradora está protegida."
          : "No se pudo cambiar el rol. La migración del panel debe estar aplicada y la cuenta activa.");
      }
      refresh();
      return { status: "success", message: "Rol actualizado." };
    }

    let message: string;
    switch (action) {
      case "delete-user": {
        const { data, error } = await service.auth.admin.getUserById(userId);
        const confirmation = form.get("confirmation");
        if (error || !data.user) return failed("No se pudo encontrar la cuenta.");
        if (typeof confirmation !== "string" || confirmation.trim().toLowerCase() !== (data.user.email ?? userId).toLowerCase()) {
          return failed("Escribe el identificador de la cuenta para confirmar su eliminación.");
        }
        const { error: deleteError } = await service.auth.admin.deleteUser(userId);
        if (deleteError) {
          await audit("unavailable");
          return failed("No se pudo eliminar la cuenta. Sus publicaciones se conservan.");
        }
        message = "Cuenta eliminada.";
        break;
      }
      case "resend-user-code": {
        const result = await resendMembershipCode(userId);
        if (result !== "issued") {
          await audit(result);
          return failed(result === "cooldown"
            ? "Espera 60 segundos desde el último envío antes de pedir otro código."
            : "Esta cuenta no tiene una activación pendiente disponible.");
        }
        queueMembershipMail();
        message = "Hemos programado el envío de un nuevo código.";
        break;
      }
      case "block-user":
      case "unblock-user": {
        const blocked = action === "block-user";
        const { error } = await service.auth.admin.updateUserById(userId, { ban_duration: blocked ? blockDuration : "none" });
        if (error) {
          await audit("unavailable");
          return failed("No se pudo cambiar el bloqueo de la cuenta.");
        }
        message = blocked ? "Cuenta bloqueada." : "Cuenta desbloqueada.";
        break;
      }
    }

    await audit("applied");
    refresh();
    return { status: "success", message };
  } catch {
    return failed("No se pudo completar la operación. Inténtalo de nuevo.");
  }
}
