import { expect, test, type Page } from "@playwright/test";

for (const locale of ["es", "en"] as const) {
  test(`${locale}: header alignment, membership overlay and history`, async ({ page }) => {
    await page.goto(`/${locale}/`);
    await expect(page.getByRole("banner").getByRole("link", { name: /JMMC Architecture/ })).toBeVisible();
    const alignment = await page.evaluate(() => {
      const header = document.querySelector("body header > div")?.getBoundingClientRect();
      const content = document.querySelector("[data-hero-presentation-content]")?.getBoundingClientRect();
      return header && content ? { headerStart: header.left, contentStart: content.left, headerEnd: header.right, contentEnd: content.right, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth } : null;
    });
    expect(alignment).not.toBeNull();
    expect(Math.abs(alignment!.headerStart - alignment!.contentStart)).toBeLessThanOrEqual(1);
    expect(Math.abs(alignment!.headerEnd - alignment!.contentEnd)).toBeLessThanOrEqual(1);
    expect(alignment!.overflow).toBe(false);
    const trigger = page.locator(`a[href="/${locale}/login"]:visible`).first();
    await trigger.click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/login$`));
    await expect(page.getByRole("dialog", { name: locale === "es" ? "Acceso al sistema" : "System access" })).toBeVisible();
    for (const provider of ["GitHub", "Apple", "Google"]) {
      await expect(page.getByRole("button", { name: new RegExp(provider) })).toBeVisible();
    }
    await page.getByRole("tab", { name: locale === "es" ? /crear cuenta/i : /create account/i }).click();
    for (const provider of ["GitHub", "Apple", "Google"]) {
      await expect(page.getByRole("button", { name: new RegExp(provider) })).toBeVisible();
    }
    // The intercepted route keeps the original page mounted beneath the overlay.
    await expect(page.locator("#presentacion")).toHaveCount(1);
    await page.getByRole("button", { name: locale === "es" ? "Cerrar autenticación" : "Close authentication" }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/?$`));
    await expect(trigger).toBeFocused();
    const menuTrigger = page.locator('button[aria-haspopup="dialog"]:visible').first();
    await menuTrigger.click();
    const menu = page.getByRole("dialog", { name: locale === "es" ? "Navegación editorial" : "Editorial navigation" });
    await menu.getByRole("link", { name: locale === "es" ? "[ Acceder ]" : "[ Access ]", exact: true }).click();
    await expect(page.getByRole("dialog", { name: locale === "es" ? "Acceso al sistema" : "System access" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("dialog", { name: locale === "es" ? "Acceso al sistema" : "System access" })).toHaveCount(0);
    await expect(menuTrigger).toBeFocused();
  });
}

test("English system theme reacts to OS changes and explicit preference wins", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/en/");
  if (!(await page.getByRole("button", { name: "Use system theme" }).first().isVisible())) {
    await page.locator('button[aria-haspopup="dialog"]:visible').first().click();
  }
  await page.getByRole("button", { name: "Use system theme" }).filter({ visible: true }).first().click();
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Use light theme" }).filter({ visible: true }).first().click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/light/);
});

test("language change preserves the public surface, query and fragment", async ({ page }) => {
  await page.goto("/es/demos?view=catalogue#route-status");
  await expect(page.getByRole("banner")).toBeVisible();
  const english = page.getByRole("link", { name: "English", exact: true });
  if (!(await english.first().isVisible())) await page.getByRole("button", { name: /Menú/ }).click();
  await english.filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/en\/demos\?view=catalogue#route-status$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Demo catalogue" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Agent Builder", exact: true }).first()).toHaveAttribute("href", "/en/demos/agent-builder");
});

test("authentication language change preserves safe draft fields and clears passwords", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/es/login");
  await page.getByRole("tab", { name: /CREAR CUENTA/ }).click();
  await page.getByLabel(/Nombre completo/).fill("Ada Example");
  await page.getByLabel(/Correo electrónico/).fill("ada@example.test");
  await page.getByLabel(/^Contraseña/).fill("example-secret");
  await page.getByRole("radio", { name: "Revisor", exact: true }).click();
  await page.getByRole("dialog").getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/login$/);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByLabel(/Full name/)).toHaveValue("Ada Example");
  await expect(page.getByLabel(/Email address/)).toHaveValue("ada@example.test");
  await expect(page.getByLabel(/^Password/)).toHaveValue("");
  await expect(page.getByRole("radio", { name: "Reviewer", exact: true })).toBeChecked();
  await page.getByLabel(/^Password/).fill("another-example-secret");
  await page.getByRole("dialog").getByRole("link", { name: "Español", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/login$/);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByLabel(/Nombre completo/)).toHaveValue("Ada Example");
  await expect(page.getByLabel(/Correo electrónico/)).toHaveValue("ada@example.test");
  await expect(page.getByLabel(/^Contraseña/)).toHaveValue("");
  await expect(page.getByRole("radio", { name: "Revisor", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Cerrar autenticación" }).click();
  await expect(page).toHaveURL(/\/es\/?$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("reduced motion keeps demos sticky through broad stable segments", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/");
  const sceneTop = await page.locator("[data-demo-scene]").evaluate((scene) => scene.getBoundingClientRect().top + window.scrollY - 80);
  await page.evaluate((top) => window.scrollTo({ top: top + 20, behavior: "instant" }), sceneTop);
  await expect(page.locator('[data-demo-panel-index="0"]')).toHaveAttribute("aria-hidden", "false");
  await page.evaluate((top) => window.scrollTo({ top: top + 320, behavior: "instant" }), sceneTop);
  await expect(page.locator('[data-demo-panel-index="0"]')).toHaveAttribute("aria-hidden", "false");
  await page.evaluate((top) => window.scrollTo({ top: top + 920, behavior: "instant" }), sceneTop);
  await expect(page.locator('[data-demo-panel-index="1"]')).toHaveAttribute("aria-hidden", "false");
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test("narrow landing keeps the hero centered and all demos accessible without overlap", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/es/");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const hero = await page.locator('[data-hero-element="monogram"]').boundingBox();
  expect(hero).not.toBeNull();
  expect(Math.abs(hero!.x - (320 - hero!.x - hero!.width))).toBeLessThanOrEqual(1);

  const controls = page.getByRole("group", { name: "Progreso de demos" }).getByRole("button");
  await expect(controls).toHaveCount(5);
  for (let index = 0; index < 5; index++) {
    await controls.nth(index).click();
    await expect(controls.nth(index)).toHaveAttribute("aria-pressed", "true");
    const active = page.locator("[data-demo-panel]:visible");
    await expect(active).toHaveCount(1);
    await expect(active.getByRole("link", { name: "Abrir demo", exact: true })).toBeVisible();
    const layout = await active.evaluate((panel) => {
      const bounds = panel.getBoundingClientRect();
      const skills = document.querySelector("#skills")!.getBoundingClientRect();
      const viewport = document.documentElement.clientWidth;
      return {
        overflowInCard: panel.scrollWidth - panel.clientWidth,
        overflowInSection: document.querySelector("#demos")!.scrollWidth - viewport,
        cardRight: bounds.right,
        gapToSkills: skills.top - bounds.bottom,
        viewport,
      };
    });
    expect(layout.overflowInCard, JSON.stringify(layout)).toBeLessThanOrEqual(1);
    expect(layout.overflowInSection, JSON.stringify(layout)).toBeLessThanOrEqual(1);
    expect(layout.cardRight).toBeLessThanOrEqual(layout.viewport);
    expect(layout.gapToSkills).toBeGreaterThanOrEqual(0);
  }
});

const narrowLandingWidths = [320, 375, 390, 430];

async function openLandingAtWidth(page: Page, locale: "es" | "en", width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/${locale}/#presentacion`);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

for (const locale of ["es", "en"] as const) {
  const metrics = ["+13", "100%", locale === "es" ? "IA +" : "AI +"];

  test(`${locale}: landing capabilities respect the mobile margins`, async ({ page }) => {
    for (const width of narrowLandingWidths) {
      await test.step(`${width}px`, async () => {
        await openLandingAtWidth(page, locale, width);
        const section = page.getByRole("main").locator("#skills").filter({ visible: true });
        const cards = section.getByRole("article");
        await expect(cards).toHaveCount(4);

        const boxes = await section.locator("header, article").evaluateAll((elements) =>
          elements.map((element) => {
            const box = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            const contentLeft = box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
            const contentRight = box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            let textOverflow = 0;
            while (walker.nextNode()) {
              const node = walker.currentNode;
              if (!node.textContent?.trim() || node.parentElement?.closest('[aria-hidden="true"]')) continue;
              range.selectNodeContents(node);
              for (const line of range.getClientRects()) {
                textOverflow = Math.max(textOverflow, contentLeft - line.left, line.right - contentRight);
              }
            }
            return { left: box.left, right: document.documentElement.clientWidth - box.right, textOverflow };
          }),
        );

        expect(boxes).toHaveLength(5);
        for (const box of boxes) {
          expect(Math.abs(box.left - 16), JSON.stringify(box)).toBeLessThanOrEqual(1);
          expect(Math.abs(box.right - 16), JSON.stringify(box)).toBeLessThanOrEqual(1);
          expect(box.textOverflow, JSON.stringify(box)).toBeLessThanOrEqual(1);
        }
      });
    }
  });

  test(`${locale}: landing presentation metrics fit their columns`, async ({ page }) => {
    for (const width of [...narrowLandingWidths, 639, 640]) {
      await test.step(`${width}px`, async () => {
        await openLandingAtWidth(page, locale, width);
        const presentation = page.getByRole("main").locator("#presentacion").filter({ visible: true });
        for (const metric of metrics) {
          const value = presentation.getByText(metric, { exact: true }).filter({ visible: true });
          await value.scrollIntoViewIfNeeded();
          const layout = await value.evaluate((element) => {
            const column = element.parentElement!.getBoundingClientRect();
            const label = element.nextElementSibling!;
            const range = document.createRange();
            const lines = [element, label].flatMap((text) => {
              range.selectNodeContents(text);
              return Array.from(range.getClientRects());
            });
            return {
              fontSize: getComputedStyle(element).fontSize,
              overflow: Math.max(...lines.map((line) => Math.max(column.left - line.left, line.right - column.right))),
            };
          });
          expect(layout.overflow, metric).toBeLessThanOrEqual(1);
          expect(layout.fontSize).toBe(width < 640 ? "26px" : "64px");
        }
      });
    }
  });

  test(`${locale}: landing capabilities and metrics preserve their desktop composition`, async ({ page }) => {
    await openLandingAtWidth(page, locale, 1440);
    const cards = page.getByRole("main").locator("#skills").filter({ visible: true }).getByRole("article");
    await expect(cards).toHaveCount(4);
    const cardPositions = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y } = element.getBoundingClientRect();
        return { x, y };
      }),
    );
    expect(cardPositions[1].y).toBe(cardPositions[0].y);
    expect(cardPositions[1].x).toBeGreaterThan(cardPositions[0].x);
    expect(cardPositions[2].x).toBe(cardPositions[0].x);
    expect(cardPositions[3].x).toBe(cardPositions[1].x);
    expect(cardPositions[2].y).toBeGreaterThan(cardPositions[0].y);
    await expect(cards.last().getByRole("heading")).toHaveCSS("font-size", "36px");

    const presentation = page.getByRole("main").locator("#presentacion").filter({ visible: true });
    const values = presentation.getByText(/^\+13$|^100%$|^(IA|AI) \+$/);
    await expect(values).toHaveCount(3);
    const metricPositions = await values.evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y } = element.getBoundingClientRect();
        return { x, y, fontSize: getComputedStyle(element).fontSize };
      }),
    );
    expect(metricPositions.map(({ y }) => y)).toEqual(Array<number>(3).fill(metricPositions[0].y));
    expect(metricPositions[1].x).toBeGreaterThan(metricPositions[0].x);
    expect(metricPositions[2].x).toBeGreaterThan(metricPositions[1].x);
    expect(metricPositions.map(({ fontSize }) => fontSize)).toEqual(["64px", "64px", "64px"]);
  });
}

test("the hero stays fixed for a small scroll and reveals the presentation once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/es/");

  const scene = page.locator("[data-hero-transition]");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  const star = scene.locator("[data-hero-transition-star]");
  const frame = scene.locator("[data-hero-presentation-frame]");
  await expect(frame).toHaveCSS("clip-path", /^polygon\(/u);
  await expect(star).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-landing-intro-active", "true");
  await expect(hero.getByText("↓ desplazar para entrar en el sistema")).toHaveCount(0);
  const heroTop = (await hero.boundingBox())!.y;
  const start = await scene.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
  const end = await scene.locator("[data-hero-transition-presentation]").evaluate((element) => element.getBoundingClientRect().top + window.scrollY);

  await page.evaluate(() => window.scrollTo(0, 20));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(20);
  expect(Math.abs((await hero.boundingBox())!.y - heroTop)).toBeLessThanOrEqual(1);
  await expect(star).toBeHidden();

  await page.evaluate((top) => window.scrollTo(0, top), start + (end - start) * 0.7);
  await expect(star).toBeVisible();
  await expect.poll(async () => (await star.boundingBox())?.width ?? 0).toBeGreaterThan(page.viewportSize()!.width * 3);
  await expect(frame).toHaveCSS("clip-path", /^polygon\(/u);
  await expect(page.locator("html")).toHaveAttribute("data-landing-intro-active", "true");
  await expect.poll(async () => Math.abs((await frame.boundingBox())!.y - heroTop)).toBeLessThanOrEqual(1);
  await page.evaluate((top) => window.scrollTo(0, top), start + (end - start) * 0.8);
  await expect.poll(async () => Math.abs((await frame.boundingBox())!.y - heroTop)).toBeLessThanOrEqual(1);

  await page.evaluate((top) => window.scrollTo(0, top), end - heroTop + 1);
  await expect(frame).toHaveCSS("clip-path", "none");
  await expect(page.locator("html[data-landing-intro-active]")).toHaveCount(0);
  await expect.poll(async () => Math.abs((await frame.boundingBox())!.y - heroTop)).toBeLessThanOrEqual(2);
  await expect(page.locator("#presentacion")).toBeInViewport();
  await page.locator("#demos").scrollIntoViewIfNeeded();
  await expect(page.locator("#demos")).toBeInViewport();

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(hero).toBeInViewport();
  await expect(star).toBeHidden();
  await page.evaluate((top) => window.scrollTo(0, top), start + (end - start) * 0.7);
  await expect(frame).toHaveCSS("clip-path", "none");
  await expect(star).toBeHidden();
});

test("the hero bypasses the cinema on reduced motion and direct section links", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/es/");
  const presentation = page.locator("[data-hero-presentation-frame]");
  const star = page.locator("[data-hero-transition-star]");
  await expect(presentation).toHaveCSS("clip-path", "none");
  await expect(star).toBeHidden();

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/en/#presentacion");
  await expect(page.getByRole("region", { name: "Introduction", exact: true })).toBeInViewport();
  await expect(presentation).toHaveCount(1);
  await expect(presentation).toHaveCSS("clip-path", "none");
  await expect(star).toBeHidden();
});

test("the mobile portal follows a scroll reversal without uncovering the whole section", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/es/");

  const frame = page.locator("[data-hero-presentation-frame]");
  const star = page.locator("[data-hero-transition-star]");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  await expect(frame).toHaveCSS("clip-path", /^polygon\(/u);
  await expect(page.locator("[data-hero-warp-control]")).toBeInViewport({ ratio: 0.95 });
  const heroHeight = await hero.evaluate((element) => element.clientHeight);
  await page.evaluate((height) => window.scrollTo({ top: height * 0.75, behavior: "instant" }), heroHeight);
  await expect(star).toBeVisible();
  const expanded = await frame.evaluate((element) => getComputedStyle(element).clipPath);

  await page.evaluate((height) => window.scrollTo({ top: height * 0.65, behavior: "instant" }), heroHeight);
  await expect.poll(() => frame.evaluate((element) => getComputedStyle(element).clipPath)).not.toBe(expanded);
  await expect(frame).toHaveCSS("clip-path", /^polygon\(/u);
  await expect.poll(async () => Math.abs((await frame.boundingBox())!.y - (await hero.boundingBox())!.y)).toBeLessThanOrEqual(2);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(star).toBeHidden();
});

test("the mobile hero link finishes the reveal and shows a decoded portrait", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 664 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/es/");

  const frame = page.locator("[data-hero-presentation-frame]");
  await expect(frame).toHaveCSS("clip-path", /^polygon\(/u);
  const demoLink = page.getByRole("link", { name: "Abrir registro de demos", exact: true }).first();
  const warpControl = page.locator("[data-hero-warp-control]");
  await expect(page.locator('[data-hero-element="cta"]')).toHaveCSS("opacity", "1");
  const demoBounds = (await demoLink.boundingBox())!;
  expect((await warpControl.boundingBox())!.y).toBeGreaterThanOrEqual(demoBounds.y + demoBounds.height);

  const entry = page.getByRole("link", { name: "Entrar en el sistema", exact: true });
  if (testInfo.project.use.hasTouch) await entry.tap();
  else await entry.click();
  await expect(page).toHaveURL(/#presentacion$/);
  await expect(frame).toHaveCSS("clip-path", "none");
  await expect(page.getByRole("heading", { name: "Presentación", exact: true })).toBeInViewport();

  const portrait = page.getByRole("img", { name: /Retrato en blanco y negro/ });
  await expect(portrait).toBeInViewport({ ratio: 0.25 });
  await expect(portrait).toHaveJSProperty("complete", true);
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});
