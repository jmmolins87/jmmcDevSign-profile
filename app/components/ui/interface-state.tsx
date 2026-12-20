import { useId, type ReactNode } from "react";

export function LoadingState({ label = "Cargando datos", variant = "inline" }: { label?: string; variant?: "inline" | "page" }) {
  const page = variant === "page";

  return (
    <div
      aria-label={label}
      className={`flex items-center justify-center ${page ? "min-h-[40svh] flex-col" : "py-space-lg"}`}
      data-brand-loader=""
      role="status"
    >
      <span aria-hidden="true" className="animate-pulse font-mono text-headline-md tracking-[0.08em] text-accent">
        {"{JM}"}
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export type EmptyStateProps = {
  action?: ReactNode;
  message: string;
  title: string;
};

export function EmptyState({ action, message, title }: EmptyStateProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="grid gap-space-md border border-border p-space-lg">
      <p className="font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">{/* taste-skill-ignore: technical state token from DESIGN.md */}Estado / vacío</p>
      <h2 className="font-headline text-headline-md uppercase text-primary" id={titleId}>{title}</h2>
      <p className="text-body-md text-on-surface-variant">{message}</p>
      {action}
    </section>
  );
}

export type ErrorStateProps = {
  action?: ReactNode;
  message: string;
  title?: string;
};

export function ErrorState({ action, message, title = "No se pudo completar la operación" }: ErrorStateProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="grid gap-space-md border border-error p-space-lg" role="alert">
      <p className="font-mono text-mono-code uppercase tracking-[0.08em] text-error">{/* taste-skill-ignore: technical state token from DESIGN.md */}Estado / error</p>
      <h2 className="font-headline text-headline-md uppercase text-primary" id={titleId}>{title}</h2>
      <p className="text-body-md text-on-surface-variant">{message}</p>
      {action}
    </section>
  );
}
