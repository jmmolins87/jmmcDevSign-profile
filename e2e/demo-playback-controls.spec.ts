import { expect, test } from "@playwright/test";
import { pauseDemoClock } from "./helpers/demo-clock";

test.beforeEach(async ({ page }) => {
  await page.route("**/embed-widget-symbol-overview.js", (route) => route.abort());
});

const scenarios = [
  { slug: "agent-builder", firstStepMs: 900, remainingStepsMs: [900, 900, 900], expectedFirstProgress: 25 },
  { slug: "business-backoffice", firstStepMs: 1000, remainingStepsMs: [1200, 1200, 1200, 1200, 1200], expectedFirstProgress: 17 },
] as const;

for (const scenario of [...scenarios, { slug: "leads-workflow", expectedFirstProgress: 20 }]) {
  test(`${scenario.slug} advances a single step with the keyboard and waits for the visitor`, async ({ page }) => {
    await page.clock.install({ time: new Date("2026-11-15T10:00:00Z") });
    await page.goto(`/es/demos/${scenario.slug}`);
    await pauseDemoClock(page);
    const controls = page.getByRole("region", { name: "Recorrido automático", exact: true });
    const progress = controls.getByRole("progressbar", { name: "Progreso de reproducción" });
    await expect(progress).toHaveAttribute("value", "0");

    const advance = controls.getByRole("button", { name: "Avanzar un paso", exact: true });
    await advance.press("Enter");
    await expect(progress).toHaveAttribute("value", String(scenario.expectedFirstProgress));
    await expect(advance).toBeFocused();
    await page.clock.runFor(5000);
    await expect(progress).toHaveAttribute("value", String(scenario.expectedFirstProgress));
    await expect(controls.getByRole("button", { name: "Reanudar demo", exact: true })).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}

test("multiple tickets overlap and preparation takes longer than five seconds", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-15T10:00:00Z") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/es/demos/orders-realtime");

  const pause = page.getByRole("button", { name: "Pausar demo", exact: true });
  await expect(pause).toBeVisible();
  await pauseDemoClock(page);
  const ticket = page.locator("article[data-sample-order]").filter({ hasText: "#SIM-843" });
  await page.clock.runFor(4000);
  await expect(ticket.getByRole("button", { name: "A PLANCHA →" })).toBeVisible();

  await pause.press("Enter");
  await page.clock.runFor(15000);
  await expect(ticket.getByRole("button", { name: "A PLANCHA →" })).toBeVisible();
  await page.getByRole("button", { name: "Reanudar demo", exact: true }).press("Enter");
  await page.clock.runFor(8000);
  await expect(ticket.getByRole("button", { name: "MARCAR LISTO →" })).toBeVisible();
  const next = page.locator("article[data-sample-order]").filter({ hasText: "#SIM-844" });
  await expect(next.getByRole("button", { name: "A PLANCHA →" })).toBeVisible();
  await page.clock.runFor(5000);
  await expect(ticket.getByRole("button", { name: "MARCAR LISTO →" })).toBeVisible();
  await page.clock.runFor(15000);
  await expect(ticket.getByRole("button", { name: "ENTREGAR ✓" })).toBeVisible();
  await page.clock.runFor(12000);
  await expect(ticket.getByRole("button", { name: "ARCHIVAR" })).toBeVisible();
  await page.clock.runFor(16000);
  await expect(ticket).toHaveCount(0);
  await expect(page.locator("article[data-sample-order]").first()).toBeVisible();
});

test("leads arrive, are scored and leave the inbox without pressing play", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-15T10:00:00Z") });
  await page.goto("/es/demos/lead-qualification");
  await expect(page.getByRole("button", { name: "Pausar demo" })).toBeVisible();
  await pauseDemoClock(page);
  const contact = page.getByRole("button", { name: /Lucía Ramos/ });
  await page.clock.runFor(9500);
  await expect(contact).toContainText("Pendiente de evaluación");
  await expect(page.getByRole("button", { name: /Noah Chen.*Pendiente de evaluación/ })).toBeVisible();
  await page.clock.runFor(4000);
  await expect(contact).toContainText("92/100");
  await page.clock.runFor(11000);
  await expect(contact).toHaveCount(0);
  await expect(page.getByText("Completados (1) · Lucía Ramos")).toBeVisible();
  await expect(page.getByRole("button", { name: /Noah Chen/ })).toBeVisible();
});

test("agent shows a sample diagnosis automatically, then lets the visitor ask", async ({ page }) => {
  await page.goto("/es/demos/agent-builder");
  await expect(page.getByText(/Respuesta de ejemplo lista/).first()).toBeVisible({ timeout: 10_000 });
  await page.getByRole("button", { name: "Probarlo" }).click();
  await expect(page.getByRole("log")).toContainText("ID de trazabilidad");
});

test("workflow receives an automatic sample and traces it through the graph", async ({ page }) => {
  await page.goto("/es/demos/leads-workflow");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "100", { timeout: 12_000 });
  await expect(page.locator('[data-node-id="node-webhook"]')).toHaveAttribute("data-node-status", "completed");
  await expect(page.locator('[data-node-id="node-slack"]')).toHaveAttribute("data-node-status", "completed");
});

for (const locale of ["es", "en"] as const) {
  const copy = locale === "es"
    ? { region: "Recorrido automático", start: "Iniciar demo", pause: "Pausar demo", resume: "Reanudar demo", reset: "Reiniciar demo", progress: "Progreso de reproducción", complete: "Recorrido completado" }
    : { region: "Automated walkthrough", start: "Start demo", pause: "Pause demo", resume: "Resume demo", reset: "Reset demo", progress: "Playback progress", complete: "Walkthrough completed" };

  for (const scenario of scenarios) {
    test(`${locale}: ${scenario.slug} plays, pauses, resumes and resets with keyboard and reduced motion`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.clock.install({ time: new Date("2026-11-15T10:00:00Z") });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/${locale}/demos/${scenario.slug}`);
      await pauseDemoClock(page);
      // When the backoffice opens its native drawer the controls inside it remain usable.
      const controls = page.getByRole("region", { name: copy.region, exact: true }).filter({ visible: true }).last();
      const progress = controls.getByRole("progressbar", { name: copy.progress, exact: true });
      // Firefox can crash when the main-world JS-property matcher resolves this role.
      // The native progress element reflects its current numeric value in this attribute.
      await expect(progress).toHaveAttribute("max", "100");
      await expect(progress).toHaveAttribute("value", "0");
      const start = controls.getByRole("button", { name: copy.start, exact: true });
      await start.focus();
      await expect(start).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(controls.getByRole("button", { name: copy.pause, exact: true })).toBeVisible();
      await page.clock.runFor(scenario.firstStepMs);
      await expect(progress).toHaveAttribute("value", String(scenario.expectedFirstProgress));

      await controls.getByRole("button", { name: copy.pause, exact: true }).press("Enter");
      const storageKey = `jmmcdevsign:${scenario.slug}:v1`;
      const pausedSnapshot = await page.evaluate((key) => localStorage.getItem(key), storageKey);
      expect(pausedSnapshot).not.toBeNull();
      await page.clock.runFor(5000);
      await expect(progress).toHaveAttribute("value", String(scenario.expectedFirstProgress));
      expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(pausedSnapshot);

      await controls.getByRole("button", { name: copy.resume, exact: true }).press("Enter");
      for (const durationMs of scenario.remainingStepsMs) await page.clock.runFor(durationMs);
      await expect(progress).toHaveAttribute("value", "100");
      await expect(controls).toContainText(copy.complete);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      await controls.getByRole("button", { name: copy.reset, exact: true }).press("Enter");
      await expect(progress).toHaveAttribute("value", "0");
      await expect(controls.getByRole("button", { name: copy.start, exact: true })).toBeEnabled();
      await page.clock.runFor(5000);
      await expect(progress).toHaveAttribute("value", "0");
      expect(errors).toEqual([]);
    });
  }
}
