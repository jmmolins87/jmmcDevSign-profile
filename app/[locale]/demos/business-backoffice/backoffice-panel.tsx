"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

import { useBackofficeText } from "./backoffice-copy";
import { MarketChart } from "./market-chart";

import { Button } from "@/app/components/ui/button";
import { Drawer } from "@/app/components/ui/drawer";
import { DemoPlaybackControls } from "@/app/components/demo-playback-controls";
import { useDemoPlayback } from "@/app/lib/use-demo-playback";
import { useLocale } from "@/app/lib/locale-context";
import { hasBackofficePermission } from "@/app/[locale]/demos/business-backoffice/domain/backoffice-permissions";
import { backofficeRuntime, getFilteredBackofficeOrders, getPaginatedBackofficeOrders } from "@/app/[locale]/demos/business-backoffice/domain/backoffice-runtime";
import type { BackofficePeriod, BackofficeRole, BackofficeSimulationState, BackofficeWorkspace, CustomerDossier } from "@/app/[locale]/demos/business-backoffice/domain/backoffice-types";

import styles from "./backoffice-panel.module.css";

const ROLES: readonly BackofficeRole[] = ["ADMIN", "EDITOR", "LECTOR"];
const STATES: readonly { value: BackofficeSimulationState; label: string }[] = [
  { value: "live", label: "01. EN VIVO" }, { value: "drawer", label: "02. DRAWER CLIENTE" }, { value: "reader", label: "03. MODO LECTOR" },
  { value: "toast", label: "04. TOAST EMITIDO" }, { value: "skeletons", label: "05. ESQUELETOS" }, { value: "empty", label: "06. TABLA VACÍA" },
];
const orderStatusLabels: Record<string, string> = { processing: "PROCESANDO", paid: "PAGADO", shipped: "ENVIADO", invoiced: "FACTURADO", "pending-payment": "PAGO PENDIENTE" };
const invoiceStatusLabels: Record<string, string> = { "due-in-3d": "VENCE EN 3D", "due-today": "VENCE HOY", overdue: "VENCIDA" };

function formatCents(cents: number): string { return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(cents / 100); }
function getCustomer(workspace: BackofficeWorkspace, id: string | null): CustomerDossier | null { return workspace.customers.find((customer) => customer.id === id) ?? null; }

export function BackofficePanel() {
  const text = useBackofficeText();
  const locale = useLocale();

  const [workspace, setWorkspace] = useState<BackofficeWorkspace | null>(null);
  const [feedback, setFeedback] = useState("Snapshot local preparado para revisión operativa.");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCustomerId, setManualCustomerId] = useState("CLI-8841");
  const [manualItem, setManualItem] = useState("Macetas Raw");
  const [manualQuantity, setManualQuantity] = useState("1");
  const [manualTotal, setManualTotal] = useState("24000");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [latestSale, setLatestSale] = useState<string | null>(null);
  const [searchDraft, setSearchDraft] = useState<string | null>(null);

  const syncCustomerFields = useCallback((nextWorkspace: BackofficeWorkspace) => {
    const customer = getCustomer(nextWorkspace, nextWorkspace.selectedCustomerId);
    if (customer) { setEditName(customer.name); setEditEmail(customer.email); setEditNotes(customer.internalNotes); }
  }, []);
  const refresh = useCallback(async () => {
    const nextWorkspace = await backofficeRuntime.getWorkspace();
    setWorkspace(nextWorkspace);
    syncCustomerFields(nextWorkspace);
    if (nextWorkspace.toast) setFeedback(nextWorkspace.toast);
  }, [syncCustomerFields]);
  useEffect(() => { let active = true; void backofficeRuntime.getWorkspace().then((nextWorkspace) => { if (active) { setWorkspace(nextWorkspace); syncCustomerFields(nextWorkspace); if (nextWorkspace.toast) setFeedback(nextWorkspace.toast); } }).catch((error: unknown) => { if (active) setLoadError(error instanceof Error ? error.message : "No se pudo cargar el backoffice."); }); return () => { active = false; }; }, [syncCustomerFields]);

  const playback = useDemoPlayback({
    steps: [
      { id: "metrics", label: text("Revisar métricas"), durationMs: 1000 },
      { id: "order", label: text("Registrar pedido"), durationMs: 1200 },
      { id: "dossier", label: text("Consultar expediente"), durationMs: 1200 },
      { id: "invoice", label: text("Procesar factura"), durationMs: 1200 },
      { id: "stock", label: text("Actualizar inventario"), durationMs: 1200 },
      { id: "complete", label: text("Cerrar revisión"), durationMs: 1200 },
    ],
    async onReset() {
      try {
      await salesStream.pause();
      const next = await backofficeRuntime.resetWorkspace();
      setWorkspace(next);
      syncCustomerFields(next);
      setSelectedOrderId(null);
      setManualOpen(false);
      setLoadError(null);
      setLatestSale(null);
      setSearchDraft(null);
      setFeedback("Snapshot local preparado para revisión operativa.");
    
      } catch (error: unknown) {
        throw new Error(text(error instanceof Error ? error.message : "La operación mock no pudo completarse."));
      }
    },
    async onStep(step) {
      try {
      let next: BackofficeWorkspace;
      if (step === "metrics") next = await backofficeRuntime.setPeriod({ period: "feb-2025" });
      else if (step === "order") {
        const result = await backofficeRuntime.createManualOrder({ customerId: "CLI-8841", items: [{ label: "Macetas Raw", quantity: 1 }], totalCents: 24000 });
        next = result.workspace;
        setSelectedOrderId(result.order.id);
        setFeedback("Pedido manual registrado y añadido al audit log.");
      } else if (step === "dossier") next = await backofficeRuntime.selectCustomer({ customerId: "CLI-8841" });
      else if (step === "invoice") next = await backofficeRuntime.emitInvoice({ invoiceId: "FAC-2025-089" });
      else if (step === "stock") next = await backofficeRuntime.updateStock({ sku: "JARRON-RAW-05", quantity: 11 });
      else {
        next = await backofficeRuntime.selectCustomer({ customerId: null });
        setSelectedOrderId(null);
        setFeedback("Revisión completada. Pedidos, facturación y stock sincronizados localmente.");
      }
      setWorkspace(next);
      syncCustomerFields(next);
    
      } catch (error: unknown) {
        throw new Error(text(error instanceof Error ? error.message : "La operación mock no pudo completarse."));
      }
    },
  });

  const canStream = workspace?.simulationState === "live" && workspace.period === "feb-2025"
    && workspace.role !== "LECTOR" && !manualOpen && playback.state.status !== "running" && playback.state.status !== "paused";
  const salesStream = useDemoPlayback({
    continuous: true,
    suspended: !canStream,
    steps: [
      { id: "online", label: "Online", durationMs: 6_500 },
      { id: "retail", label: "Retail", durationMs: 9_000 },
      { id: "wholesale", label: "Wholesale", durationMs: 7_000 },
    ],
    onReset() {},
    async onStep() {
      const { workspace: next, order } = await backofficeRuntime.receiveSampleSale();
      if (!order) return;
      setWorkspace(next);
      setLatestSale(`${order.id} · ${order.customerName} · +${formatCents(order.totalCents)}`);
    },
  });

  const runAction = useCallback(async (action: () => Promise<BackofficeWorkspace>, message?: string) => {
    try { const nextWorkspace = await action(); setWorkspace(nextWorkspace); syncCustomerFields(nextWorkspace); if (message) setFeedback(message); else if (nextWorkspace.toast) setFeedback(nextWorkspace.toast); }
    catch (error) { setFeedback(error instanceof Error ? error.message : "La operación no se pudo completar."); }
  }, [syncCustomerFields]);

  const selectedCustomer = useMemo(() => workspace ? getCustomer(workspace, workspace.selectedCustomerId) : null, [workspace]);
  const filteredOrders = useMemo(() => workspace ? getFilteredBackofficeOrders(workspace) : [], [workspace]);
  const visibleOrders = useMemo(() => workspace ? getPaginatedBackofficeOrders(workspace) : [], [workspace]);
  const can = (permission: "create-order" | "emit-invoice" | "edit-customer" | "update-stock" | "export-data") => workspace ? hasBackofficePermission(workspace.role, permission) : false;

  const walkthrough = <DemoPlaybackControls guide="backoffice" playback={playback} />;

  if (!workspace) return <section className={styles.backoffice} aria-label="Business backoffice">{walkthrough}{loadError ? <div role="alert"><p>{text(loadError)}</p><button onClick={() => void playback.reset()} type="button">{text("REINTENTAR CARGA")}</button></div> : <div className={styles.skeletonShell} aria-label={text("Cargando datos del backoffice")}><span /><span /><span /><span /><span /><span /></div>}</section>;

  if (workspace.simulationState === "skeletons") return <section className={styles.backoffice} aria-label="Business backoffice">{walkthrough}<div className={styles.skeletonShell} aria-label={text("Cargando datos del backoffice")}><span /><span /><span /><span /><span /><span /><button onClick={() => void runAction(() => backofficeRuntime.setSimulationState({ state: "live" }), "Vista operativa recuperada.")} type="button">{text("VOLVER A EN VIVO →")}</button></div></section>;

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / 5));
  const page = Math.min(Math.max(1, workspace.page), totalPages);
  const series = workspace.revenueSeries[workspace.period];
  const previousSeries = workspace.revenueSeries["jan-2025"];
  const max = Math.ceil(Math.max(...series.map((point) => point.currentCents), ...previousSeries.map((point) => point.currentCents), 1) / 500_000) * 500_000;
  const chartY = (cents: number) => 150 - cents / max * 125;
  const chartX = (index: number) => 50 + index * 100;
  const toChartPoints = (points: typeof series) => points.map((point, index) => `${chartX(index)},${chartY(point.currentCents)}`).join(" ");
  const salesPaused = salesStream.state.status === "paused";
  const salesLabel = locale === "en"
    ? (salesStream.error ? "Restart sales" : salesPaused ? "Resume sales" : "Pause sales")
    : (salesStream.error ? "Reiniciar ventas" : salesPaused ? "Reanudar ventas" : "Pausar ventas");
  const livePeriod = workspace.period === "feb-2025";
  const salesStatus = livePeriod
    ? latestSale ?? (locale === "en" ? "Awaiting the next sample payment." : "Esperando el próximo cobro simulado.")
    : (locale === "en" ? "Historical comparison. Live payments appear in February." : "Comparativa histórica. Los cobros en directo se muestran en febrero.");

  async function createManualOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const result = await backofficeRuntime.createManualOrder({ customerId: manualCustomerId, items: [{ label: manualItem, quantity: Number(manualQuantity) }], totalCents: Number(manualTotal) });
      setWorkspace(result.workspace); setFeedback("Pedido manual registrado y añadido al audit log."); setManualOpen(false);
    } catch (error) { setFeedback(error instanceof Error ? error.message : "El pedido no se pudo registrar."); }
  }

  async function exportCsv() {
    try {
      const result = await backofficeRuntime.exportOrdersCsv();
      const url = URL.createObjectURL(new Blob([result.content], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = result.filename; anchor.click(); URL.revokeObjectURL(url);
      setFeedback("CSV local exportado con el filtro actual."); await refresh();
    } catch (error) { setFeedback(error instanceof Error ? error.message : "La exportación no se pudo completar."); }
  }

  return <section className={styles.backoffice} aria-label="Business backoffice">
    {walkthrough}
    <div className={styles.simulatorBar}><div className={styles.simulatorControls}><span className={styles.monoMuted}>{text("[ SIMULADOR DE ESTADOS ]:")}</span>{STATES.map((state) => <button aria-pressed={workspace.simulationState === state.value} className={workspace.simulationState === state.value ? styles.simulationActive : ""} key={state.value} onClick={() => void runAction(() => backofficeRuntime.setSimulationState({ state: state.value }))} type="button">[ {text(state.label)} ]</button>)}</div><div className={styles.roleControls} aria-label={text("Selector de rol")}><span className={styles.monoMuted}>{text("{ ROL: }")}</span>{ROLES.map((role) => <button aria-pressed={workspace.role === role} className={workspace.role === role ? styles.roleActive : ""} key={role} onClick={() => void runAction(() => backofficeRuntime.setRole({ role }))} type="button">[ {text(role)} ]</button>)}</div></div>
    <div className={styles.controlRibbon}><label className={styles.searchField}><span>✦ FIND_SYS:</span><input aria-label={text("Buscar en el backoffice")} onBlur={() => setSearchDraft(null)} onChange={(event) => { const search = event.target.value; setSearchDraft(search); void runAction(() => backofficeRuntime.setSearch({ search })); }} placeholder={text("Pedido, cliente, empresa, artículo...")} value={searchDraft ?? workspace.search} /></label><label className={styles.periodField}><span>{text("[ PERIODO ]")}</span><select aria-label={text("Periodo")} onChange={(event) => void runAction(() => backofficeRuntime.setPeriod({ period: event.target.value as BackofficePeriod }))} value={workspace.period}><option value="feb-2025">{text("ESTE MES // 01 FEB - 28 FEB 2025")}</option><option value="jan-2025">{text("ENERO 2025 // COMPARATIVA")}</option></select></label></div>
    {workspace.role === "LECTOR" ? <div className={styles.readerBanner} role="status"><span>{text("🔒 [ AVISO DE ACCESO RESTRINGIDO ] // Modo Lector activo. Las mutaciones están inhabilitadas.")}</span><button onClick={() => void runAction(() => backofficeRuntime.setRole({ role: "ADMIN" }))} type="button">{text("SOLICITAR ELEVACIÓN →")}</button></div> : null}
    <div className={styles.workspaceGrid}><aside className={styles.sidebar} aria-label={text("Navegación de backoffice")}><div><div className={styles.brandBlock}><strong>KÖNIG // ATELIER</strong><span>{text("BOTÁNICO & CERÁMICA")}</span><small>{text("SISTEMA BACKOFFICE · V.9.42")}</small></div><nav className={styles.sideNav}>{[["RESUMEN", "ACTIVO"], ["PEDIDOS", "05"], ["CLIENTES", "418"], ["FACTURAS", "3 PEND"], ["INVENTARIO", "⚠ STOCK"], ["EQUIPO", "4"]].map(([label, badge]) => <a href={`#${label.toLowerCase()}`} key={label}><span>· {text(label)}</span><b>{text(badge)}</b></a>)}</nav></div><div className={styles.profileBlock}><strong>JM · Juanma M.</strong><span>{"{ "}{text(workspace.role)}{" }"}</span><small>admin@konig-studio.es</small></div></aside>
      <main className={styles.mainCanvas}><div className={styles.kpiGrid}>{workspace.metrics[workspace.period].map((metric) => <article className={styles.kpiCard} key={metric.id}><span>{text(metric.label)}</span><em>{text(metric.trend)}</em><strong>{metric.value}</strong><small>{text(metric.detail)}</small></article>)}</div>
        <section className={styles.panel} aria-labelledby="revenue-title">
          <div className={styles.panelHeader}>
            <div>
              <span className={styles.eyebrow}>{livePeriod
                ? (locale === "en" ? "SIMULATED SALES · FEBRUARY 2025" : "VENTAS SIMULADAS · FEBRERO 2025")
                : (locale === "en" ? "SALES HISTORY · JANUARY 2025" : "HISTÓRICO DE VENTAS · ENERO 2025")}</span>
              <h2 id="revenue-title">{text("Flujo de ingresos")}</h2>
            </div>
            {livePeriod ? <Button size="sm" variant="secondary" onClick={() => void (salesStream.error ? salesStream.start() : salesPaused ? salesStream.resume() : salesStream.pause())}>{salesLabel}</Button> : null}
          </div>
          <p className={styles.feedback} aria-live="polite">
            {salesStream.error
              ? (locale === "en" ? "Sales stream stopped." : "La simulación de ventas se ha detenido.")
              : salesStatus}
          </p>
          <div className={styles.chartWrap}>
            <svg aria-label={text("Gráfica comparativa de facturación")} preserveAspectRatio="none" role="img" viewBox="0 0 400 170">
              {livePeriod ? <polyline className={styles.chartLineMuted} points={toChartPoints(previousSeries)} vectorEffect="non-scaling-stroke" /> : null}
              <polyline className={styles.chartLine} points={toChartPoints(series)} vectorEffect="non-scaling-stroke" />
              {series.map((point, index) => (
                <line className={styles.chartDot} key={point.label} strokeLinecap="round" vectorEffect="non-scaling-stroke"
                  x1={chartX(index)} x2={chartX(index)} y1={chartY(point.currentCents)} y2={chartY(point.currentCents)} />
              ))}
            </svg>
            <div className={styles.chartLabels}>{series.map((point) => <span key={point.label}>{point.label}<b>{formatCents(point.currentCents)}</b></span>)}</div>
          </div>
        </section>
        <section className={styles.panel} id="pedidos" aria-labelledby="orders-title"><div className={styles.panelHeader}><div><span className={styles.eyebrow}>{text("LEDGER OPERATIVO // BUFFER FIFO EN MEMORIA")}</span><h2 id="orders-title">{text("Últimos pedidos")}</h2></div><div className={styles.actions}><button disabled={!can("export-data")} onClick={() => void exportCsv()} type="button">{text("EXPORTAR CSV")}</button><button disabled={!can("create-order")} onClick={() => setManualOpen((open) => !open)} type="button">{text("+ REGISTRAR PEDIDO MANUAL")}</button></div></div><p aria-live="polite" className={styles.feedback}>{text(feedback)}</p>{manualOpen ? <form className={styles.manualForm} onSubmit={createManualOrder}><label>{text("Cliente")}<select onChange={(event) => setManualCustomerId(event.target.value)} value={manualCustomerId}>{workspace.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select></label><label>{text("Artículo")}<input onChange={(event) => setManualItem(event.target.value)} required value={manualItem} /></label><label>{text("Uds.")}<input min="1" onChange={(event) => setManualQuantity(event.target.value)} required type="number" value={manualQuantity} /></label><label>{text("Total céntimos")}<input min="0" onChange={(event) => setManualTotal(event.target.value)} required type="number" value={manualTotal} /></label><button type="submit">{text("GUARDAR PEDIDO")}</button></form> : null}{workspace.simulationState === "empty" ? <div className={styles.emptyState}><strong>{text("TABLA VACÍA // STREAM PAUSADO")}</strong><p>{text("No hay pedidos visibles con este escenario.")}</p><button onClick={() => void runAction(() => backofficeRuntime.setSimulationState({ state: "live" }), "Stream reiniciado; vista operativa recuperada.")} type="button">{text("REINICIAR STREAM →")}</button></div> : visibleOrders.length === 0 ? <div aria-label={text("Búsqueda sin resultados")} className={styles.emptyState} role="status"><strong>{text("SIN RESULTADOS")}</strong><p>{text("No hay pedidos que coincidan con la búsqueda.")}</p><button onClick={() => void runAction(() => backofficeRuntime.setSearch({ search: "" }))} type="button">{text("LIMPIAR BÚSQUEDA")}</button></div> : <div className={styles.tableWrap}><table><caption className={styles.visuallyHidden}>{text("Últimos pedidos")}</caption><thead><tr><th>{text("ID / CLIENTE")}</th><th>{text("ARTÍCULOS")}</th><th>{text("TIEMPO")}</th><th>{text("IMPORTE")}</th><th>{text("ESTADO")}</th><th>{text("ACCIÓN")}</th></tr></thead><tbody>{visibleOrders.map((order) => <tr key={order.id}><td><strong>{order.id}</strong><span>{order.customerName} · {order.company}</span></td><td>{order.items.map((item) => `${item.label} ×${item.quantity}`).join(", ")}</td><td>{order.relativeTime}</td><td>{formatCents(order.totalCents)}</td><td><span className={styles[`status_${order.status}`] ?? styles.status_default}>{text(orderStatusLabels[order.status])}</span></td><td><button onClick={() => { setSelectedOrderId(order.id); void runAction(() => backofficeRuntime.selectCustomer({ customerId: order.customerId })); }} type="button">{text("[ VER ]")}</button></td></tr>)}</tbody></table></div>}<div className={styles.pagination}><span>{text("MOSTRANDO")}{" "}{visibleOrders.length} {" "}{text("DE")}{" "}{filteredOrders.length} {" "}{text("REGISTROS")}</span><div><button aria-label={text("Página anterior")} disabled={page <= 1} onClick={() => void runAction(() => backofficeRuntime.setPage({ page: page - 1 }))} type="button">←</button><b>{page} / {totalPages}</b><button aria-label={text("Página siguiente")} disabled={page >= totalPages} onClick={() => void runAction(() => backofficeRuntime.setPage({ page: page + 1 }))} type="button">→</button></div></div></section>
        <div className={styles.lowerGrid}><section className={styles.panel} id="facturas" aria-labelledby="invoices-title"><div className={styles.panelHeader}><div><span className={styles.eyebrow}>{text("CUENTAS POR COBRAR")}</span><h2 id="invoices-title">{text("Facturas pendientes")}</h2></div><span className={styles.warningLabel}>{text("3 PEND")}</span></div>{workspace.invoices.map((invoice) => <div className={styles.listRow} key={invoice.id}><div><strong>{invoice.id}</strong><span>{invoice.customer}</span></div><b>{formatCents(invoice.amountCents)}</b><span className={invoice.status === "overdue" ? styles.overdue : styles.warningLabel}>{text(invoiceStatusLabels[invoice.status])}</span><button disabled={!can("emit-invoice")} onClick={() => void runAction(() => backofficeRuntime.emitInvoice({ invoiceId: invoice.id }), `${invoice.id} procesada.`)} type="button">{text("EMITIR")}</button></div>)}</section><section className={styles.panel} id="inventario" aria-labelledby="stock-title"><div className={styles.panelHeader}><div><span className={styles.eyebrow}>{text("ALERTAS DE STOCK")}</span><h2 id="stock-title">{text("Inventario sensible")}</h2></div><span className={styles.warningLabel}>LIVE</span></div>{workspace.stockAlerts.map((alert) => <div className={styles.stockRow} key={alert.sku}><div><strong>{alert.label}</strong><span>{alert.sku} {" "}{text("· mínimo")}{" "}{alert.minimum}</span></div><div className={styles.stockMeter}><span style={{ width: `${Math.min(100, alert.quantity / alert.minimum * 100)}%` }} /></div><b className={alert.severity === "critical" ? styles.critical : styles.warningLabel}>{alert.quantity} {" "}{text("uds")}</b><button disabled={!can("update-stock")} onClick={() => void runAction(() => backofficeRuntime.updateStock({ sku: alert.sku, quantity: alert.quantity + 1 }), `${alert.sku} actualizado.`)} type="button">+1</button></div>)}</section></div>
        <section className={styles.panel} aria-labelledby="audit-title"><div className={styles.panelHeader}><div><span className={styles.eyebrow}>AUDIT LOG // REALTIME MOCK</span><h2 id="audit-title">{text("Actividad del sistema")}</h2></div><span className={styles.syncBadge}>{text("EN VIVO")}</span></div><div className={styles.auditLog}>{workspace.auditEvents.slice(0, 6).map((event) => <div className={styles.auditRow} key={event.id}><span>{event.at}</span><strong>{`{${event.actor}}`}</strong><p>{text(event.message)}</p></div>)}</div></section>
      </main></div>
    <Drawer description={text("Expediente operativo del cliente seleccionado")} onClose={() => { setSelectedOrderId(null); void runAction(() => backofficeRuntime.selectCustomer({ customerId: null })); }} open={Boolean(selectedCustomer)} closeLabel={text("Cerrar panel")} title={text(selectedCustomer ? `EXPEDIENTE // ${selectedCustomer.id}` : "EXPEDIENTE CLIENTE")}>{selectedCustomer ? <div className={styles.drawerContent}>{playback.state.status === "running" || playback.state.status === "paused" ? <DemoPlaybackControls playback={playback} /> : null}{selectedOrderId ? <p className={styles.feedback}>{text("Pedido seleccionado:")}{" "}<strong>{selectedOrderId}</strong></p> : null}<div className={styles.drawerIdentity}><strong>{selectedCustomer.name}</strong><span>{selectedCustomer.email}</span><small>{selectedCustomer.phoneAndAddress}</small></div><div className={styles.drawerMetrics}><span>{text("GASTO TOTAL")}{" "}<b>{formatCents(selectedCustomer.totalSpendCents)}</b></span><span>{text("PEDIDOS")}{" "}<b>{selectedCustomer.orderCount}</b></span><span>{text("TICKET MEDIO")}{" "}<b>{formatCents(selectedCustomer.averageTicketCents)}</b></span></div><h3>{text("HISTORIAL")}</h3>{selectedCustomer.history.map((item) => <div className={styles.historyRow} key={item.orderId}><strong>{item.orderId}</strong><span>{item.items}</span><b>{formatCents(item.totalCents)}</b></div>)}<form className={styles.editForm} onSubmit={(event) => { event.preventDefault(); void runAction(() => backofficeRuntime.editCustomer({ customerId: selectedCustomer.id, name: editName, email: editEmail, internalNotes: editNotes }), "Expediente actualizado."); }}><label>{text("Nombre")}<input disabled={!can("edit-customer")} onChange={(event) => setEditName(event.target.value)} value={editName} /></label><label>Email<input disabled={!can("edit-customer")} onChange={(event) => setEditEmail(event.target.value)} type="email" value={editEmail} /></label><label>{text("Anotaciones internas")}<textarea disabled={!can("edit-customer")} onChange={(event) => setEditNotes(event.target.value)} value={editNotes} /></label><Button disabled={!can("edit-customer")} type="submit" variant="accent">{text("GUARDAR EXPEDIENTE")}</Button></form></div> : null}</Drawer>
    <MarketChart />
  </section>;
}
