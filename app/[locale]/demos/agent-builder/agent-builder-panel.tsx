"use client";

import { useAgentBuilderText } from "./agent-builder-copy";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import {
  Badge,
  Button,
  InputField,
  Modal,
  SelectField,
  StatusIndicator,
  TextareaField,
} from "@/app/components/ui";
import { cn } from "@/app/components/ui/utils";
import { DemoPlaybackControls } from "@/app/components/demo-playback-controls";
import { useDemoPlayback } from "@/app/lib/use-demo-playback";
import { useLocale } from "@/app/lib/locale-context";
import {
  AGENT_CONFIG_FIXTURE,
  AGENT_PERSONALITY_PRESETS,
  createAgentPreviewMessages,
  AGENT_QUICK_PROMPT_FIXTURES,
  agentBuilderRepository,
  agentRuntimeService,
  AgentDeploymentError,
  countActiveAgentConnectors,
  createAgentRuntimeFixture,
  validateAgentForDeployment,
  type AgentConfig,
  type AgentKnowledgeSource,
  type AgentRuntimeSnapshot,
  type AgentRuntimeState,
  type AgentSourceType,
  type AgentValidationErrors,
} from "@/app/[locale]/demos/agent-builder/domain";

type MobileView = "config" | "runtime";
type SyncStatus = "synced" | "pending" | "error";

const STATE_OPTIONS: readonly { id: AgentRuntimeState; label: string }[] = [
  { id: "idle", label: "01. EN ESPERA" },
  { id: "typing", label: "02. GENERANDO RESPUESTA" },
  { id: "error", label: "03. ERROR DE INFERENCIA" },
  { id: "deployed", label: "04. RECIÉN DESPLEGADO" },
];

const stateStatus: Record<AgentRuntimeState, { label: string; status: "active" | "error" | "idle" }> = {
  idle: { label: "EN ESPERA", status: "idle" },
  typing: { label: "GENERANDO RESPUESTA", status: "active" },
  error: { label: "ERROR DE INFERENCIA", status: "error" },
  deployed: { label: "RECIÉN DESPLEGADO", status: "active" },
};

const sourceTypeOptions = [
  { label: "FILE / documento local", value: "FILE" },
  { label: "URL / referencia mock", value: "URL" },
] as const;

const contextWindowOptions = [
  { label: "128K TOKENS / extendida", value: "128K TOKENS" },
  { label: "64K TOKENS / estándar", value: "64K TOKENS" },
  { label: "32K TOKENS / compacta", value: "32K TOKENS" },
] as const;

const modelOptions = [
  { label: "Claude 3.5 Sonnet / low latency", value: "claude-3-5-sonnet" },
  { label: "GPT-5 mini / rápido", value: "gpt-5-mini" },
  { label: "GPT-5 / razonamiento", value: "gpt-5" },
] as const;

const temperatureOptions = [
  { label: "0.0 / determinista", value: "0.0" },
  { label: "0.15 / strict", value: "0.15" },
  { label: "0.2 / equilibrada", value: "0.2" },
  { label: "0.7 / exploratoria", value: "0.7" },
] as const;

function sourceLabel(reference: string): string {
  const cleanReference = reference.trim();
  const lastSegment = cleanReference.split("/").pop()?.split("?")[0];
  return lastSegment || cleanReference || "Fuente sin referencia";
}

function syncLabel(status: SyncStatus): string {
  if (status === "pending") return "CONFIGURACIÓN SINCRONIZANDO";
  if (status === "error") return "CONFIGURACIÓN EN MEMORIA";
  return "CONFIGURACIÓN SINCRONIZADA";
}

function syncStatusIndicator(status: SyncStatus): "active" | "error" | "idle" {
  if (status === "error") return "error";
  if (status === "pending") return "idle";
  return "active";
}

function MessageCard({ message }: { message: AgentRuntimeSnapshot["messages"][number] }) {
  const t = useAgentBuilderText();
  const isAgent = message.role === "agent";

  return (
    <article className={cn("grid gap-space-sm", isAgent ? "border border-border p-space-md" : "justify-items-end")}>
      <div className="flex flex-wrap items-center gap-space-sm font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">
        <span className={isAgent ? "text-accent" : "text-primary"}>{isAgent ? t("Agente") : t("Tú")}</span>
        {message.latency ? <span>{message.latency}</span> : null}
      </div>
      <div className={cn("max-w-3xl text-body-md leading-relaxed", isAgent ? "text-primary" : "bg-surface-container px-space-md py-space-lg text-on-surface") }>
        <p>{isAgent ? t(message.content) : message.content}</p>
      </div>
      {isAgent && message.tokenUsage !== undefined ? (
        <p className="font-mono text-mono-code text-on-surface-variant">{message.tokenUsage} tokens</p>
      ) : null}
    </article>
  );
}

export function AgentBuilderPanel() {
  const t = useAgentBuilderText();
  const locale = useLocale();
  const [agent, setAgent] = useState<AgentConfig>(() => ({
    ...AGENT_CONFIG_FIXTURE,
    connectors: AGENT_CONFIG_FIXTURE.connectors.map((connector) => ({ ...connector })),
    sources: AGENT_CONFIG_FIXTURE.sources.map((source) => ({ ...source })),
  }));
  const [runtime, setRuntime] = useState<AgentRuntimeSnapshot>(() => createAgentRuntimeFixture());
  const [mobileView, setMobileView] = useState<MobileView>("config");
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("synced");
  const [feedback, setFeedback] = useState(t("Núcleo determinista activo. Workspace mock preparado."));
  const [validationErrors, setValidationErrors] = useState<AgentValidationErrors>({});
  const [prompt, setPrompt] = useState("");
  const [isPromptRunning, setIsPromptRunning] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [sourceType, setSourceType] = useState<AgentSourceType>("FILE");
  const [sourceReference, setSourceReference] = useState("");
  const [sourceError, setSourceError] = useState("");
  const [previewEnabled, setPreviewEnabled] = useState(true);
  const automaticPreview = useRef(true);

  useEffect(() => {
    let active = true;

    void agentBuilderRepository.getSnapshot().then((snapshot) => {
      if (!active) return;
      setAgent(snapshot.agent);
      setRuntime(snapshot.runtime);
      if (snapshot.agent.deployedVersion) {
        setFeedback(`Agente desplegado en modo mock con versión ${snapshot.agent.deployedVersion}.`);
      }
    }).catch(() => {
      if (active) setFeedback(t("No se pudo hidratar el snapshot; se mantiene el fixture seguro en memoria."));
    });

    return () => {
      active = false;
    };
  }, [t]);

  const activeConnectorCount = useMemo(() => countActiveAgentConnectors(agent), [agent]);
  const currentState = runtime.state;
  const currentStatus = stateStatus[currentState];
  const playback = useDemoPlayback({
    autoStartAfterMs: previewEnabled ? 4_000 : undefined,
    steps: [
      { id: "sources", label: locale === "en" ? "Connect local knowledge" : "Conectar conocimiento local", durationMs: 900 },
      { id: "inference", label: locale === "en" ? "Generate mock response" : "Generar respuesta mock", durationMs: 900 },
      { id: "response", label: locale === "en" ? "Review deterministic trace" : "Revisar traza determinista", durationMs: 900 },
      { id: "deploy", label: locale === "en" ? "Deploy locally" : "Desplegar localmente", durationMs: 900 },
    ],
    onReset: async () => {
      automaticPreview.current = false;
      setPreviewEnabled(false);
      setAgent(await agentBuilderRepository.reset(AGENT_CONFIG_FIXTURE.id));
      setRuntime(await agentRuntimeService.resetPlayback(AGENT_CONFIG_FIXTURE.id));
      setValidationErrors({});
      setPrompt("");
      setFeedback(locale === "en" ? "Mock workspace restored. Ready to play." : "Workspace mock restaurado. Listo para reproducir.");
    },
    onStep: async (stepId) => {
      if (automaticPreview.current) {
        if (stepId === "sources") {
          setFeedback(locale === "en" ? "Sample case: investigate a slow order service." : "Caso de prueba: diagnosticar un servicio de pedidos lento.");
        } else if (stepId === "inference") {
          setRuntime((current) => ({ ...current, state: "typing" }));
        } else if (stepId === "response") {
          setRuntime((current) => ({
            ...current,
            state: agent.runtimeState,
            messages: [...current.messages, ...createAgentPreviewMessages(locale, agent.sources)],
          }));
        } else {
          setFeedback(locale === "en" ? "Sample answer ready. Open Try it to inspect it or ask your own question." : "Respuesta de ejemplo lista. Abre Probarlo para verla o hacer tu propia pregunta.");
        }
        return;
      }
      if (stepId === "sources") {
        const updated = await agentBuilderRepository.update(AGENT_CONFIG_FIXTURE.id, { connectors: AGENT_CONFIG_FIXTURE.connectors.map((connector) => ({ ...connector, enabled: true })) });
        setAgent(updated);
        setFeedback(locale === "en" ? "Knowledge sources and connectors ready." : "Fuentes de conocimiento y conectores preparados.");
      } else if (stepId === "inference") {
        setRuntime(await agentRuntimeService.setState(AGENT_CONFIG_FIXTURE.id, "typing"));
        setMobileView("runtime");
      } else if (stepId === "response") {
        setRuntime(await agentRuntimeService.run({ agentId: AGENT_CONFIG_FIXTURE.id, prompt: AGENT_QUICK_PROMPT_FIXTURES[0] }));
        setFeedback(locale === "en" ? "Deterministic response and metrics available." : "Respuesta determinista y métricas disponibles.");
      } else {
        const result = await agentRuntimeService.deploy(AGENT_CONFIG_FIXTURE.id);
        setAgent(result.agent);
        setRuntime((current) => ({ ...current, state: "deployed" }));
        setFeedback(locale === "en" ? `Agent deployed locally: ${result.version}.` : `Agente desplegado localmente: ${result.version}.`);
      }
    },
  });

  function takeControl() {
    setPreviewEnabled(false);
    if (!automaticPreview.current) return;
    void playback.pause();
    setRuntime((current) => current.state === "typing" ? { ...current, state: agent.runtimeState } : current);
  }

  function focusFirstError(errors: AgentValidationErrors): void {
    const firstField = Object.keys(errors)[0];
    if (!firstField || typeof document === "undefined") return;
    openStep("config", `agent-${firstField}`);
  }

  function persistAgentPatch<Key extends keyof AgentConfig>(key: Key, value: AgentConfig[Key]): void {
    saveAgentPatch({ [key]: value });
  }

  function openStep(view: MobileView, id: string) {
    setMobileView(view);
    window.requestAnimationFrame(() => {
      const field = document.getElementById(id);
      const details = field?.closest("details");
      if (details) details.open = true;
      field?.focus();
    });
  }

  function saveAgentPatch(patch: Partial<AgentConfig>): void {
    takeControl();
    setAgent((current) => ({ ...current, ...patch }));
    setValidationErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => !(key in patch))));
    setSyncStatus("pending");

    void agentBuilderRepository.update(agent.id, patch).then((updatedAgent) => {
      setAgent(updatedAgent);
      setSyncStatus("synced");
      setFeedback("Cambios locales sincronizados en el workspace mock.");
    }).catch(() => {
      setSyncStatus("error");
      setFeedback("El cambio queda activo en memoria, pero no pudo persistirse localmente.");
    });
  }

  function handleConnectorToggle(connectorId: string, enabled: boolean): void {
    const connectors = agent.connectors.map((connector) => (
      connector.id === connectorId ? { ...connector, enabled } : connector
    ));
    persistAgentPatch("connectors", connectors);
  }

  function handleAddSource(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const reference = sourceReference.trim();
    if (!reference) {
      setSourceError("Añade una referencia mock antes de registrar la fuente.");
      return;
    }

    const source: AgentKnowledgeSource = {
      id: `source-local-${agent.sources.length + 1}`,
      type: sourceType,
      label: sourceLabel(reference),
      reference,
    };
    persistAgentPatch("sources", [...agent.sources, source]);
    setSourceReference("");
    setSourceError("");
    setIsSourceModalOpen(false);
    setFeedback(`Fuente ${source.label} añadida al workspace mock.`);
  }

  function handleRemoveSource(sourceId: string): void {
    persistAgentPatch("sources", agent.sources.filter((source) => source.id !== sourceId));
    setFeedback("Fuente mock eliminada; no se ha leído ningún recurso externo.");
  }

  function validateConfiguration(): boolean {
    const result = validateAgentForDeployment(agent);
    setValidationErrors(result.errors);
    if (!result.valid) {
      setFeedback("Schema inválido: revisa los campos marcados antes de desplegar.");
      focusFirstError(result.errors);
      return false;
    }

    setFeedback("Schema válido: el agente está preparado para el despliegue mock.");
    return true;
  }

  async function handleDeploy(): Promise<void> {
    takeControl();
    if (!validateConfiguration()) return;

    try {
      const result = await agentRuntimeService.deploy(agent.id);
      setAgent(result.agent);
      setRuntime((current) => ({ ...current, state: "deployed" }));
      setValidationErrors({});
      setFeedback(`Agente desplegado en modo mock con versión ${result.version}.`);
    } catch (error) {
      if (error instanceof AgentDeploymentError) {
        setValidationErrors(error.validation.errors);
        setFeedback("El despliegue mock está bloqueado por la configuración actual.");
        focusFirstError(error.validation.errors);
        return;
      }

      setFeedback("No se pudo completar el despliegue mock.");
    }
  }

  async function handleStateChange(state: AgentRuntimeState): Promise<void> {
    takeControl();
    const nextRuntime = await agentRuntimeService.setState(agent.id, state);
    setRuntime(nextRuntime);
    setAgent((current) => ({ ...current, runtimeState: state }));
    setFeedback(`Estado operativo cambiado a ${stateStatus[state].label.toLowerCase()}.`);
  }

  async function handleRunPrompt(nextPrompt = prompt): Promise<void> {
    takeControl();
    const cleanPrompt = nextPrompt.trim();
    if (isPromptRunning) return;
    if (!cleanPrompt) {
      setFeedback("Escribe una instrucción o selecciona un prompt rápido.");
      return;
    }

    setIsPromptRunning(true);
    setRuntime((current) => ({ ...current, state: "typing" }));
    try {
      const nextRuntime = await agentRuntimeService.run({ agentId: agent.id, prompt: cleanPrompt });
      const updatedAgent = await agentBuilderRepository.get(agent.id);
      if (updatedAgent) setAgent(updatedAgent);
      setRuntime(nextRuntime);
      setPrompt("");
      setFeedback(nextRuntime.state === "error" ? "La inferencia mock devolvió un error controlado." : "Traza completada con respuesta determinista.");
    } catch {
      setRuntime((current) => ({ ...current, state: "error", latency: "—" }));
      setFeedback("No se pudo completar la respuesta mock. Inténtalo de nuevo.");
    } finally {
      setIsPromptRunning(false);
    }
  }

  async function handleResetConversation(): Promise<void> {
    takeControl();
    const nextRuntime = await agentRuntimeService.resetConversation(agent.id);
    setRuntime(nextRuntime);
    setFeedback("Conversación reiniciada. La configuración del agente permanece intacta.");
  }

  return (
    <div className="grid overflow-hidden border border-border bg-surface text-on-surface">
      <nav aria-label={t("Pasos para crear un agente")} className="grid gap-space-md border-b border-border bg-surface-lowest p-margin sm:p-margin-tablet">
        <p className="max-w-prose text-body-md text-on-surface-variant">{t("Elige una plantilla, ajusta sus instrucciones y hazle una pregunta. La respuesta se simula en esta demo.")}</p>
        <ol className="grid grid-cols-3 gap-space-xs">
          {([
            ["Qué hace", "config", "agent-purpose-title"],
            ["Qué información usa", "config", "agent-sources-title"],
            ["Probarlo", "runtime", "agent-prompt-input"],
          ] as const).map(([label, view, id], index) => (
            <li key={id}>
              <Button className="h-full w-full justify-start text-start" size="sm" onClick={() => openStep(view, id)} variant={view === "runtime" ? "accent" : "secondary"}>
                {index + 1}. {t(label)}
              </Button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="grid gap-space-md border-b border-border bg-surface-lowest px-margin py-space-md sm:px-margin-tablet lg:px-space-lg">
        <div className="grid gap-space-sm">
          <div className="flex flex-wrap items-center gap-space-sm font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">
            <Link className="text-accent hover:text-primary" href={`/${locale}/`}>{t("← VOLVER AL PORTFOLIO")}</Link>
          </div>
          <div className="flex flex-wrap items-center gap-space-sm">
            <Button onClick={() => void handleResetConversation()} size="sm" variant="secondary">{t("[ REINICIAR CONVERSACIÓN ]")}</Button>
            <Button onClick={() => void handleDeploy()} size="sm" variant="accent">{t("DESPLEGAR AGENTE [ ✦ ]")}</Button>
          </div>
          <p aria-live="polite" className="max-w-3xl text-body-sm text-on-surface-variant" role="status">{t(feedback)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 border-b border-border bg-surface lg:hidden" role="tablist" aria-label={t("Paneles del Agent Builder")}>
        {(["config", "runtime"] as const).map((view) => (
          <button
            aria-selected={mobileView === view}
            className={cn(
              "min-h-12 border-e border-border px-space-sm font-headline text-label-caps uppercase tracking-[0.08em] last:border-e-0",
              mobileView === view ? "bg-surface-high text-primary" : "text-on-surface-variant",
            )}
            key={view}
            onClick={() => setMobileView(view)}
            role="tab"
            type="button"
          >
            {t(view === "config" ? "✦ [ { CONFIGURAR } ]" : "[ PROBAR (CHAT) ]")}
          </button>
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <section aria-labelledby="agent-config-title" className={cn(mobileView === "config" ? "flex" : "hidden", "min-w-0 flex-col bg-surface lg:col-span-5 lg:flex")} id="panel-configuration">
          <header className="grid gap-space-md border-b border-border bg-surface-lowest p-margin sm:p-margin-tablet lg:p-space-lg">
            <div className="flex flex-wrap items-end justify-between gap-space-md">
              <div>
                <h1 className="font-headline text-headline-lg uppercase leading-none tracking-[-0.02em] text-primary" id="agent-config-title">{t("Configuración del agente")}</h1>
              </div>
              <Badge>{agent.revision}</Badge>
            </div>
          </header>

          <div className="grid gap-space-lg p-margin sm:p-margin-tablet lg:p-space-lg">
            <section className="grid gap-space-md" aria-labelledby="agent-purpose-title">
              <h2 className="scroll-mt-24 font-headline text-headline-md text-primary" id="agent-purpose-title" tabIndex={-1}>{t("Qué hace")}</h2>
              <InputField
                id="agent-name"
                label={t("Nombre visible del agente")}
                onChange={(event) => persistAgentPatch("name", event.target.value)}
                value={agent.name}
                error={validationErrors.name ? t(validationErrors.name) : undefined}
                required
              />
              <fieldset className="grid gap-space-sm">
                <legend className="mb-space-sm text-body-sm font-semibold">{t("Plantillas de instrucciones")}</legend>
                <div className="grid gap-space-sm sm:grid-cols-3">
                  {AGENT_PERSONALITY_PRESETS.map((preset) => (
                    <button
                      aria-pressed={agent.personality === preset.personality}
                      className={cn(
                        "min-h-12 border p-space-sm text-start text-body-sm font-semibold transition-colors",
                        agent.personality === preset.personality ? "border-accent bg-surface-high text-primary" : "border-border bg-surface text-on-surface-variant hover:border-primary hover:text-primary",
                      )}
                      key={preset.id}
                      onClick={() => {
                        saveAgentPatch({ personality: preset.personality, systemPrompt: preset.systemPrompt });
                      }}
                      type="button"
                    >
                      {t(preset.label)}
                    </button>
                  ))}
                </div>
                {validationErrors.personality ? <p className="text-body-sm text-error" role="alert">{t(validationErrors.personality)}</p> : null}
              </fieldset>

              <TextareaField
                id="agent-system-prompt"
                label={t("Instrucción del sistema")}
                onChange={(event) => persistAgentPatch("systemPrompt", event.target.value)}
                value={agent.systemPrompt}
                error={validationErrors.systemPrompt ? t(validationErrors.systemPrompt) : undefined}
                required
                rows={4}
                className="leading-relaxed"
              />
            </section>

            <section className="grid gap-space-md" aria-labelledby="agent-sources-title">
              <h2 className="scroll-mt-24 font-headline text-headline-md text-primary" id="agent-sources-title" tabIndex={-1}>{t("Qué información usa")}</h2>
              <p className="text-body-sm text-on-surface-variant">{t("Añade referencias de ejemplo y elige qué herramientas tiene disponibles.")}</p>
              {agent.sources.length > 0 ? (
                <ul className="flex flex-wrap gap-space-sm" aria-label={t("Fuentes de conocimiento mock")}>
                  {agent.sources.map((source) => (
                    <li className="inline-flex max-w-full items-center gap-space-sm border border-border bg-surface-high px-space-sm py-space-sm font-mono text-mono-code text-primary" key={source.id}>
                      <span aria-hidden="true" className="text-accent">✦</span>
                      <span className="truncate" title={source.reference}>{source.label}</span>
                      <span className="text-[0.625rem] text-on-surface-variant">[{source.type}]</span>
                      <button aria-label={t(`Eliminar fuente ${source.label}`)} className="min-h-6 min-w-6 text-on-surface-variant hover:text-accent" onClick={() => handleRemoveSource(source.id)} type="button">×</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="border border-dashed border-border p-space-md text-body-sm text-on-surface-variant" role="status">{t("No hay fuentes mock registradas.")}</p>
              )}
              <Button onClick={() => setIsSourceModalOpen(true)} size="sm" variant="secondary">{t("+ AÑADIR FUENTE / DOCUMENTO [ FILE / URL ]")}</Button>
            </section>

            <section className="grid gap-space-md" aria-labelledby="agent-connectors-title">
              <SectionHeading eyebrow={t("03 // HERRAMIENTAS Y CONECTORES")} title={t(`[ ${activeConnectorCount} / ${agent.connectors.length} ACTIVOS ]`)} id="agent-connectors-title" />
              <div className="grid divide-y divide-border border border-border bg-surface-lowest">
                {agent.connectors.map((connector) => (
                  <label className="flex min-h-16 cursor-pointer items-center justify-between gap-space-md p-space-md hover:bg-surface-container" key={connector.id}>
                    <span className="flex min-w-0 items-start gap-space-sm">
                      <input
                        checked={connector.enabled}
                        className="mt-space-xs size-4 shrink-0 accent-accent"
                        onChange={(event) => handleConnectorToggle(connector.id, event.target.checked)}
                        type="checkbox"
                      />
                      <span className="grid gap-space-xs">
                        <span className={cn("font-mono text-mono-code", connector.enabled ? "text-primary" : "text-on-surface-variant")}>{connector.label}</span>
                        <span className="font-mono text-[0.6875rem] text-on-surface-variant">{connector.description}</span>
                      </span>
                    </span>
                    <span className={cn("shrink-0 font-mono text-[0.6875rem] uppercase", connector.enabled ? "text-accent" : "text-on-surface-variant")}>
                      {t(connector.enabled ? "[ACTIVO ✦]" : "[INACTIVO]")}
                    </span>
                  </label>
                ))}
              </div>
              {validationErrors.connectors ? <p className="text-body-sm text-error" role="alert">{t(validationErrors.connectors)}</p> : null}
            </section>

            <details className="border-y border-border py-space-md">
              <summary className="cursor-pointer font-semibold text-primary">{t("Ajustes avanzados")}</summary>
              <div className="grid gap-space-md pt-space-md">
                <InputField
                  id="agent-slug"
                  label={t("Identificador de agente (slug)")}
                  onChange={(event) => persistAgentPatch("slug", event.target.value)}
                  value={agent.slug}
                  error={validationErrors.slug ? t(validationErrors.slug) : undefined}
                  required
                />
                <div className="grid gap-space-md sm:grid-cols-2">
                  <SelectField
                    id="agent-temperature"
                    label={t("Temperatura determinista")}
                    onChange={(event) => persistAgentPatch("temperature", event.target.value as AgentConfig["temperature"])}
                    options={temperatureOptions.map((option) => ({ ...option, label: t(option.label) }))}
                    value={agent.temperature}
                    error={validationErrors.temperature ? t(validationErrors.temperature) : undefined}
                    required
                  />
                  <SelectField
                    id="agent-context-window"
                    label={t("Ventana contextual")}
                    onChange={(event) => persistAgentPatch("contextWindow", event.target.value)}
                    options={contextWindowOptions.map((option) => ({ ...option, label: t(option.label) }))}
                    value={agent.contextWindow}
                    error={validationErrors.contextWindow ? t(validationErrors.contextWindow) : undefined}
                    required
                  />
                </div>
                <div className="grid gap-space-md sm:grid-cols-2">
                  <SelectField
                    id="agent-model"
                    label={t("Modelo")}
                    onChange={(event) => persistAgentPatch("model", event.target.value)}
                    options={modelOptions.map((option) => ({ ...option, label: t(option.label) }))}
                    value={agent.model}
                    error={validationErrors.model ? t(validationErrors.model) : undefined}
                    required
                  />
                  <InputField
                    id="agent-revision"
                    label={t("Revisión")}
                    onChange={(event) => persistAgentPatch("revision", event.target.value)}
                    value={agent.revision}
                    required
                  />
                </div>
              </div>
            </details>
          </div>

          <footer className="mt-auto grid gap-space-md border-t border-border bg-surface-lowest p-margin sm:flex sm:items-center sm:justify-between sm:p-margin-tablet lg:p-space-md">
            <div className="flex items-center gap-space-sm font-mono text-mono-code uppercase text-accent">
              <StatusIndicator label={t(syncLabel(syncStatus))} status={syncStatusIndicator(syncStatus)} />
              <span className="hidden text-on-surface-variant sm:inline">&#123; HASH: #7F0A81 &#125;</span>
            </div>
            <Button onClick={validateConfiguration} size="sm" variant="secondary">{t("[ VALIDAR SCHEMA ]")}</Button>
          </footer>
        </section>

        <section aria-labelledby="agent-runtime-title" className={cn(mobileView === "runtime" ? "flex" : "hidden", "min-w-0 flex-col bg-surface-lowest lg:col-span-7 lg:flex")} id="panel-preview">
          <header className="grid gap-space-md border-b border-border bg-surface p-margin sm:flex sm:items-center sm:justify-between sm:p-margin-tablet lg:p-space-md">
            <div className="flex items-center gap-space-md">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center bg-accent font-headline text-headline-md text-primary-foreground">✦</span>
              <div>
                <h2 className="font-headline text-headline-md uppercase leading-none text-primary" id="agent-runtime-title">{agent.name}</h2>
                <p className="mt-space-xs font-mono text-mono-code uppercase text-on-surface-variant">{t("{ MODELO: ")}{agent.model} {" // "} {agent.contextWindow} &#125;</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-space-md font-mono text-mono-code text-on-surface-variant">
              <StatusIndicator label={t(currentStatus.label)} status={currentStatus.status} />
              <span>{t("{ LATENCIA: ")}{runtime.latency} &#125;</span>
              <span>{t("{ CONSUMO: ")}{runtime.tokenUsage} TKS &#125;</span>
            </div>
          </header>

          <div className="grid content-start gap-space-lg p-margin sm:p-margin-tablet lg:p-space-lg">
            <div className="grid gap-space-md border-b border-border pb-space-lg">
              <div className="flex flex-wrap items-center gap-space-sm font-mono text-mono-code uppercase text-accent">
                <span>{t("PROMPTS RÁPIDOS:")}</span>
                {AGENT_QUICK_PROMPT_FIXTURES.map((quickPrompt) => (
                  <Button key={quickPrompt} onClick={() => { setPrompt(quickPrompt); void handleRunPrompt(quickPrompt); }} size="sm" variant="secondary">{quickPrompt}</Button>
                ))}
              </div>
              <p aria-live="polite" className="font-mono text-mono-code uppercase text-on-surface-variant" data-prompt-status>
                {isPromptRunning ? t("GENERANDO RESPUESTA...") : runtime.messages.length > 0 ? t("RESPUESTA MOCK LISTA.") : t("LISTO PARA RECIBIR UNA INSTRUCCIÓN.")}
              </p>
              <form className="grid gap-space-sm sm:grid-cols-[minmax(0,1fr)_auto]" onSubmit={(event) => { event.preventDefault(); void handleRunPrompt(); }}>
                <InputField
                  id="agent-prompt-input"
                  label={t("Prompt de prueba")}
                  onChange={(event) => { takeControl(); setPrompt(event.target.value); }}
                  placeholder={t("Escribe una instrucción técnica para probar al agente...")}
                  value={prompt}
                />
                <Button className="self-end sm:mb-space-sm" disabled={isPromptRunning} type="submit" variant="accent" aria-label={t("Enviar prompt")}>
                  {isPromptRunning ? "[ … ]" : "[ ↵ ]"}
                </Button>
              </form>
            </div>
            <div aria-live="polite" className="grid content-start gap-space-xl" role="log" aria-label={t("Traza de conversación del agente")}>
              {runtime.messages.length > 0 ? runtime.messages.map((message) => <MessageCard key={message.id} message={message} />) : <p className="border border-dashed border-border p-space-lg text-body-md text-on-surface-variant" role="status">{t("Buffer vacío. Envía un prompt para iniciar una traza mock.")}</p>}
              {runtime.state === "error" ? <p className="border border-error bg-error-container/20 p-space-md text-body-sm text-error" role="alert">{t("La inferencia se detuvo en modo controlado. Revisa la instrucción y vuelve a intentarlo.")}</p> : null}
            </div>


          </div>
        </section>
      </div>

      <section aria-labelledby="agent-state-matrix-title" className="grid gap-space-md border-b border-border bg-surface-container-low px-margin py-space-sm sm:px-margin-tablet lg:grid-cols-[1fr_auto] lg:items-center lg:px-space-lg">
        <div className="font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">
          <span className="me-space-sm text-accent">✦</span>
          <span id="agent-state-matrix-title">{t("MATRIZ DE ESTADOS EN VIVO:")}</span>
        </div>
        <div className="flex flex-wrap gap-space-xs" role="group" aria-label={t("Seleccionar estado operativo del agente")}>
          {STATE_OPTIONS.map((option) => (
            <Button
              aria-pressed={currentState === option.id}
              className={currentState === option.id ? "border-accent bg-surface-high text-primary" : ""}
              key={option.id}
              onClick={() => void handleStateChange(option.id)}
              size="sm"
              variant="secondary"
            >
              [ {t(option.label)} ]
            </Button>
          ))}
        </div>
      </section>

      <DemoPlaybackControls guide="agent" playback={{ ...playback, error: playback.error ? t(playback.error) : null }} />

      <footer className="flex flex-col gap-space-md border-t border-border bg-surface px-margin py-space-lg font-mono text-mono-code uppercase text-on-surface-variant sm:flex-row sm:items-center sm:justify-between sm:px-margin-tablet lg:px-space-lg">
        <span className="text-accent">✦ JUANMA JMMC // BRUTALIST ARCHITECTURAL RUNTIME</span>
        <span>{t("{ MANIFIESTO } · { STUDIO } · { TRANSMIT }")}</span>
        <span>© 2025 JMMC. MOCK ONLY.</span>
      </footer>

      <Modal
        closeLabel={locale === "en" ? "Close modal" : "Cerrar modal"}
        description={t("La fuente se registra como referencia local y nunca se descarga ni se consulta.")}
        footer={<div className="flex justify-end gap-space-sm"><Button onClick={() => setIsSourceModalOpen(false)} type="button" variant="secondary">{t("Cancelar")}</Button><Button form="agent-source-form" type="submit" variant="accent">{t("Registrar fuente")}</Button></div>}
        onClose={() => setIsSourceModalOpen(false)}
        open={isSourceModalOpen}
        title={t("Añadir fuente mock")}
      >
        <form className="grid gap-space-md" id="agent-source-form" onSubmit={handleAddSource}>
          <SelectField id="agent-source-type" label={t("Tipo de fuente")} onChange={(event) => setSourceType(event.target.value as AgentSourceType)} options={sourceTypeOptions.map((option) => ({ ...option, label: t(option.label) }))} value={sourceType} />
          <InputField id="agent-source-reference" label={t("Referencia local")} onChange={(event) => { setSourceReference(event.target.value); setSourceError(""); }} value={sourceReference} error={sourceError} placeholder={sourceType === "FILE" ? "fixtures/documento.md" : "https://mock.local/recurso"} required />
        </form>
      </Modal>
    </div>
  );
}

function SectionHeading({ eyebrow, title, id }: { eyebrow: string; title: string; id: string }) {
  const t = useAgentBuilderText();
  return (
    <div className="flex flex-wrap items-center justify-between gap-space-sm border-b border-border pb-space-sm">
      <h2 className="font-mono text-mono-code uppercase font-bold tracking-[0.08em] text-primary" id={id}>
        &#123; {t(eyebrow)} &#125;
      </h2>
      <span className="font-mono text-[0.6875rem] uppercase text-on-surface-variant">{t(title)}</span>
    </div>
  );
}
