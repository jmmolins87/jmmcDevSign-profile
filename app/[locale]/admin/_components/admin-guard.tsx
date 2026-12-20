import "server-only";

import { ProtectedSurface } from "@/app/[locale]/auth/protected-surface";
import { createServerSupabaseClient } from "@/app/lib/supabase/server";
import { getEditorialAccess, type EditorialAccess } from "@/app/lib/supabase/session";

export const adminRoles = ["admin"] as const;

export type AdminGuard =
  | { ok: true; access: Extract<EditorialAccess, { status: "active" }> }
  | { ok: false; element: React.ReactElement };

/** Returns the active admin access, or the protected surface to render. */
export async function requireAdmin(): Promise<AdminGuard> {
  const client = await createServerSupabaseClient();
  const access = await getEditorialAccess(client);
  if (access.status !== "active" || access.role !== "admin") {
    return { ok: false, element: <ProtectedSurface access={access} allowedRoles={adminRoles} /> };
  }
  return { ok: true, access };
}
