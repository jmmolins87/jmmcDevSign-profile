import "server-only";

import { cookies } from "next/headers";
import Link from "next/link";
import { cache } from "react";

import { AccountMenu } from "@/app/[locale]/_components/account-menu";
import type { Locale } from "@/app/lib/i18n";
import { hasSupabaseSessionCookie } from "@/app/lib/supabase/auth-cookie";
import { readSupabaseRuntimeEnv } from "@/app/lib/supabase/env";
import { createServerSupabaseClient } from "@/app/lib/supabase/server";
import { getEditorialAccess } from "@/app/lib/supabase/session";

const loadAccount = cache(async () => {
  const { url, publishableKey } = readSupabaseRuntimeEnv();
  if (!url || !publishableKey || !hasSupabaseSessionCookie(url, (await cookies()).getAll())) return null;
  try {
    const client = await createServerSupabaseClient();
    const [{ data }, access] = await Promise.all([client.auth.getUser(), getEditorialAccess(client)]);
    const user = data.user;
    if (!user?.email) return null;
    const metadata = user.user_metadata ?? {};
    const name = [metadata.full_name, metadata.name].find(
      (value): value is string => typeof value === "string" && value.trim() !== "",
    ) ?? null;
    const avatarUrl = [metadata.avatar_url, metadata.picture].find(
      (value): value is string => typeof value === "string" && /^https:\/\//.test(value),
    ) ?? null;
    return {
      email: user.email,
      name,
      avatarUrl,
      role: access.status === "active" ? access.role : null,
    };
  } catch {
    return null;
  }
});

/**
 * Server-resolved header account control: avatar menu when signed in,
 * otherwise the usual "Acceder" link. No client-side flash either way.
 */
export async function AccountNavigation({ locale, className }: { locale: Locale; className?: string }) {
  const account = await loadAccount();
  if (!account) {
    return (
      <Link
        className={
          className ??
          "inline-flex min-h-10 items-center border border-border px-space-md font-headline text-label-caps uppercase tracking-[0.08em] text-on-surface-variant hover:border-accent hover:text-primary"
        }
        href={`/${locale}/login`}
      >
        [ {locale === "es" ? "Acceder" : "Access"} ]
      </Link>
    );
  }
  return <AccountMenu {...account} />;
}
