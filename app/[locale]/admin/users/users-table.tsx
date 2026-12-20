"use client";

import { useActionState, useMemo, useState } from "react";

import { adminCopy } from "@/app/[locale]/admin/_components/admin-copy";
import { updateEditorialUser } from "@/app/[locale]/admin/users/actions";
import { useLocale } from "@/app/lib/locale-context";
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
  const locale = useLocale();
  const copy = adminCopy[locale];
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const visibleUsers = useMemo(() => users.filter((user) =>
    (query.trim() === "" || (user.email ?? "").toLowerCase().includes(query.trim().toLowerCase())) &&
    (statusFilter === "all" || user.status === statusFilter || (statusFilter === "blocked" && user.blocked)) &&
    (roleFilter === "all" || user.role === roleFilter),
  ), [users, query, statusFilter, roleFilter]);
  const formatDate = (value: string | null) => value
    ? new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", { dateStyle: "medium" }).format(new Date(value))
    : copy.never;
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
    { header: copy.lastSignIn, key: "lastSignIn", render: ({ lastSignInAt }) => formatDate(lastSignInAt) },
    { header: copy.created, key: "created", render: ({ createdAt }) => formatDate(createdAt) },
    { header: t("Acciones"), key: "actions", render: (user) => user.id === administratorId || user.role === "admin"
      ? t("Cuenta protegida")
      : (
        <form action={submit} className="flex flex-wrap gap-space-xs">
          <input name="userId" type="hidden" value={user.id} />
          {user.status === "active" && (user.role === "editor" || user.role === "revisor") ? (
            <>
              <select
                aria-label={copy.changeRole}
                className="min-h-9 border border-border bg-surface px-space-sm text-body-sm text-on-surface"
                defaultValue={user.role}
                name="role"
              >
                <option value="editor">{copy.editor}</option>
                <option value="revisor">{copy.revisor}</option>
              </select>
              <Button disabled={pending} name="userAction" size="sm" type="submit" value="change-role" variant="secondary">
                {copy.changeRole}
              </Button>
            </>
          ) : null}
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
      <div className="flex flex-wrap gap-space-sm">
        <input
          aria-label={copy.searchUsers}
          className="min-h-11 flex-1 border border-border bg-surface px-space-md text-body-sm text-on-surface"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={copy.searchUsers}
          type="search"
          value={query}
        />
        <select
          aria-label={copy.allStatuses}
          className="min-h-11 border border-border bg-surface px-space-md text-body-sm text-on-surface"
          onChange={(event) => setStatusFilter(event.target.value)}
          value={statusFilter}
        >
          <option value="all">{copy.allStatuses}</option>
          {Object.entries(statuses).map(([value, label]) => (
            <option key={value} value={value}>{t(label)}</option>
          ))}
          <option value="blocked">{t("Bloqueada")}</option>
        </select>
        <select
          aria-label={copy.allRoles}
          className="min-h-11 border border-border bg-surface px-space-md text-body-sm text-on-surface"
          onChange={(event) => setRoleFilter(event.target.value)}
          value={roleFilter}
        >
          <option value="all">{copy.allRoles}</option>
          {Object.entries(roles).map(([value, label]) => (
            <option key={value} value={value}>{t(label)}</option>
          ))}
        </select>
      </div>
      <DataTable caption={t("Usuarios registrados")} columns={columns} emptyMessage={t("No hay usuarios en esta página.")} getRowKey={({ id }) => id} rows={visibleUsers} />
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
