"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { signOut } from "@/app/[locale]/auth/actions";
import { useLocale } from "@/app/lib/locale-context";

export type AccountMenuProps = {
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: "admin" | "editor" | "revisor" | null;
};

export function initialsFor(name: string | null, email: string): string {
  const source = (name?.trim() || email.split("@")[0] || "?").replace(/[._-]+/g, " ");
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function AccountMenu({ email, name, avatarUrl, role }: AccountMenuProps) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const es = locale === "es";
  const labels = {
    account: es ? "Mi cuenta" : "My account",
    editor: es ? "Editor del blog" : "Blog editor",
    admin: es ? "Administración" : "Administration",
    signOut: es ? "Cerrar sesión" : "Sign out",
    menu: es ? `Cuenta de ${name ?? email}` : `Account for ${name ?? email}`,
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex min-h-11 items-center px-space-md font-headline text-label-caps uppercase tracking-[0.08em] text-on-surface-variant hover:bg-surface-high hover:text-primary focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={labels.menu}
        className="flex size-11 shrink-0 items-center justify-center overflow-hidden border border-accent bg-surface font-mono text-[0.7rem] font-bold text-on-surface lg:size-10"
        onClick={() => setOpen((value) => !value)}
        ref={buttonRef}
        type="button"
      >
        {avatarUrl ? (
          <Image alt="" className="size-full object-cover" height={40} src={avatarUrl} unoptimized width={40} />
        ) : (
          initialsFor(name, email)
        )}
      </button>
      {open ? (
        <div
          className="absolute right-0 top-full z-[80] mt-space-sm grid w-60 border border-border bg-surface shadow-2xl"
          role="menu"
        >
          <p className="wrap-anywhere border-b border-border px-space-md py-space-sm font-mono text-mono-code text-on-surface-variant">
            {name ?? email}
            {role ? <span className="block uppercase text-accent">{role}</span> : null}
          </p>
          <Link className={itemClass} href={`/${locale}/login`} onClick={() => setOpen(false)} role="menuitem">
            {labels.account}
          </Link>
          {role ? (
            <Link className={itemClass} href={`/${locale}/blog/editor`} onClick={() => setOpen(false)} role="menuitem">
              {labels.editor}
            </Link>
          ) : null}
          {role === "admin" ? (
            <Link className={itemClass} href={`/${locale}/admin`} onClick={() => setOpen(false)} role="menuitem">
              {labels.admin}
            </Link>
          ) : null}
          <form action={async () => { await signOut(); setOpen(false); }}>
            <button className={`${itemClass} w-full text-left`} role="menuitem" type="submit">
              {labels.signOut}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
