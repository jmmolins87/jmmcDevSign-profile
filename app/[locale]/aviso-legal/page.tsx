import { legalMetadata, legalRoute } from "@/app/[locale]/legal/legal-page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return legalMetadata(locale, "legalNotice");
}

export default legalRoute("legalNotice", "es");
