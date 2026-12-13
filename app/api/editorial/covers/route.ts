import { createHash } from "node:crypto";

import type { CoverAsset } from "@/app/[locale]/blog/domain";
import { requireSupabaseRuntimeEnv } from "@/app/lib/supabase/env";
import { createServiceSupabaseClient } from "@/app/lib/supabase/service";
import { getEditorialAccess } from "@/app/lib/supabase/session";

const maxImageBytes = 4 * 1024 * 1024;
const maxRequestBytes = maxImageBytes + 32 * 1024;

function imageFormat(bytes: Buffer) {
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: "png", contentType: "image/png" };
  }
  if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { extension: "jpg", contentType: "image/jpeg" };
  }
  if (bytes.length >= 16 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return { extension: "webp", contentType: "image/webp" };
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const { siteUrl } = requireSupabaseRuntimeEnv();
    if (origin && origin !== siteUrl && origin !== new URL(request.url).origin) {
      return Response.json({ message: "Origen no autorizado." }, { status: 403 });
    }

    const access = await getEditorialAccess();
    if (access.status !== "active") {
      return Response.json({ message: "Tu sesión no permite subir portadas." }, { status: access.status === "unavailable" ? 503 : 403 });
    }
    if (Number(request.headers.get("content-length")) > maxRequestBytes) {
      return Response.json({ message: "La portada debe ocupar como máximo 4 MB." }, { status: 413 });
    }

    const form = await request.formData().catch(() => null);
    const image = form?.get("image");
    const altValue = form?.get("alt");
    const alt = typeof altValue === "string" ? altValue.trim() : "";
    if (!(image instanceof File) || !image.size || !alt || alt.length > 240) {
      return Response.json({ message: "Selecciona una imagen y añade su texto alternativo." }, { status: 400 });
    }
    if (image.size > maxImageBytes) {
      return Response.json({ message: "La portada debe ocupar como máximo 4 MB." }, { status: 413 });
    }

    const bytes = Buffer.from(await image.arrayBuffer());
    const format = imageFormat(bytes);
    if (!format) {
      return Response.json({ message: "Elige una imagen PNG, JPG o WebP válida." }, { status: 415 });
    }

    const label = image.name.replace(/\.[^.]*$/u, "").trim().slice(0, 120) || "Portada";
    const id = createHash("sha256").update(JSON.stringify([access.userId, label, alt])).update(bytes).digest("hex");
    const filename = `${id}.${format.extension}`;
    const cover: CoverAsset = { id, src: `/api/editorial/covers/${filename}`, alt, label };
    const service = createServiceSupabaseClient();
    const existing = await service.from("cover_assets").select("id,src,alt,label").eq("id", id).maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data) return Response.json({ cover: existing.data });

    const { error: uploadError } = await service.storage.from("post-covers").upload(`editorial/${filename}`, bytes, {
      contentType: format.contentType,
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError && !("statusCode" in uploadError && String(uploadError.statusCode) === "409")) throw uploadError;

    const { error: catalogError } = await service.from("cover_assets").upsert(cover, { ignoreDuplicates: true });
    if (catalogError) throw catalogError;
    return Response.json({ cover }, { status: 201 });
  } catch {
    return Response.json({ message: "No se pudo guardar la portada. Inténtalo de nuevo." }, { status: 503 });
  }
}
