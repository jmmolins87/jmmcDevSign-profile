import { notFound } from "next/navigation";
import { legalDocuments } from "@/app/[locale]/legal/legal-content";
import { isLocale } from "@/app/lib/i18n";
import { legalSlugs, type LegalPageKey } from "@/app/lib/legal-paths";

export function legalMetadata(locale: string, key: LegalPageKey) {
  if (!isLocale(locale)) return {};
  const document = legalDocuments[locale][key];
  return { title: `${document.title} — JMMC DevSign`, description: document.intro };
}

export function LegalPage({ locale, pageKey }: { locale: string; pageKey: LegalPageKey }) {
  if (!isLocale(locale)) notFound();
  const document = legalDocuments[locale][pageKey];
  return (
    <main className="mx-auto w-full max-w-[var(--layout-content-max)] px-margin py-space-xl sm:px-margin-tablet lg:px-margin-desktop">
      <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent">{document.eyebrow}</p>
      <h1 className="mt-space-sm font-headline text-headline-lg uppercase text-primary">{document.title}</h1>
      <p className="mt-space-sm font-mono text-mono-code uppercase text-on-surface-variant">{document.updated}</p>
      <p className="mt-space-lg max-w-3xl text-body-lg leading-relaxed text-on-surface-variant">{document.intro}</p>
      <div className="mt-space-xl grid max-w-3xl gap-space-lg">
        {document.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="font-headline text-headline-md uppercase text-primary">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p className="mt-space-sm leading-relaxed text-on-surface-variant" key={paragraph}>
                {paragraph}
              </p>
            ))}
            {section.list ? (
              <ul className="mt-space-sm grid gap-space-xs">
                {section.list.map((item) => (
                  <li className="border-s-2 border-accent ps-space-md leading-relaxed text-on-surface-variant" key={item}>
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </main>
  );
}

export function legalRoute(pageKey: LegalPageKey, expectedLocale: "es" | "en") {
  return async function Page({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (locale !== expectedLocale) notFound();
    return <LegalPage locale={locale} pageKey={pageKey} />;
  };
}

export { legalSlugs };
