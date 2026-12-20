import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { UserRole } from "@/app/[locale]/auth/roles";
import type { Database } from "@/app/lib/supabase/database.types";
import { createServiceSupabaseClient } from "@/app/lib/supabase/service";

export type EditorialUser = {
  id: string;
  email: string | null;
  role: UserRole | null;
  blocked: boolean;
  status: "unconfirmed" | "registered" | "pending" | "approved" | "active" | "rejected";
  lastSignInAt: string | null;
  createdAt: string | null;
};

export async function listEditorialUsers(client: SupabaseClient<Database>, page: number) {
  const { data, error } = await createServiceSupabaseClient().auth.admin.listUsers({ page, perPage: 25 });
  if (error) throw error;

  const ids = data.users.map(({ id }) => id);
  if (ids.length === 0) return { users: [], lastPage: data.lastPage, nextPage: data.nextPage };

  const [memberships, requests] = await Promise.all([
    client.from("memberships").select("user_id,role,status").in("user_id", ids),
    client.from("registration_requests").select("user_id,status").in("user_id", ids),
  ]);
  if (memberships.error || requests.error) throw new Error("Could not load editorial user statuses.");

  const membershipByUser = new Map(memberships.data.map((membership) => [membership.user_id, membership]));
  const requestByUser = new Map(requests.data.map((request) => [request.user_id, request.status]));
  const users: EditorialUser[] = data.users.map((user) => {
    const membership = membershipByUser.get(user.id);
    const blocked = Boolean(user.banned_until && Date.parse(user.banned_until) > Date.now());
    const status = membership?.status === "active" ? "active"
      : requestByUser.get(user.id) ?? (user.email_confirmed_at ? "registered" : "unconfirmed");
    return { id: user.id, email: user.email ?? null, role: membership?.role ?? null, blocked, status, lastSignInAt: user.last_sign_in_at ?? null, createdAt: user.created_at ?? null };
  });
  return { users, lastPage: data.lastPage, nextPage: data.nextPage };
}
