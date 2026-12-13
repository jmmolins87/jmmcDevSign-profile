import Link from "next/link";
import { Suspense } from "react";

import { SurfaceHeader } from "@/app/[locale]/_components/surface-header";
import { listEditorialUsers } from "@/app/[locale]/admin/users/user-directory";
import { UsersTable } from "@/app/[locale]/admin/users/users-table";
import { managedAuthText } from "@/app/[locale]/auth/managed-copy";
import { ProtectedSurface } from "@/app/[locale]/auth/protected-surface";
import { RefreshAuthStatus } from "@/app/[locale]/login/pending-panel";
import { ErrorState } from "@/app/components/ui";
import { isLocale, type Locale } from "@/app/lib/i18n";
import { createServerSupabaseClient } from "@/app/lib/supabase/server";
import { getEditorialAccess } from "@/app/lib/supabase/session";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const adminRoles = ["admin"] as const;

async function Directory({ locale, searchParams }: { locale: Locale; searchParams: SearchParams }) {
  const client = await createServerSupabaseClient();
  const access = await getEditorialAccess(client);
  if (access.status !== "active" || access.role !== "admin") {
    return <ProtectedSurface access={access} allowedRoles={adminRoles} />;
  }

  const { page: value } = await searchParams;
  const currentPage = typeof value === "string" && /^[1-9]\d{0,7}$/.test(value) ? Number(value) : 1;
  const directory = await listEditorialUsers(client, currentPage).catch(() => null);
  if (!directory) {
    return <ErrorState action={<RefreshAuthStatus />} title={managedAuthText(locale, "Acceso temporalmente no disponible")} message={managedAuthText(locale, "No se pudo consultar la lista de usuarios.")} />;
  }
  const base = `/${locale}/admin/users`;
  return (
    <>
      <UsersTable administratorId={access.userId} users={directory.users} />
      {currentPage > 1 || directory.nextPage ? (
        <nav aria-label={managedAuthText(locale, "Paginación de usuarios")} className="flex flex-wrap gap-space-md text-body-sm underline">
          {currentPage > 1 ? <Link href={`${base}?page=${currentPage - 1}`}>{managedAuthText(locale, "Anterior")}</Link> : null}
          {directory.nextPage ? <Link href={`${base}?page=${directory.nextPage}`}>{managedAuthText(locale, "Siguiente")}</Link> : null}
        </nav>
      ) : null}
    </>
  );
}

export default async function EditorialUsersPage({ params, searchParams }: PageProps<"/[locale]/admin/users">) {
  const { locale: value } = await params;
  const locale = isLocale(value) ? value : "es";
  return (
    <main className="min-h-[calc(100svh-4rem)] bg-surface-lowest px-margin py-space-2xl sm:px-margin-tablet lg:px-margin-desktop">
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] gap-space-xl">
        <SurfaceHeader
          description={managedAuthText(locale, "Gestiona el acceso y la activación de las cuentas editoriales.")}
          eyebrow={managedAuthText(locale, "Administración")}
          id="editorial-users-title"
          title={managedAuthText(locale, "Usuarios registrados")}
        />
        <Suspense fallback={<p role="status">{managedAuthText(locale, "Cargando usuarios…")}</p>}>
          <Directory locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
