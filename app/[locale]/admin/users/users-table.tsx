"use client";

import { useActionState, useState } from "react";

import { updateEditorialUser } from "@/app/[locale]/admin/users/actions";
import type { EditorialUser } from "@/app/[locale]/admin/users/user-directory";
import { initialAuthFeedback } from "@/app/[locale]/auth/managed-types";
import { useManagedAuthCopy } from "@/app/[locale]/auth/use-managed-auth-copy";
import { AuthFeedback } from "@/app/[locale]/login/auth-feedback";
import { Badge, Button, DataTable, InputField, Modal, type DataTableColumn } from "@/app/components/ui";

const roles = { admin: "Administrador", editor: "Editor", revisor: "Revisor" } as const;
const statuses = {
  unconfirmed: "Correo por confirmar",
  registered: "Cuenta registrada",
  pending: "Pendiente de revisión",
  approved: "Pendiente de activación",
  active: "Activa",
  rejected: "Rechazada",
} as const;

export function UsersTable({ users, administratorId }: { users: readonly EditorialUser[]; administratorId: string }) {
  const t = useManagedAuthCopy();
  const [deleteTarget, setDeleteTarget] = useState<EditorialUser | null>(null);
  const [feedback, submit, pending] = useActionState(async (previous: typeof initialAuthFeedback, form: FormData) => {
    const result = await updateEditorialUser(previous, form);
    if (form.get("userAction") === "delete-user" && result.status === "success") setDeleteTarget(null);
    return result;
  }, initialAuthFeedback);

  const columns: readonly DataTableColumn<EditorialUser>[] = [
    { header: t("Correo electrónico"), key: "email", render: ({ email }) => <span className="wrap-anywhere">{email ?? t("Sin correo")}</span> },
    { header: t("Rol"), key: "role", render: ({ role }) => role ? t(roles[role]) : "—" },
    { header: t("Estado"), key: "status", render: ({ blocked, status }) => (
      <Badge variant={blocked ? "error" : status === "active" ? "active" : "neutral"}>
        {t(blocked ? "Bloqueada" : statuses[status])}
      </Badge>
    ) },
    { header: t("Acciones"), key: "actions", render: (user) => user.id === administratorId || user.role === "admin"
      ? t("Cuenta protegida")
      : (
        <form action={submit} className="flex flex-wrap gap-space-xs">
          <input name="userId" type="hidden" value={user.id} />
          <Button disabled={pending} name="userAction" size="sm" type="submit" value={user.blocked ? "unblock-user" : "block-user"} variant="secondary">
            {t(user.blocked ? "Desbloquear" : "Bloquear")}
          </Button>
          {user.status === "approved" && !user.blocked ? (
            <Button disabled={pending} name="userAction" size="sm" type="submit" value="resend-user-code" variant="secondary">
              {t("Reenviar código")}
            </Button>
          ) : null}
          <Button disabled={pending} onClick={() => setDeleteTarget(user)} size="sm" variant="danger">
            {t("Eliminar cuenta")}
          </Button>
        </form>
      ),
    },
  ];

  return (
    <div className="grid gap-space-md">
      {!deleteTarget ? <AuthFeedback feedback={feedback} /> : null}
      <DataTable caption={t("Usuarios registrados")} columns={columns} emptyMessage={t("No hay usuarios en esta página.")} getRowKey={({ id }) => id} rows={users} />
      <Modal
        description={t("Se eliminará la cuenta y se conservarán sus publicaciones y borradores.")}
        onClose={() => { if (!pending) setDeleteTarget(null); }}
        open={deleteTarget !== null}
        title={t("Eliminar cuenta")}
      >
        {deleteTarget ? (
          <form action={submit} className="grid gap-space-md">
            <p className="wrap-anywhere font-mono text-body-sm">{deleteTarget.email ?? deleteTarget.id}</p>
            <input name="userId" type="hidden" value={deleteTarget.id} />
            <input name="userAction" type="hidden" value="delete-user" />
            <InputField autoComplete="off" disabled={pending} label={t("Identificador de la cuenta")} name="confirmation" required />
            <AuthFeedback feedback={feedback} />
            <div className="flex flex-wrap gap-space-sm">
              <Button disabled={pending} type="submit" variant="danger">{t("Confirmar eliminación")}</Button>
              <Button disabled={pending} onClick={() => setDeleteTarget(null)} variant="secondary">{t("Cancelar")}</Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
