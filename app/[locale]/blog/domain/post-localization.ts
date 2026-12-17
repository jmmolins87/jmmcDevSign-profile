import type { PostDraft } from "./post-types";

export type PostContentLocale = "es" | "en";

export type LocalizedPostContent = {
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  category: string;
  tags: string[];
  coverAlt?: string;
};

function translated(value: string | undefined, fallback: string): string {
  return value?.trim() ? value : fallback;
}

/**
 * Resolves the editorial fields a reader sees. English fields win in the
 * English locale; any missing or blank translation falls back to Spanish.
 */
export function localizedPostContent(
  post: Pick<PostDraft, "title" | "excerpt" | "bodyMarkdown" | "category" | "tags" | "english">,
  locale: PostContentLocale,
): LocalizedPostContent {
  const english = locale === "en" ? post.english : undefined;
  const tags = english?.tags?.filter((tag) => tag.trim()) ?? [];

  return {
    title: translated(english?.title, post.title),
    excerpt: translated(english?.excerpt, post.excerpt),
    bodyMarkdown: translated(english?.bodyMarkdown, post.bodyMarkdown),
    category: translated(english?.category, post.category),
    tags: tags.length > 0 ? tags : post.tags,
    coverAlt: english?.coverAlt?.trim() ? english.coverAlt : undefined,
  };
}
