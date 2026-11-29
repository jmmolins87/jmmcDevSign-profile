import { expect, test, type Locator } from "@playwright/test";

test("anonymous visitors can exercise the public demo families", async ({ page }, testInfo) => {
  const databaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321").origin;
  const databaseWrites: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin === databaseOrigin && ["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) {
      databaseWrites.push(`${request.method()} ${url.pathname}`);
    }
  });

  const clickAction = async (locator: Locator) => {
    const isMobile = testInfo.project.name.includes("mobile");
    await expect(locator).toBeVisible();
    if (!isMobile) await locator.scrollIntoViewIfNeeded();
    await locator.click({ force: isMobile });
  };

  await page.goto("/es/demos/agent-builder");
  await expect(page.getByRole("heading", { name: "Configuración del agente" })).toBeVisible();
  await clickAction(page.getByRole("button", { name: /DESPLEGAR AGENTE/u }));
  await expect(page.getByText("local-rev-4-12")).toBeVisible();
  await page.reload();
  await expect(page.getByText("local-rev-4-12")).toBeVisible();
  await expect(page.getByRole("button", { name: /04\. RECIÉN DESPLEGADO/u })).toHaveAttribute("aria-pressed", "true");
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("tab", { name: "[ PROBAR (CHAT) ]" }).click();
  }
  await clickAction(page.getByRole("button", { name: "ENUMERA LOS CONECTORES ACTIVOS." }));
  await expect(page.getByText(/Respuesta mock: se procesó/)).toBeVisible();
  await page.getByRole("textbox", { name: "Prompt de prueba" }).fill("Diagnóstico manual");
  await page.getByRole("button", { name: "Enviar prompt" }).press("Enter");
  await expect(page.getByText(/Respuesta mock: se procesó «Diagnóstico manual»/u)).toBeVisible();

  await page.goto("/es/demos/leads-workflow");
  await expect(page.getByRole("heading", { name: "EN VIVO // INGESTIÓN TELEMÉTRICA" })).toBeVisible();
  await clickAction(page.getByRole("button", { name: /SIMULAR DISPARO/u }));
  await expect(page.getByText("Disparo simulado: pipeline completado y lead actualizado.", { exact: true })).toBeVisible();
  await clickAction(page.getByRole("button", { name: /EJECUTAR TEST/u }));
  await expect(page.getByText("Test ejecutado: traza determinista disponible en el registro.", { exact: true })).toBeVisible();
  await clickAction(page.getByRole("button", { name: /DESPLEGAR FLUJO/u }));
  await expect(page.getByText("Workflow desplegado localmente.", { exact: true })).toBeVisible();
  if (testInfo.project.name.includes("mobile")) {
    await clickAction(page.getByRole("button", { name: /ABRIR REGISTRO/u }));
    const dialog = page.getByRole("dialog", { name: "Registro en vivo" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  } else {
    await expect(page.getByRole("complementary", { name: "Registro lateral de leads" })).toBeVisible();
  }

  await page.goto("/es/demos/lead-qualification");
  await expect(page.getByRole("heading", { name: "Cualificación de leads", level: 1 })).toBeAttached();
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("button", { name: "DETALLE", exact: true }).click();
  }
  await clickAction(page.getByRole("button", { name: /APROBAR ACCIÓN/ }));
  await expect(page.getByText("Despacho mock aprobado para Elena Rostova.", { exact: true })).toBeVisible();

  await page.goto("/es/demos/orders-realtime");
  await clickAction(page.getByRole("button", { name: "Pausar demo" }));
  if (testInfo.project.name.includes("mobile")) {
    await page.getByRole("tab", { name: /CLIENTE.*ORDEN/u }).click();
  }
  await clickAction(page.getByRole("button", { name: /ENVIAR PEDIDO/ }));
  await expect(page.getByRole("status")).toHaveText("Pedido B-843 emitido: evento recibido en NUEVO.");

  await page.goto("/es/demos/business-backoffice");
  await expect(page.getByRole("heading", { name: "Gestión empresarial", level: 1 })).toBeVisible();
  await clickAction(page.getByRole("button", { name: "[ 03. MODO LECTOR ]" }));
  await expect(page.getByRole("status").filter({ hasText: "ACCESO RESTRINGIDO" })).toBeVisible();
  await clickAction(page.getByRole("button", { name: "[ 06. TABLA VACÍA ]" }));
  await expect(page.getByText("TABLA VACÍA // STREAM PAUSADO")).toBeVisible();
  await clickAction(page.getByRole("button", { name: "REINICIAR STREAM →" }));
  await expect(page.getByText("#ORD-9042", { exact: true })).toBeVisible();
  expect(databaseWrites).toEqual([]);
});

test("leads workflow recovers a corrupt snapshot with accessible feedback", async ({ page }) => {
  await page.goto("/es/demos");
  await page.evaluate(() => {
    window.localStorage.setItem("jmmcdevsign:leads-workflow:v1", "{malformed");
  });
  await page.goto("/es/demos/leads-workflow");

  await expect(page.getByRole("status")).toHaveText(/Aviso de persistencia:.*JSON inválido.*fixtures seguros/u);
  await expect(page.getByRole("heading", { name: "EN VIVO // INGESTIÓN TELEMÉTRICA" })).toBeVisible();
});

test("the agent builder guides a visitor from a template to a conversation", async ({ page }) => {
  await page.goto("/es/demos/agent-builder");
  await expect(page.getByLabel("Identificador de agente (slug)")).toBeHidden();
  await page.getByRole("button", { name: "Ejecutivo / conciso" }).press("Enter");
  await expect(page.getByLabel("Instrucción del sistema")).toHaveValue(/Resume cada decisión/);
  await page.getByRole("button", { name: "3. Probarlo" }).press("Enter");
  const prompt = page.getByRole("textbox", { name: "Prompt de prueba" });
  await expect(prompt).toBeFocused();
  await prompt.fill("¿Qué puedo probar?");
  await prompt.press("Enter");
  await expect(page.getByRole("log")).toContainText("Respuesta mock: se procesó «¿Qué puedo probar?»");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
