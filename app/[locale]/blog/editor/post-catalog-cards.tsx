"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

import { Badge, Button } from "@/app/components/ui";
import type { CoverAsset, PostStatus } from "@/app/[locale]/blog/domain";
import type { EditorialPost } from "@/app/[locale]/blog/repositories/post-repository";

const statusLabels: Record<PostStatus, string> = {
  draft: "Borrador",
  review: "En revisión",
  scheduled: "Programado",
  published: "Publicado",
};

const PAGE_SIZES = [3, 6, 9] as const;

export function PostCatalogCards({
  posts,
  covers,
  selectedId,
  disabled,
  scheduledTitles,
  formatDate,
  onSelect,
}: {
  posts: readonly EditorialPost[];
  covers: readonly CoverAsset[];
  selectedId: string | null;
  disabled: boolean;
  scheduledTitles: boolean;
  formatDate: (post: EditorialPost["post"]) => string;
  onSelect: (postId: string) => void;
}) {
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(6);
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(posts.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = useMemo(
    () => posts.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [posts, currentPage, pageSize],
  );
  const coverById = useMemo(() => new Map(covers.map((cover) => [cover.id, cover])), [covers]);

  if (posts.length === 0) {
    return <p className="text-body-sm text-on-surface-variant">No hay publicaciones en este apartado.</p>;
  }

  return (
    <div className="grid gap-space-md">
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <p className="font-mono text-mono-code uppercase text-on-surface-variant">
          Publicación activa · {posts.length}
        </p>
        <label className="flex items-center gap-space-sm font-mono text-mono-code uppercase text-on-surface-variant">
          Por página
          <select
            aria-label="Publicaciones por página"
            className="min-h-9 border border-border bg-surface-container px-space-sm text-on-surface"
            onChange={(event) => {
              setPageSize(Number(event.target.value) as (typeof PAGE_SIZES)[number]);
              setPage(1);
            }}
            value={pageSize}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
        </label>
      </div>

      <ul className="grid gap-space-md sm:grid-cols-2 xl:grid-cols-3">
        {visible.map(({ post, scheduledTitle }) => {
          const cover = post.coverAssetId ? coverById.get(post.coverAssetId) : undefined;
          const title = (scheduledTitles ? scheduledTitle ?? post.title : post.title) || "Sin título";
          const selected = post.id === selectedId;
          return (
            <li key={post.id}>
              <button
                aria-current={selected || undefined}
                aria-label={`${title} · ${statusLabels[post.status]}`}
                className={
                  selected
                    ? "grid w-full gap-space-sm border border-accent bg-surface p-space-sm text-left"
                    : "grid w-full gap-space-sm border border-border bg-surface p-space-sm text-left hover:border-accent"
                }
                data-post-id={post.id}
                disabled={disabled}
                onClick={() => onSelect(post.id)}
                type="button"
              >
                <span className="relative block aspect-video w-full overflow-hidden bg-surface-container-lowest">
                  {cover ? (
                    <Image alt={cover.alt} className="object-cover" fill sizes="(min-width: 1280px) 20vw, (min-width: 640px) 40vw, 90vw" src={cover.src} />
                  ) : (
                    <span className="flex h-full items-center justify-center font-mono text-mono-code uppercase tracking-[0.16em] text-accent">
                      {"{ JM }"} Sin portada
                    </span>
                  )}
                </span>
                <span className="line-clamp-2 font-headline text-label-caps uppercase leading-snug text-primary">
                  {title}
                </span>
                <span className="flex flex-wrap items-center justify-between gap-space-sm">
                  <Badge variant={post.status === "published" ? "active" : "neutral"}>
                    {statusLabels[post.status]}
                  </Badge>
                  <span className="font-mono text-mono-code uppercase text-on-surface-variant">
                    {formatDate(post)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {pageCount > 1 ? (
        <nav aria-label="Paginación de publicaciones" className="flex flex-wrap items-center gap-space-sm">
          <Button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} size="sm" variant="secondary">
            Anterior
          </Button>
          <span className="font-mono text-mono-code uppercase text-on-surface-variant">
            {currentPage} / {pageCount}
          </span>
          <Button disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} size="sm" variant="secondary">
            Siguiente
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
