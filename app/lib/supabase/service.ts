import "server-only";

import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/app/lib/supabase/database.types";
import { requireSupabaseRuntimeEnv } from "@/app/lib/supabase/env";

export function createServiceSupabaseClient() {
  const { url } = requireSupabaseRuntimeEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!secretKey?.startsWith("sb_secret_")) throw new Error("Configure a secret SUPABASE_SECRET_KEY.");
  return createClient<Database>(url, secretKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
}
