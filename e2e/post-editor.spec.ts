import { randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";

import { createConfirmedLocalAccount, signInLocalAccount } from "./helpers/local-supabase";

const test = base.extend<{ editor: Awaited<ReturnType<typeof createConfirmedLocalAccount>> }>({
  editor: async ({}, runFixture) => {
    const editor = await createConfirmedLocalAccount({ role: "editor" });
    try {
      await runFixture(editor);
    } finally {
      await editor.dispose();
    }
  },
});

const publishedSlug = "ocaso-microservicios-caoticos-monolito-modular";
const secondPublishedSlug = "agentes-que-ejecutan-instruccion-ejecucion";
const thirdPublishedSlug = "contrato-visual-tambien-es-arquitectura";
const publishedCoverAlt = "Estructura brutalista de hormigón con diagonales geométricas y sombras duras";
const weeklyPosts = [
  {
    slug: "figma-variables-movimiento-prototipos",
    title: /^Figma lleva las variables de movimiento/u,
    source: "https://www.figma.com/release-notes/#:~:text=Prototype%20with%20more%20creative%20control",
  },
  {
    slug: "firefox-162-transiciones-entre-paginas",
    title: /^Firefox 162 incorpora transiciones/u,
    source: "https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/162",
  },
  {
    slug: "vercel-workflow-sdk-limites-frecuencia",
    title: /^Workflow SDK permite repartir/u,
    source: "https://vercel.com/changelog/workflow-sdk-adds-durable-rate-limits",
  },
  {
    slug: "figma-design-chatgpt-lienzo-compartido",
    title: /^Figma Design en ChatGPT/u,
    source: "https://help.figma.com/hc/en-us/articles/45488977986455-Figma-Design-in-ChatGPT",
  },
  {
    slug: "temporal-cloudflare-workers-fechas-zonas-horarias",
    title: /^Temporal llega a Cloudflare Workers/u,
    source: "https://developers.cloudflare.com/changelog/post/2026-12-01-temporal-api/",
  },
  {
    slug: "typescript-71-rc-contrato-compilador-runtime",
    title: /^TypeScript 7\.1 RC/u,
    source: "https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/",
  },
];

function isMobileEditor(page: Page) {
  return (page.viewportSize()?.width ?? 1440) < 1024;
}

async function openInspector(page: Page) {
  if (!isMobileEditor(page)) return page.locator("[data-editor-inspector]");
  await page.getByRole("button", { name: /ABRIR INSPECTOR/u }).click();
  return page.getByRole("dialog", { name: "Inspector editorial" });
}

async function closeInspector(page: Page) {
  if (isMobileEditor(page)) await page.getByRole("button", { name: "Cerrar panel" }).click();
}

test.describe("post editor and public posts", () => {
  test("reads the published snapshot in both public routes and exposes coherent SEO metadata", async ({ page }) => {
    for (const locale of ["es", "en"]) {
      const response = await page.goto(`/${locale}/blog/${publishedSlug}`, { waitUntil: "domcontentloaded" });

      expect(response?.status()).toBe(200);
      const title = /El ocaso de los microservicios caóticos/u;
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.getByRole("img", { name: publishedCoverAlt, exact: true })).toHaveCSS("filter", "none");
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /coste oculto/u);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", title);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical).toBeTruthy();
      expect(new URL(canonical ?? "").pathname).toBe(`/${locale}/blog/${publishedSlug}`);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", canonical ?? "");
    }

    const draftResponse = await page.goto("/en/blog/notas-sistema-editorial-en-construccion", { waitUntil: "domcontentloaded" });
    expect(draftResponse?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This publication is unavailable" })).toBeVisible();
  });

  test("links each landing dossier to its public slug", async ({ page }) => {
    await page.goto("/es/");
    const blog = page.locator("#blog");
    await blog.scrollIntoViewIfNeeded();

    const carousel = blog.getByRole("region", { name: "Carrusel de publicaciones técnicas" });
    const dossier = carousel.getByRole("link", { name: /LEER DOSSIER/u });
    const next = carousel.getByRole("button", { name: "Publicación siguiente" });
    const archiveOrder = [...weeklyPosts.map(({ slug }) => slug), thirdPublishedSlug, secondPublishedSlug, publishedSlug];
    for (const [index, slug] of archiveOrder.entries()) {
      if (index > 0) await next.click();
      await expect(dossier).toHaveAttribute("href", `/es/blog/${slug}`);
    }
    await expect(carousel.getByRole("img", { name: publishedCoverAlt, exact: true })).toHaveCSS("filter", "none");
    await expect(page.locator('a[href="/es/blog/editor"]')).toBeVisible();
  });

  test("renders the weekly articles with their covers and official sources", async ({ page }) => {
    for (const { slug, title, source } of weeklyPosts) {
      const response = await page.goto(`/es/blog/${slug}`);
      expect(response?.status()).toBe(200);
      const article = page.getByRole("article");
      await expect(article.getByRole("heading", { level: 1, name: title })).toBeVisible();
      const cover = article.getByRole("img");
      await expect(cover).toHaveJSProperty("complete", true);
      await expect(cover).not.toHaveJSProperty("naturalWidth", 0);
      await expect(article.locator(`a[href="${source}"]`)).toBeVisible();
    }
  });

  test("continues reading between posts in archive order and keeps the language", async ({ page }) => {
    const response = await page.goto(`/en/blog/${secondPublishedSlug}`);
    expect(response?.status()).toBe(200);
    const navigation = page.getByRole("navigation", { name: "Post navigation" });
    const previous = navigation.getByRole("link", { name: /^Previous post /u });
    const next = navigation.getByRole("link", { name: /^Next post /u });

    await expect(previous).toHaveAttribute("href", `/en/blog/${thirdPublishedSlug}#post`);
    await expect(next).toHaveAttribute("href", `/en/blog/${publishedSlug}#post`);
    await next.press("Enter");
    await expect(page).toHaveURL(`/en/blog/${publishedSlug}#post`);
    await expect(page.getByRole("heading", { level: 1, name: /El ocaso de los microservicios caóticos/u })).toBeInViewport();
    await expect(next).toHaveCount(0);

    await previous.click();
    await expect(page).toHaveURL(`/en/blog/${secondPublishedSlug}#post`);
    await previous.click();
    await expect(page).toHaveURL(`/en/blog/${thirdPublishedSlug}#post`);
    for (const { slug } of [...weeklyPosts].reverse()) {
      await previous.click();
      await expect(page).toHaveURL(`/en/blog/${slug}#post`);
    }
    await expect(previous).toHaveCount(0);

    await navigation.getByRole("link", { name: "View all posts" }).click();
    await expect(page).toHaveURL(/\/en\/?#blog$/u);
    await expect(page.getByRole("region", { name: "Technical publication carousel" })).toBeVisible();
  });

  test("persists private revisions, prevents concurrent overwrites, schedules and withdraws a document", async ({ page, editor, browser }) => {
    await signInLocalAccount(page, editor);
    await page.goto("/es/blog/editor");
    await expect(page.getByRole("heading", { name: "No hay una pieza activa" })).toBeVisible();
    await page.getByRole("tab", { name: "Publicadas" }).click();
    await expect(page.getByRole("button", { name: /El ocaso de los microservicios caóticos/u })).toBeVisible();
    await page.getByRole("button", { name: "Nuevo borrador" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Nuevo borrador creado." })).toBeVisible();

    const id = await page.locator("[data-post-id][aria-current]").getAttribute("data-post-id");
    const slug = `prueba-editorial-${randomUUID()}`;
    const path = `/es/blog/${slug}`;
    const title = page.getByLabel("Título editorial");
    await title.fill("Borrador incompleto");
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Borrador guardado." })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "No hay una pieza activa" })).toBeVisible();
    await page.locator(`[data-post-id="${id}"]`).click();
    await expect(title).toHaveValue("Borrador incompleto");
    expect((await page.request.get(path)).status()).toBe(404);

    const inspector = await openInspector(page);
    await inspector.getByLabel("Slug público").fill(slug);
    await inspector.getByLabel("Categoría").fill("Pruebas");
    await inspector.getByLabel("Tags").fill("integración");
    await inspector.getByLabel("Resumen SEO / RSS").fill("Resumen de la revisión pública.");
    await closeInspector(page);
    await title.fill("Versión autoguardada");
    await expect(page.getByRole("status").filter({ hasText: "Autoguardado." })).toBeVisible();
    await page.reload();
    await page.locator(`[data-post-id="${id}"]`).click();
    await expect(title).toHaveValue("Versión autoguardada");

    const coverAlt = `Portada editorial de prueba ${slug}`;
    await page.getByLabel("Archivo de portada").setInputFiles("public/assets/icon-512.png");
    await page.getByLabel("Texto alternativo de la portada").fill(coverAlt);
    await page.getByRole("button", { name: "Subir portada" }).click();
    await expect(page.getByText("Portada subida y seleccionada.")).toBeVisible();
    await expect(page.getByRole("img", { name: coverAlt })).toBeVisible();
    await expect(page.getByRole("img", { name: coverAlt })).not.toHaveJSProperty("naturalWidth", 0);
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Borrador guardado." })).toBeVisible();
    await page.reload();
    await page.locator(`[data-post-id="${id}"]`).click();
    await expect(page.getByRole("img", { name: coverAlt })).toBeVisible();

    const secondContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
    try {
      const secondPage = await secondContext.newPage();
      await signInLocalAccount(secondPage, editor);
      await secondPage.goto(new URL("/es/blog/editor", page.url()).toString());
      await secondPage.locator(`[data-post-id="${id}"]`).click();

      await title.fill("Versión pública");
      await page.getByRole("button", { name: "Publicar", exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: "Documento publicado." })).toBeVisible();
      const published = await page.request.get(path);
      expect(published.status()).toBe(200);
      const markup = await published.text();
      expect(markup).toContain("Versión pública");
      expect(markup).toContain(coverAlt);

      const conflictingTitle = secondPage.getByLabel("Título editorial");
      await conflictingTitle.fill("Texto local de la segunda sesión");
      await secondPage.getByRole("button", { name: "Guardar borrador" }).click();
      await expect(secondPage.getByRole("region", { name: "Conflicto de edición" })).toBeVisible();
      await expect(conflictingTitle).toHaveValue("Texto local de la segunda sesión");
      await secondPage.getByRole("button", { name: "Recargar versión remota" }).click();
      await expect(conflictingTitle).toHaveValue("Versión pública");
    } finally {
      await secondContext.close();
    }

    await title.fill("Cambios privados");
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Borrador guardado." })).toBeVisible();
    const publicSnapshot = await page.request.get(path);
    expect(await publicSnapshot.text()).toContain("Versión pública");
    expect(await publicSnapshot.text()).not.toContain("Cambios privados");

    const firstSchedule = await openInspector(page);
    await expect(firstSchedule.getByLabel("Slug público")).toHaveAttribute("readonly");
    await firstSchedule.getByRole("radio", { name: "Programada" }).check();
    await firstSchedule.getByLabel("Fecha programada (UTC)").fill("2099-12-01T09:00:00.000Z");
    await closeInspector(page);
    await page.getByRole("button", { name: "Programar", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicación programada." })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Programadas" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: /Cambios privados · Programado/u })).toBeVisible();

    const secondSchedule = await openInspector(page);
    await secondSchedule.getByLabel("Fecha programada (UTC)").fill("2099-12-02T09:00:00.000Z");
    await closeInspector(page);
    await page.getByRole("button", { name: "Programar", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Publicación programada." })).toBeVisible();
    const withdrawal = await openInspector(page);
    await expect(withdrawal.getByText("2099-12-02T09:00:00.000Z")).toBeVisible();
    await withdrawal.getByRole("button", { name: "Retirar documento" }).click();
    const removal = page.getByRole("dialog", { name: "Eliminar documento" });
    await removal.getByRole("button", { name: "Confirmar eliminación" }).click();
    await expect(page.getByRole("heading", { name: "No hay una pieza activa" })).toBeVisible();
    expect((await page.request.get(path)).status()).toBe(404);
  });

  test("supports reduced motion and restores keyboard focus when closing the mobile inspector", async ({ page, editor }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await signInLocalAccount(page, editor);
    await page.goto("/es/blog/editor");
    await expect(page.getByLabel("Publicaciones por página")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);

    await page.getByRole("button", { name: "Nuevo borrador" }).click();
    await expect(page.getByLabel("Título editorial")).toHaveValue("");
    const pageSize = page.getByLabel("Publicaciones por página");
    await pageSize.focus();
    await expect(pageSize).toBeFocused();
    if (isMobileEditor(page)) {
      const opener = page.getByRole("button", { name: /ABRIR INSPECTOR/u });
      await opener.press("Enter");
      const drawer = page.getByRole("dialog", { name: "Inspector editorial" });
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).not.toBeVisible();
      await expect(opener).toBeFocused();
    }
  });
});
