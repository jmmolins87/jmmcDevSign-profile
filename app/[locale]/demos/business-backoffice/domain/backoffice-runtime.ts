import { BACKOFFICE_PAGE_SIZE } from "./backoffice-fixtures";
import { backofficeRepository } from "./backoffice-repository";
import { assertBackofficePermission } from "./backoffice-permissions";
import type {
  BackofficeAuditEvent,
  BackofficePeriod,
  BackofficeRepository,
  BackofficeRole,
  BackofficeRuntimeService,
  BackofficeSimulationState,
  BackofficeWorkspace,
  OrderItem,
} from "./backoffice-types";
import { validateCustomerEdit, validateManualOrder, normalizeSearchText, orderMatchesSearch } from "./backoffice-validation";

export type BackofficeRuntimeController = BackofficeRuntimeService & {
  getWorkspace(): Promise<BackofficeWorkspace>;
  resetWorkspace(): Promise<BackofficeWorkspace>;
  receiveSampleSale(): Promise<{ workspace: BackofficeWorkspace; order?: BackofficeWorkspace["orders"][number] }>;
};

const SAMPLE_SALES = [
  { customerId: "CLI-7720", label: "Jarrón Terracota Raw V", quantity: 4, unitCents: 9250 },
  { customerId: "CLI-6654", label: "Arcilla Chamota 25kg", quantity: 2, unitCents: 9250 },
  { customerId: "CLI-5512", label: "Maceta Basalto Brut", quantity: 8, unitCents: 6200 },
  { customerId: "CLI-8841", label: "Macetas Raw", quantity: 12, unitCents: 2000 },
] as const;

function formatEuro(cents: number): string {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100);
}

function orderNumber(id: string): number {
  return Number.parseInt(id.replace(/\D/g, ""), 10) || 0;
}

function nextEvent(workspace: BackofficeWorkspace, type: BackofficeAuditEvent["type"], actor: BackofficeAuditEvent["actor"], message: string, tone: BackofficeAuditEvent["tone"]): BackofficeAuditEvent {
  const count = workspace.auditEvents.filter((event) => !event.id.startsWith("audit-sale-")).length;
  const sequence = String(count + 1).padStart(3, "0");
  return { id: `audit-${type}-${sequence}`, type, actor, message, at: `14:50:${sequence}`, tone };
}

function filteredOrders(workspace: BackofficeWorkspace) {
  return workspace.orders.filter((order) => orderMatchesSearch(order, workspace.search));
}

function clampPage(workspace: BackofficeWorkspace, page: number): number {
  const totalPages = Math.max(1, Math.ceil(filteredOrders(workspace).length / BACKOFFICE_PAGE_SIZE));
  return Math.min(Math.max(1, page), totalPages);
}

function withAudit(workspace: BackofficeWorkspace, event: BackofficeAuditEvent): BackofficeWorkspace {
  return { ...workspace, auditEvents: [event, ...workspace.auditEvents] };
}

function recordRevenue(workspace: BackofficeWorkspace, totalCents: number): BackofficeWorkspace {
  const metrics = workspace.metrics[workspace.period].map((metric) => ({ ...metric }));
  const series = workspace.revenueSeries[workspace.period];
  const revenue = series.reduce((sum, point) => sum + point.currentCents, 0) + totalCents;
  const orders = Number.parseInt(metrics[1]?.value ?? "0", 10) + 1;
  const averageTicket = orders > 0 ? Math.round(revenue / orders) : 0;
  metrics[0] = { ...metrics[0]!, value: formatEuro(revenue), detail: metrics[0]!.detail };
  metrics[1] = { ...metrics[1]!, value: String(orders) };
  metrics[2] = { ...metrics[2]!, value: formatEuro(averageTicket) };
  const points = series.map((point, index) => index === series.length - 1
    ? { ...point, currentCents: point.currentCents + totalCents }
    : point);
  return {
    ...workspace,
    metrics: { ...workspace.metrics, [workspace.period]: metrics },
    revenueSeries: { ...workspace.revenueSeries, [workspace.period]: points },
  };
}

export function getFilteredBackofficeOrders(workspace: BackofficeWorkspace) {
  return filteredOrders(workspace);
}

export function getPaginatedBackofficeOrders(workspace: BackofficeWorkspace) {
  const orders = filteredOrders(workspace);
  const start = (clampPage(workspace, workspace.page) - 1) * BACKOFFICE_PAGE_SIZE;
  return orders.slice(start, start + BACKOFFICE_PAGE_SIZE);
}

export function createBackofficeRuntime(repository: BackofficeRepository): BackofficeRuntimeController {
  async function getWorkspace(): Promise<BackofficeWorkspace> {
    return repository.getWorkspace();
  }

  async function setRole(input: { role: BackofficeRole }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    if (workspace.role === input.role) return workspace;
    return repository.updateWorkspace(withAudit({ ...workspace, role: input.role }, nextEvent(workspace, "role", input.role, `Rol cambiado a ${input.role}.`, "neutral")));
  }

  async function setSimulationState(input: { state: BackofficeSimulationState }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    const nextRole = input.state === "reader" ? "LECTOR" : workspace.role;
    const next: BackofficeWorkspace = {
      ...workspace,
      role: nextRole,
      simulationState: input.state,
      selectedCustomerId: input.state === "drawer" ? "CLI-8841" : input.state === "live" ? null : workspace.selectedCustomerId,
      toast: input.state === "toast" ? "Factura FAC-2025-090 emitida con éxito // PDF generado" : input.state === "live" ? null : workspace.toast,
    };
    return repository.updateWorkspace(next);
  }

  async function setPeriod(input: { period: BackofficePeriod }): Promise<BackofficeWorkspace> {
    return repository.updateWorkspace({ period: input.period, page: 1 });
  }

  async function setSearch(input: { search: string }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    const search = input.search.trim();
    return repository.updateWorkspace({ search, page: clampPage({ ...workspace, search }, 1) });
  }

  async function setPage(input: { page: number }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    return repository.updateWorkspace({ page: clampPage(workspace, input.page) });
  }

  async function selectCustomer(input: { customerId: string | null }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    if (input.customerId !== null && !workspace.customers.some((customer) => customer.id === input.customerId)) throw new Error("El cliente seleccionado no existe.");
    return repository.updateWorkspace({ selectedCustomerId: input.customerId, simulationState: input.customerId ? "drawer" : "live" });
  }

  let mutationQueue = Promise.resolve();

  function serialize<Args extends unknown[], Result>(mutate: (...args: Args) => Promise<Result>) {
    return (...args: Args): Promise<Result> => {
      const result = mutationQueue.then(() => mutate(...args));
      mutationQueue = result.then(() => undefined, () => undefined);
      return result;
    };
  }

  async function recordOrder(workspace: BackofficeWorkspace, input: { customerId: string; items: OrderItem[]; totalCents: number }, sample = false) {
    const errors = validateManualOrder(input);
    if (errors.length > 0) throw new Error(errors.join(" "));
    const customer = workspace.customers.find((candidate) => candidate.id === input.customerId);
    if (!customer) throw new Error("El cliente seleccionado no existe.");
    const nextNumber = workspace.orders.reduce((max, order) => Math.max(max, orderNumber(order.id)), 0) + 1;
    const order = { id: `#ORD-${nextNumber}`, customerId: customer.id, customerName: customer.name, company: customer.name, location: customer.phoneAndAddress, items: input.items.map((item) => ({ ...item })), relativeTime: "ahora", totalCents: input.totalCents, status: sample ? "paid" as const : "processing" as const, ...(sample ? { sampleSale: true as const } : {}) };
    const event = nextEvent(workspace, "order", workspace.role, sample ? `Cobro confirmado para ${order.id}.` : `Pedido ${order.id} registrado manualmente.`, "accent");
    if (sample) event.id = `audit-sale-${nextNumber}`;
    const history = sample ? workspace.orders.filter((entry, index) => index < 79 || !entry.sampleSale) : workspace.orders;
    const next = recordRevenue(withAudit({ ...workspace, orders: [order, ...history] }, event), input.totalCents);
    const saved = await repository.updateWorkspace({
      orders: next.orders,
      auditEvents: next.auditEvents.filter((entry, index) => index < 79 || !entry.id.startsWith("audit-sale-")),
      metrics: next.metrics,
      revenueSeries: next.revenueSeries,
      ...(sample ? {} : { page: 1 }),
    });
    return { workspace: saved, order };
  }

  async function createManualOrder(input: { customerId: string; items: OrderItem[]; totalCents: number }) {
    const workspace = await repository.getWorkspace();
    assertBackofficePermission(workspace.role, "create-order");
    return recordOrder(workspace, input);
  }

  async function receiveSampleSale() {
    const workspace = await repository.getWorkspace();
    if (workspace.simulationState !== "live" || workspace.period !== "feb-2025" || workspace.role === "LECTOR") return { workspace };
    const sequence = orderNumber(workspace.orders[0]?.id ?? "");
    const sale = SAMPLE_SALES[sequence % SAMPLE_SALES.length];
    return recordOrder(workspace, {
      customerId: sale.customerId,
      items: [{ label: sale.label, quantity: sale.quantity }],
      totalCents: sale.quantity * sale.unitCents,
    }, true);
  }

  async function emitInvoice(input: { invoiceId: string }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    assertBackofficePermission(workspace.role, "emit-invoice");
    const invoice = workspace.invoices.find((candidate) => candidate.id === input.invoiceId);
    if (!invoice) throw new Error("La factura seleccionada no existe.");
    if (workspace.auditEvents.some((event) => event.type === "invoice" && event.message.includes(`Factura ${input.invoiceId} emitida`))) return workspace;
    const event = nextEvent(workspace, "invoice", workspace.role, `Factura ${input.invoiceId} emitida para ${invoice.customer}.`, "accent");
    const invoices = workspace.invoices.map((candidate) => candidate.id === input.invoiceId ? { ...candidate, status: "due-today" as const } : candidate);
    return repository.updateWorkspace(withAudit({ ...workspace, invoices, toast: `${input.invoiceId} emitida correctamente.` }, event));
  }

  async function editCustomer(input: { customerId: string; name: string; email: string; internalNotes: string }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    assertBackofficePermission(workspace.role, "edit-customer");
    const errors = validateCustomerEdit(input);
    if (errors.length > 0) throw new Error(errors.join(" "));
    if (!workspace.customers.some((customer) => customer.id === input.customerId)) throw new Error("El cliente seleccionado no existe.");
    const customers = workspace.customers.map((customer) => customer.id === input.customerId ? { ...customer, name: input.name.trim(), email: input.email.trim(), internalNotes: input.internalNotes } : customer);
    return repository.updateWorkspace({ customers, toast: "Expediente actualizado correctamente." });
  }

  async function updateStock(input: { sku: string; quantity: number }): Promise<BackofficeWorkspace> {
    const workspace = await repository.getWorkspace();
    assertBackofficePermission(workspace.role, "update-stock");
    if (!Number.isInteger(input.quantity) || input.quantity < 0) throw new Error("La cantidad de stock no puede ser negativa.");
    const alert = workspace.stockAlerts.find((candidate) => candidate.sku === input.sku);
    if (!alert) throw new Error("El SKU seleccionado no existe.");
    const severity = input.quantity <= Math.max(1, Math.floor(alert.minimum / 4)) ? "critical" as const : "warning" as const;
    const stockAlerts = workspace.stockAlerts.map((candidate) => candidate.sku === input.sku ? { ...candidate, quantity: input.quantity, severity } : candidate);
    const event = nextEvent(workspace, "stock", workspace.role, `Stock actualizado para ${input.sku}: ${input.quantity} uds.`, severity === "critical" ? "warning" : "neutral");
    return repository.updateWorkspace(withAudit({ ...workspace, stockAlerts }, event));
  }

  async function exportOrdersCsv(): Promise<{ filename: string; content: string }> {
    const workspace = await repository.getWorkspace();
    assertBackofficePermission(workspace.role, "export-data");
    const orders = getFilteredBackofficeOrders(workspace);
    const header = ["ID", "CLIENTE", "EMPRESA", "UBICACIÓN", "ARTÍCULOS", "IMPORTE", "ESTADO"];
    const escape = (value: string): string => /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
    const rows = orders.map((order) => [order.id, order.customerName, order.company, order.location, order.items.map((item) => `${item.label} x${item.quantity}`).join(" | "), formatEuro(order.totalCents), order.status].map(escape).join(","));
    return { filename: "business-backoffice-orders.csv", content: [header.join(","), ...rows].join("\n") };
  }

  async function dismissToast(): Promise<BackofficeWorkspace> {
    return repository.updateWorkspace({ toast: null });
  }

  return {
    getWorkspace,
    resetWorkspace: serialize(() => repository.resetWorkspace()),
    setRole: serialize(setRole),
    setSimulationState: serialize(setSimulationState),
    setPeriod: serialize(setPeriod),
    setSearch: serialize(setSearch),
    setPage: serialize(setPage),
    selectCustomer: serialize(selectCustomer),
    createManualOrder: serialize(createManualOrder),
    receiveSampleSale: serialize(receiveSampleSale),
    emitInvoice: serialize(emitInvoice),
    editCustomer: serialize(editCustomer),
    updateStock: serialize(updateStock),
    exportOrdersCsv,
    dismissToast: serialize(dismissToast),
  };
}

export const backofficeRuntime = createBackofficeRuntime(backofficeRepository);

export { normalizeSearchText };
