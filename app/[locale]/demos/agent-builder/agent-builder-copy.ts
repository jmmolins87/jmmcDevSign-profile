"use client";

import { useLocale, type Locale } from "@/app/lib/locale-context";
import { useCallback } from "react";
import { translateDemoText } from "@/app/lib/demo-text";

const english = {
  "Qué hace": "What it does",
  "Qué información usa": "What it uses",
  "Probarlo": "Try it",
  "Pasos para crear un agente": "Steps to create an agent",
  "Elige una plantilla, ajusta sus instrucciones y hazle una pregunta. La respuesta se simula en esta demo.": "Pick a template, edit its instructions and ask it a question. This demo simulates the response.",
  "Plantillas de instrucciones": "Instruction templates",
  "Ajustes avanzados": "Advanced settings",
  "Añade referencias de ejemplo y elige qué herramientas tiene disponibles.": "Add sample references and choose which tools are available.",
  "Determinista / técnico": "Technical",
  "Ejecutivo / conciso": "Concise",
  "Exploratorio creativo": "Exploratory",
  "Agente": "Agent",
  "Tú": "You",
  "La configuración del agente no es válida para desplegar.": "Agent configuration is not valid for deployment.",
  "✦ [ { CONFIGURAR } ]": "✦ [ { CONFIGURE } ]", "[ PROBAR (CHAT) ]": "[ TRY (CHAT) ]", "[ REQUERIDO ]": "[ REQUIRED ]", "[ MODALIDAD ]": "[ MODE ]", "[ SELECCIONADO ]": "[ SELECTED ]", "[ACTIVO ✦]": "[ACTIVE ✦]", "[INACTIVO]": "[INACTIVE]", "{ MANIFIESTO } · { STUDIO } · { TRANSMIT }": "{ MANIFESTO } · { STUDIO } · { TRANSMIT }",
  "CONFIGURAR": "CONFIGURE", "PROBAR (CHAT)": "TRY (CHAT)", "Modelo": "Model", "REQUERIDO": "REQUIRED", "MODALIDAD": "MODE", "SELECCIONADO": "SELECTED", "ACTIVOS": "ACTIVE", "INACTIVO": "INACTIVE", "ACTIVO": "ACTIVE",
  "01. EN ESPERA": "01. IDLE", "02. GENERANDO RESPUESTA": "02. GENERATING RESPONSE", "03. ERROR DE INFERENCIA": "03. INFERENCE ERROR", "04. RECIÉN DESPLEGADO": "04. JUST DEPLOYED", "EN ESPERA": "IDLE", "GENERANDO RESPUESTA": "GENERATING RESPONSE", "ERROR DE INFERENCIA": "INFERENCE ERROR", "RECIÉN DESPLEGADO": "JUST DEPLOYED", "FILE / documento local": "FILE / local document", "URL / referencia mock": "URL / mock reference", "128K TOKENS / extendida": "128K TOKENS / extended", "64K TOKENS / estándar": "64K TOKENS / standard", "32K TOKENS / compacta": "32K TOKENS / compact", "GPT-5 mini / rápido": "GPT-5 mini / fast", "GPT-5 / razonamiento": "GPT-5 / reasoning", "0.0 / determinista": "0.0 / deterministic", "0.2 / equilibrada": "0.2 / balanced", "0.7 / exploratoria": "0.7 / exploratory", "Fuente sin referencia": "Source without reference", "CONFIGURACIÓN SINCRONIZANDO": "SYNCING CONFIGURATION", "CONFIGURACIÓN EN MEMORIA": "CONFIGURATION IN MEMORY", "CONFIGURACIÓN SINCRONIZADA": "CONFIGURATION SYNCED", "[ INGENIERO / OPERADOR ]": "[ ENGINEER / OPERATOR ]", "{ RAZONAMIENTO // 3 PASOS COMPUTADOS }": "{ REASONING // 3 COMPUTED STEPS }", "[ EXPANDIR / COLAPSAR ]": "[ EXPAND / COLLAPSE ]", "REDUCCIÓN LATENCIA P99:": "P99 LATENCY REDUCTION:", "CONSUMO:": "USAGE:",
  "Núcleo determinista activo. Workspace mock preparado.": "Deterministic core active. Mock workspace ready.", "No se pudo hidratar el snapshot; se mantiene el fixture seguro en memoria.": "The snapshot could not be restored; the safe fixture remains in memory.", "Cambios locales sincronizados en el workspace mock.": "Local changes synced in the mock workspace.", "El cambio queda activo en memoria, pero no pudo persistirse localmente.": "The change remains active in memory but could not be saved locally.", "Añade una referencia mock antes de registrar la fuente.": "Add a mock reference before registering the source.", "Fuente mock eliminada; no se ha leído ningún recurso externo.": "Mock source removed; no external resource was read.", "Schema inválido: revisa los campos marcados antes de desplegar.": "Invalid schema: review the marked fields before deploying.", "Schema válido: el agente está preparado para el despliegue mock.": "Valid schema: the agent is ready for mock deployment.", "El despliegue mock está bloqueado por la configuración actual.": "Mock deployment is blocked by the current configuration.", "No se pudo completar el despliegue mock.": "Mock deployment could not be completed.", "Escribe una instrucción o selecciona un prompt rápido.": "Write an instruction or select a quick prompt.", "La inferencia mock devolvió un error controlado.": "Mock inference returned a controlled error.", "Traza completada con respuesta determinista.": "Trace completed with a deterministic response.", "No se pudo completar la respuesta mock. Inténtalo de nuevo.": "The mock response could not be completed. Try again.", "Conversación reiniciada. La configuración del agente permanece intacta.": "Conversation reset. Agent configuration preserved.", "← VOLVER AL PORTFOLIO": "← BACK TO PORTFOLIO", "[ REINICIAR CONVERSACIÓN ]": "[ RESET CONVERSATION ]", "DESPLEGAR AGENTE [ ✦ ]": "DEPLOY AGENT [ ✦ ]", "{ ESTADO: NÚCLEO DETERMINISTA ACTIVO }": "{ STATUS: DETERMINISTIC CORE ACTIVE }", "MATRIZ DE ESTADOS EN VIVO:": "LIVE STATE MATRIX:", "Seleccionar estado operativo del agente": "Select agent runtime state", "Paneles del Agent Builder": "Agent Builder panels", "Configuración del agente": "Agent configuration", "01 // PARÁMETROS BÁSICOS": "01 // BASIC PARAMETERS", "Identificador de agente (slug)": "Agent identifier (slug)", "Temperatura determinista": "Deterministic temperature", "Ventana contextual": "Context window", "Nombre visible del agente": "Agent display name", "Revisión": "Revision", "02 // TONO Y PERSONALIDAD": "02 // TONE AND PERSONALITY", "03 // HERRAMIENTAS Y CONECTORES": "03 // TOOLS AND CONNECTORS", "04 // FUENTES DE CONOCIMIENTO": "04 // KNOWLEDGE SOURCES", "Fuentes de conocimiento mock": "Mock knowledge sources", "No hay fuentes mock registradas.": "No mock sources registered.", "+ AÑADIR FUENTE / DOCUMENTO [ FILE / URL ]": "+ ADD SOURCE / DOCUMENT [ FILE / URL ]", "Instrucción del sistema": "System instruction", "[ VALIDAR SCHEMA ]": "[ VALIDATE SCHEMA ]", "{ MODELO:": "{ MODEL:", "{ LATENCIA:": "{ LATENCY:", "{ CONSUMO:": "{ USAGE:", "Traza de conversación del agente": "Agent conversation trace", "Buffer vacío. Envía un prompt para iniciar una traza mock.": "Empty buffer. Send a prompt to start a mock trace.", "La inferencia se detuvo en modo controlado. Revisa la instrucción y vuelve a intentarlo.": "Inference stopped in a controlled state. Review the instruction and try again.", "PROMPTS RÁPIDOS:": "QUICK PROMPTS:", "GENERANDO RESPUESTA...": "GENERATING RESPONSE...", "RESPUESTA MOCK LISTA.": "MOCK RESPONSE READY.", "LISTO PARA RECIBIR UNA INSTRUCCIÓN.": "READY FOR AN INSTRUCTION.", "Prompt de prueba": "Test prompt", "Escribe una instrucción técnica para probar al agente...": "Write a technical instruction to test the agent...", "Enviar prompt": "Send prompt", "ENTER: TRANSMITIR TELEMETRÍA // ESC: LIMPIAR BUFFER": "ENTER: TRANSMIT TELEMETRY // ESC: CLEAR BUFFER", "{ MANIFIESTO }": "{ MANIFESTO }", "La fuente se registra como referencia local y nunca se descarga ni se consulta.": "The source is registered as a local reference and is never fetched or queried.", "Cancelar": "Cancel", "Registrar fuente": "Register source", "Añadir fuente mock": "Add mock source", "Tipo de fuente": "Source type", "Referencia local": "Local reference", "Este campo es obligatorio para desplegar el agente.": "This field is required to deploy the agent.", "Activa al menos un conector antes de desplegar el agente.": "Enable at least one connector before deploying the agent.",
  "Estado operativo cambiado a ": "Runtime state changed to ", "Agente desplegado en modo mock con versión ": "Agent deployed in mock mode with version ", "Fuente ": "Source ", " añadida al workspace mock.": " added to the mock workspace.", "Eliminar fuente ": "Remove source ", "Configurar": "Configure", "Conversación": "Conversation",
  "Respuesta mock: se procesó «": "Mock response: processed «", "» con ": "» with ", " conectores activos.": " active connectors.",
} satisfies Record<string, string>;

/** Fixture/business values remain intact; this dictionary covers operational copy. */
export function translateAgentBuilderText(value: string, locale: Locale): string {
  if (locale === "es") return value;
  const direct = english[value as keyof typeof english];
  if (direct) return direct;
  const exact = english[value.trim() as keyof typeof english];
  if (exact) return value.replace(value.trim(), exact);
  const templates: [RegExp, (match: RegExpMatchArray) => string][] = [
    [/^Agente desplegado en modo mock con versión (.+)\.$/, (match) => `Agent deployed in mock mode with version ${match[1]}.`],
    [/^Fuente (.+) añadida al workspace mock\.$/, (match) => `Source ${match[1]} added to the mock workspace.`],
    [/^Estado operativo cambiado a (.+)\.$/, (match) => `Runtime state changed to ${translateAgentBuilderText(match[1].toUpperCase(), locale).toLowerCase()}.`],
    [/^Eliminar fuente (.+)$/, (match) => `Remove source ${match[1]}`],
    [/^\[ (\d+) \/ (\d+) ACTIVOS \]$/, (match) => `[ ${match[1]} / ${match[2]} ACTIVE ]`],
    [/^Respuesta mock: se procesó «([\s\S]*)» con (\d+) conectores activos\.$/, (match) => `Mock response: processed «${match[1]}» with ${match[2]} active connectors.`],
  ];
  for (const [pattern, render] of templates) {
    const match = value.match(pattern);
    if (match) return render(match);
  }
  return translateDemoText(english, value);
}

export function useAgentBuilderText() {
  const locale = useLocale();
  return useCallback((value: string) => translateAgentBuilderText(value, locale), [locale]);
}
