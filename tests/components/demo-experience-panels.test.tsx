import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LocaleProvider } from "@/app/lib/locale-context";
import { QualificationPanel } from "@/app/[locale]/demos/lead-qualification/qualification-panel";
import { qualificationRepository } from "@/app/[locale]/demos/lead-qualification/domain";
import { OrdersPanel } from "@/app/[locale]/demos/orders-realtime/orders-panel";
import { ordersRepository } from "@/app/[locale]/demos/orders-realtime/domain";
import { BackofficePanel } from "@/app/[locale]/demos/business-backoffice/backoffice-panel";
import { backofficeRepository } from "@/app/[locale]/demos/business-backoffice/domain/backoffice-repository";

async function tick(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

async function clickPlayback(name: string) {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
}

describe("demo experience regressions", () => {
  beforeEach(async () => {
    await qualificationRepository.resetWorkspace();
    await ordersRepository.resetWorkspace();
    await backofficeRepository.resetWorkspace();
  });
  afterEach(() => { vi.useRealTimers(); });

  it("finishes qualification skeleton loading and cancels it on scenario changes", async () => {
    vi.useFakeTimers();
    await act(async () => { render(<QualificationPanel />); });
    await clickPlayback("[ 04. ESQUELETOS (SKELETONS) ]");
    expect(screen.getByRole("status", { name: "Cargando bandeja de leads" })).toBeInTheDocument();
    await tick(650);
    expect(screen.queryByRole("status", { name: "Cargando bandeja de leads" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Elena Rostova.*VP Tech/ })).toBeInTheDocument();
    await clickPlayback("[ 04. ESQUELETOS (SKELETONS) ]");
    await clickPlayback("[ 03. BANDEJA VACÍA ]");
    await tick(1000);
    expect(screen.getByText("No hay leads pendientes en este preset mock.")).toBeInTheDocument();
    await clickPlayback("Reiniciar demo");
    expect(screen.getByRole("button", { name: /Elena Rostova.*VP Tech/ })).toBeInTheDocument();
  });

  it("moves a sample from the inbox to Completed and receives another automatically", async () => {
    vi.useFakeTimers();
    await act(async () => { render(<QualificationPanel />); });
    await tick(3500);
    expect(screen.getByRole("button", { name: /Lucía Ramos.*Pendiente de evaluación/ })).toBeVisible();
    await tick(6000);
    expect(screen.getByRole("button", { name: /Noah Chen.*Pendiente de evaluación/ })).toBeVisible();
    await tick(4000);
    expect(screen.getByRole("button", { name: /Lucía Ramos.*92\/100/ })).toBeVisible();
    await tick(5000);
    expect(screen.getByText("Completados (1) · Lucía Ramos")).toBeVisible();
    expect(screen.getByRole("button", { name: /Noah Chen.*Pendiente de evaluación/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Lucía Ramos.*92\/100/ }).closest("details")).toContainElement(
      screen.getByText("Completados (1) · Lucía Ramos"),
    );
    expect((await qualificationRepository.getWorkspace()).events.map((event) => event.type)).toContain("dispatch");
    await tick(6000);
    expect(screen.getByRole("button", { name: /Noah Chen.*85\/100/ })).toBeVisible();
    await clickPlayback("Reiniciar demo");
    expect(screen.queryByText("Completados (1) · Lucía Ramos")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar demo" })).toBeEnabled();
  });

  it("introduces and progresses orders while pause blocks all automatic mutations", async () => {
    vi.useFakeTimers();
    await act(async () => { render(<OrdersPanel />); });
    await tick(4000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("new");
    await tick(5000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("new");
    await clickPlayback("Pausar demo");
    const paused = await ordersRepository.getWorkspace();
    await tick(10000);
    expect(await ordersRepository.getWorkspace()).toEqual(paused);
    await clickPlayback("Reanudar demo");
    await tick(3000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("cooking");
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-844")?.status).toBe("new");
    await tick(19000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("cooking");
    await tick(1000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("ready");
    await tick(12000);
    expect((await ordersRepository.getWorkspace()).orders.find((order) => order.id === "SIM-843")?.status).toBe("delivered");
    await tick(16000);
    const completed = await ordersRepository.getWorkspace();
    expect(completed.events).toEqual(expect.arrayContaining([expect.objectContaining({ id: "order-event-SIM-843-archived" })]));
    expect(completed.orders.filter((order) => order.id.startsWith("SIM-") && order.status !== "archived").length).toBeGreaterThan(1);
    expect(new Set(completed.events.map((event) => event.id)).size).toBe(completed.events.length);
    await clickPlayback("Reiniciar demo");
    expect((await ordersRepository.getWorkspace()).orders.some((order) => order.id.startsWith("SIM-"))).toBe(false);
  });

  it("updates the dashboard revenue chart with the same order amount as the sales counter and pauses", async () => {
    vi.useFakeTimers();
    await act(async () => { render(<BackofficePanel />); });
    const chart = screen.getByRole("img", { name: "Gráfica comparativa de facturación" });
    const pointsBefore = chart.querySelector("polyline:last-of-type")?.getAttribute("points");
    const before = await backofficeRepository.getWorkspace();
    await tick(6500);
    const after = await backofficeRepository.getWorkspace();
    const order = after.orders[0]!;
    expect(order).toMatchObject({ status: "paid", sampleSale: true });
    const sumRevenue = (workspace: typeof before) => workspace.revenueSeries["feb-2025"].reduce((sum, point) => sum + point.currentCents, 0);
    expect(sumRevenue(after) - sumRevenue(before)).toBe(order.totalCents);
    expect(after.metrics["feb-2025"][0]?.value).toBe(new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(sumRevenue(after) / 100));
    expect(after.revenueSeries["jan-2025"]).toEqual(before.revenueSeries["jan-2025"]);
    expect(chart.querySelector("polyline:last-of-type")?.getAttribute("points")).not.toBe(pointsBefore);
    await clickPlayback("Pausar ventas");
    await tick(12000);
    expect(await backofficeRepository.getWorkspace()).toEqual(after);
  });

  it("opens the chosen order dossier and preserves search after closing", async () => {
    const user = userEvent.setup();
    render(<BackofficePanel />);
    await screen.findByText("#ORD-9042");
    await user.type(screen.getByRole("textbox", { name: "Buscar en el backoffice" }), "Mateo");
    await user.click(screen.getByRole("button", { name: "[ VER ]" }));
    const dialog = screen.getByRole("dialog", { name: "EXPEDIENTE // CLI-7720" });
    expect(within(dialog).getByText("Pedido seleccionado:")).toBeInTheDocument();
    expect(within(dialog).getAllByText("#ORD-9041")).toHaveLength(2);
    await user.click(within(dialog).getByRole("button", { name: "Cerrar panel" }));
    expect(screen.getByRole("textbox", { name: "Buscar en el backoffice" })).toHaveValue("Mateo");
    expect(screen.getByRole("button", { name: "[ VER ]" })).toHaveFocus();
  });

  it("provides English actions, empty states and dynamic order feedback", async () => {
    const user = userEvent.setup();
    const view = render(<LocaleProvider locale="en"><QualificationPanel /></LocaleProvider>);
    expect(screen.getByRole("heading", { name: "Lead qualification" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "[ 03. EMPTY INBOX ]" }));
    expect(screen.getByText("There are no pending leads in this mock preset.")).toBeInTheDocument();
    view.unmount();
    render(<LocaleProvider locale="en"><OrdersPanel /></LocaleProvider>);
    await user.click(screen.getByRole("button", { name: /SEND ORDER/ }));
    expect(await screen.findByText("Order B-843 sent: event received in NEW.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← BACK TO DEMOS" })).toHaveAttribute("href", "/en/demos");
  });
});
