import { expect, test } from "@playwright/test";

const landingSectionIds = ["presentacion", "demos", "skills", "trayectoria", "proyectos", "servicios", "blog", "contacto"];

test.describe("landing editorial", () => {
  test("renders the eight landing sections without runtime errors or horizontal overflow", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/es/", { waitUntil: "networkidle" });
    await expect(page.getByText("JMMC // FULLSTACK DEVELOPER & DESIGNER", { exact: true })).toBeVisible();
    await expect(page.locator("main section[aria-labelledby]")).toHaveCount(landingSectionIds.length + 1);

    for (const sectionId of landingSectionIds) {
      await expect(page.locator(`#${sectionId}`)).toBeVisible();
    }

    await expect(page.locator('a[href="mailto:hola@jmmcdevsign.com"]').first()).toBeVisible();

    const statusCenter = await page.getByText("{ STATUS: ALL SYSTEMS OPERATIONAL ✦ }", { exact: true }).evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return (bounds.left + bounds.right) / 2;
    });
    expect(Math.abs(statusCenter - (await page.evaluate(() => window.innerWidth / 2)))).toBeLessThanOrEqual(1);

    const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(hasHorizontalOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("uses Lenis and follows the presentation anchor", async ({ page }) => {
    await page.goto("/es/", { waitUntil: "networkidle" });

    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.landingScroll ?? null)).toBe("lenis");
    await page.getByRole("link", { name: "Entrar en el sistema", exact: true }).click();
    await expect(page).toHaveURL(/\/es#presentacion$/);
    await expect(page.locator("#presentacion")).toBeVisible();
  });

  test("pauses and resumes the warp from its accessible control", async ({ page }) => {
    await page.goto("/es/", { waitUntil: "networkidle" });

    const warpControl = page.locator("[data-hero-warp-control]");
    const radialLines = page.locator('[data-hero-layer="radial-lines"]');
    const readTransform = () => radialLines.evaluate((element) => getComputedStyle(element).transform);
    await expect(warpControl).toHaveAttribute("aria-label", "Pausar warp continuo");
    await expect(warpControl).toHaveAttribute("aria-pressed", "true");
    const initialTransform = await readTransform();
    await expect.poll(readTransform).not.toBe(initialTransform);

    await warpControl.focus();
    await page.keyboard.press("Enter");
    await expect(warpControl).toHaveAttribute("aria-label", "Reanudar warp continuo");
    await expect(warpControl).toHaveAttribute("aria-pressed", "false");

    await page.keyboard.press("Enter");
    await expect(warpControl).toHaveAttribute("aria-label", "Pausar warp continuo");
    await expect(warpControl).toHaveAttribute("aria-pressed", "true");
    const resumedTransform = await readTransform();
    await expect.poll(readTransform).not.toBe(resumedTransform);
  });

  test("opens the editorial menu with the keyboard and closes it with Escape", async ({ page }) => {
    await page.goto("/es/", { waitUntil: "networkidle" });

    const menuButton = page.locator('button[aria-haspopup="dialog"]:visible').first();
    await menuButton.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Navegación editorial" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar menú editorial" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });

  test("disables smooth scroll and warp movement for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/es/", { waitUntil: "networkidle" });

    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.landingScroll ?? null)).toBeNull();

    const warpControl = page.locator("[data-hero-warp-control]");
    await expect(warpControl).toHaveAttribute("aria-disabled", "true");
    await expect(warpControl).toHaveAttribute("aria-pressed", "false");
    await expect(warpControl).toHaveAttribute("aria-label", "Warp pausado por preferencia de movimiento reducido");
  });

  test("renders the updated editorial content and replayable interactions", async ({ page }) => {
    await page.goto("/es/", { waitUntil: "networkidle" });

    await expect(page.getByRole("img", { name: "Retrato en blanco y negro de un desarrollador fullstack en un estudio" })).toBeVisible();

    await page.locator("#trayectoria").scrollIntoViewIfNeeded();
    await expect(page.getByText("Senior Frontend Developer", { exact: true })).toBeVisible();
    await expect.poll(() => page.locator("#trayectoria [data-trajectory-progress]").evaluate((element) => parseFloat(getComputedStyle(element).height))).toBeGreaterThan(0);
    await expect.poll(() => page.locator("#trayectoria [data-trajectory-card]").first().evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
    const trajectoryColumns = await page.locator("#trayectoria [data-trajectory-item] > div").evaluateAll((elements) => ({
      columns: new Set(elements.map((element) => Math.round(element.getBoundingClientRect().x))).size,
      isDesktop: window.innerWidth >= 1024,
    }));
    expect(trajectoryColumns.columns).toBe(trajectoryColumns.isDesktop ? 2 : 1);

    await page.locator("#proyectos").scrollIntoViewIfNeeded();
    await expect(page.getByText("Banco Santander", { exact: true }).first()).toBeVisible();
    await expect(page.locator("#proyectos [data-project-card]")).toHaveCount(14);
    await expect(page.locator("#proyectos img")).toHaveCount(0);
    await expect.poll(() => page.locator("#proyectos [data-project-card]").first().evaluate((element) => getComputedStyle(element).opacity)).toBe("1");

    await page.locator("#servicios").scrollIntoViewIfNeeded();
    await expect(page.getByRole("heading", { name: "Servicios", exact: true })).toBeVisible();
    await expect.poll(() => page.locator("#servicios [data-service-card]").first().evaluate((element) => getComputedStyle(element).opacity)).toBe("1");

    await page.locator("#skills").scrollIntoViewIfNeeded();
    const frontendGroup = page.locator('#skills [data-skill-group="01"]');
    await frontendGroup.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await expect.poll(() => frontendGroup.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    })).toBe(true);
    const reactBar = frontendGroup.getByRole("progressbar", { name: "React: 80%", exact: true });
    await expect(reactBar).toHaveAttribute("aria-valuenow", "80");
    await expect.poll(() => reactBar.locator("span").evaluate((element) => element.style.width)).toBe("80%");

    const devToolsGroup = page.locator('#skills [data-skill-group="03"]');
    await devToolsGroup.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await expect.poll(() => devToolsGroup.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    })).toBe(true);
    const dockerBar = devToolsGroup.getByRole("progressbar", { name: "Docker: 45%", exact: true });
    await expect.poll(() => dockerBar.locator("span").evaluate((element) => element.style.width)).toBe("45%");
    await expect(devToolsGroup).not.toContainText("AWS");

    const aiGroup = page.locator('#skills [data-skill-group="04"]');
    await aiGroup.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await expect.poll(() => aiGroup.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    })).toBe(true);
    const agentsBar = aiGroup.getByRole("progressbar", { name: "Agentes: 85%", exact: true });
    await expect(aiGroup.getByRole("progressbar")).toHaveCount(3);
    await expect(aiGroup).not.toContainText(/OpenAI|LangChain|\bRAG\b/iu);
    await expect(agentsBar).toHaveAttribute("aria-valuenow", "85");
    await expect.poll(() => agentsBar.locator("span").evaluate((element) => element.style.width)).toBe("85%");
    await expect(aiGroup.getByRole("progressbar", { name: "Claude: 85%", exact: true })).toHaveAttribute("aria-valuenow", "85");
    await expect(aiGroup.getByRole("progressbar", { name: "n8n: 75%", exact: true })).toHaveAttribute("aria-valuenow", "75");

    await page.locator("#blog").scrollIntoViewIfNeeded();
    const carousel = page.getByRole("region", { name: "Carrusel de publicaciones técnicas" });
    const archive = page.getByRole("list", { name: "Archivo de publicaciones" });
    const nextPost = archive.getByRole("link").nth(1);
    await expect(nextPost).toHaveAttribute("href", /^\/es\/blog\//u);
    const nextPostHref = await nextPost.getAttribute("href");
    const blogControls = page.locator('#blog [role="region"] > article:nth-child(2) > div:last-child');
    const initialControlsOffset = await blogControls.evaluate((element) => {
      const card = element.closest("article");
      return card ? Math.round(element.getBoundingClientRect().top - card.getBoundingClientRect().top) : -1;
    });
    await carousel.getByRole("button", { name: "Publicación siguiente" }).click();
    await expect(carousel.getByRole("link", { name: /LEER DOSSIER/u })).toHaveAttribute("href", nextPostHref ?? "");
    await expect.poll(() => blogControls.evaluate((element) => {
      const card = element.closest("article");
      return card ? Math.round(element.getBoundingClientRect().top - card.getBoundingClientRect().top) : -1;
    })).toBe(initialControlsOffset);

    await page.locator("#contacto").scrollIntoViewIfNeeded();
    await expect(page.getByRole("textbox", { name: /IDENTIFICACIÓN \/ NOMBRE/ })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /CORREO ELECTRÓNICO/ })).toBeVisible();
    await expect(page.getByRole("combobox", { name: /ENVERGADURA DEL PROYECTO/ })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /DESCRIPCIÓN DEL REQUERIMIENTO/ })).toBeVisible();
  });

  test("shows the read more button on mobile blog cards", async ({ page }) => {
    await page.setViewportSize({ width: 402, height: 874 });
    await page.goto("/es/", { waitUntil: "networkidle" });
    await page.locator("#blog").scrollIntoViewIfNeeded();

    const carousel = page.getByRole("region", { name: "Carrusel de publicaciones técnicas" });
    const readMore = carousel.getByRole("link", { name: /Seguir leyendo/u });
    await readMore.scrollIntoViewIfNeeded();
    await expect(readMore).toBeVisible();
    await expect(readMore).toHaveAttribute("href", /^\/es\/blog\//u);
    const isFullyInsideCard = await readMore.evaluate((element) => {
      const card = element.closest("article");
      if (!card) return false;
      const linkBox = element.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      return linkBox.top >= cardBox.top && linkBox.bottom <= cardBox.bottom;
    });
    expect(isFullyInsideCard).toBe(true);
  });

  test("keeps the pinned demos above the capabilities section", async ({ page }) => {
    await page.goto("/es/", { waitUntil: "networkidle" });
    await page.locator("#demos").scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 500);

    await expect.poll(() => page.evaluate(() => {
      const demoPanel = document.querySelector<HTMLElement>("#demos [data-demo-panel]");
      const skills = document.querySelector<HTMLElement>("#skills");
      if (!demoPanel || !skills) return false;
      return demoPanel.getBoundingClientRect().bottom <= skills.getBoundingClientRect().top + 1;
    })).toBe(true);
  });
});
