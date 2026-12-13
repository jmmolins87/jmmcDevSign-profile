import { requireSupabaseRuntimeEnv } from "@/app/lib/supabase/env";

const contentTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const file = /^[0-9a-f]{64}\.(jpg|png|webp)$/.exec(filename);
  if (!file) return new Response(null, { status: 404 });

  try {
    const { url } = requireSupabaseRuntimeEnv();
    const objectUrl = new URL(`/storage/v1/object/public/post-covers/editorial/${filename}`, url);
    const image = await fetch(objectUrl, { redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!image.ok) {
      await image.body?.cancel();
      return new Response(null, { status: image.status === 404 ? 404 : 503 });
    }

    return new Response(image.body, {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Type": contentTypes[file[1] as keyof typeof contentTypes],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
