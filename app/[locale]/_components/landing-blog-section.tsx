import { notFound } from "next/navigation";
import { connection } from "next/server";

import { calculatePostTelemetry, localizedPostContent, type CoverAsset, type PostDraft } from "@/app/[locale]/blog/domain";
import { publicPostRepository } from "@/app/[locale]/blog/repositories/public-post-repository";
import { LandingBlogCarousel, type LandingCarouselPost } from "@/app/[locale]/_components/landing-blog-carousel";
import { LandingBlogList } from "@/app/[locale]/_components/landing-blog-list";
import { EmptyState } from "@/app/components/ui";
import { isLocale, localePath, type Locale } from "@/app/lib/i18n";
import { publicText } from "@/app/lib/public-messages";
import { readSupabaseRuntimeEnv } from "@/app/lib/supabase/env";

const DATE_LOCALES: Record<Locale, string> = { es: "es-ES", en: "en-GB" };

/** A published post without a cover asset still has to render inside the carousel. */
const FALLBACK_COVER_SRC = "/assets/landing/featured-architecture-2025.png";

export function formatLandingPostDate(locale: Locale, publishedAt?: string): string {
  if (!publishedAt) return "";
  const timestamp = Date.parse(publishedAt);
  if (Number.isNaN(timestamp)) return "";
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(timestamp);
}

function formatReadingTime(bodyMarkdown: string): string {
  const { readingMinutes } = calculatePostTelemetry(bodyMarkdown);
  return `${String(readingMinutes).padStart(2, "0")} MIN`;
}

export function mapLandingCarouselPost(post: PostDraft, cover: CoverAsset | undefined, locale: Locale): LandingCarouselPost {
  const content = localizedPostContent(post, locale);
  // Posts without an English version keep the legacy dictionary translation.
  const legacy = (translated: string | undefined, source: string) =>
    locale === "en" && !translated?.trim() ? publicText(locale, source) : source;

  return {
    category: legacy(post.english?.category, content.category),
    date: formatLandingPostDate(locale, post.publishedAt),
    description: legacy(post.english?.excerpt, content.excerpt),
    href: `/blog/${post.slug}`,
    id: post.id,
    image: cover?.src ?? FALLBACK_COVER_SRC,
    imageAlt: content.coverAlt ?? (cover ? publicText(locale, cover.alt) : legacy(post.english?.title, content.title)),
    readingTime: formatReadingTime(content.bodyMarkdown),
    title: legacy(post.english?.title, content.title),
  };
}

/**
 * The archive only reaches the data source once the request is live: during prerendering Next
 * rejects an uncached `fetch()` to signal deferral, so that path is never taken here.
 */
async function loadLandingCarouselPosts(locale: Locale): Promise<readonly LandingCarouselPost[]> {
  const { url, publishableKey } = readSupabaseRuntimeEnv();
  if (!url || !publishableKey) {
    console.warn("[landing] Supabase is not configured: the publication archive renders empty.");
    return [];
  }

  try {
    const [posts, covers] = await Promise.all([
      publicPostRepository.listPublished(),
      publicPostRepository.listCovers(),
    ]);
    const coverById = new Map(covers.map((cover) => [cover.id, cover]));

    return posts.map((post) => mapLandingCarouselPost(
      post,
      post.coverAssetId ? coverById.get(post.coverAssetId) : undefined,
      locale,
    ));
  } catch (error) {
    console.error("[landing] The published publication archive could not be loaded.", error);
    return [];
  }
}

/** Publication archive for the landing, resolved at request time behind a Suspense boundary. */
export async function LandingBlogArchive({ params }: Readonly<{ params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await connection();
  const posts = await loadLandingCarouselPosts(locale);

  if (posts.length === 0) {
    return <EmptyState message={publicText(locale, "Todavía no hay publicaciones en el archivo.")} title={publicText(locale, "Archivo de publicaciones")} />;
  }

  return (
    <>
      <LandingBlogCarousel posts={posts} />
      <LandingBlogList
        items={posts.map((post) => ({ href: localePath(post.href, locale), id: post.id, meta: `${post.category} / ${post.readingTime}`, title: post.title }))}
      />
    </>
  );
}
