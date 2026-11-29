import type { QualificationRepositorySnapshotAdapter, QualificationRuntimeService } from "./qualification-contracts";
import { QUALIFICATION_TEST_LEAD_FIXTURE } from "./qualification-fixtures";
import { qualificationRepository } from "./qualification-repository";
import { canApproveQualificationLead, isNonBlankText, isQualificationOwner } from "./qualification-validation";
import type { QualificationAuditEvent, QualificationLead } from "./qualification-types";

const MOCK_EVENT_TIME = "09:00:12";
const SAMPLE_PREFIX = "lead-simulation-";
const sampleContacts = [
  { name: "Lucía Ramos", company: "Northline", email: "lucia@northline.example", score: 92, role: "Directora de operaciones", origin: "web-form", budget: "45.000 €", organizationDetail: "Distribución B2B, 120 empleados", message: "Recibimos 600 pedidos diarios y queremos conectarlos con el ERP este trimestre.", evaluation: ["Volumen suficiente para automatizar", "Presupuesto y trimestre confirmados"], recommendation: "Agendar diagnóstico con operaciones" },
  { name: "Noah Chen", company: "Harbor Labs", email: "noah@harbor.example", score: 85, role: "Responsable técnico", origin: "webhook-api", budget: "25.000 €", organizationDetail: "Equipo SaaS de 28 personas", message: "Necesitamos centralizar las solicitudes de soporte y reducir el tiempo de respuesta.", evaluation: ["Necesidad y presupuesto definidos", "Validar acceso al sistema de tickets"], recommendation: "Pedir un ejemplo de ticket y confirmar alcance" },
  { name: "Amelia Costa", company: "Atlas Studio", email: "amelia@atlas.example", score: 55, role: "Fundadora", origin: "github", budget: "Por confirmar", organizationDetail: "Estudio de diseño de 5 personas", message: "Buscamos ideas para clasificar formularios. Aún no tenemos presupuesto ni fecha.", evaluation: ["Objetivo inicial identificado", "Presupuesto y calendario pendientes"], recommendation: "Enviar información para preparar el proyecto" },
] as const satisfies readonly (Pick<QualificationLead, "name" | "company" | "email" | "score" | "role" | "origin" | "budget" | "organizationDetail" | "message" | "recommendation"> & { evaluation: readonly string[] })[];

export function isCompletedSampleLead(lead: QualificationLead): boolean {
  return lead.sampleStage === "completed";
}

function createInjectionEvent(): QualificationAuditEvent {
  return {
    id: "qualification-injection-victor-kline",
    leadId: QUALIFICATION_TEST_LEAD_FIXTURE.id,
    type: "injection",
    label: "TEST_LEAD_INJECTED",
    status: "success",
    latency: "1ms",
    at: MOCK_EVENT_TIME,
  };
}

function getLeadOrThrow(leads: readonly QualificationLead[], leadId: string): QualificationLead {
  const lead = leads.find((item) => item.id === leadId);
  if (!lead) throw new Error(`Lead not found: ${leadId}`);
  return lead;
}

function createLeadEvent(
  leadId: string,
  type: QualificationAuditEvent["type"],
  label: string,
  id: string,
): QualificationAuditEvent {
  return { id, leadId, type, label, status: "success", latency: "1ms", at: MOCK_EVENT_TIME };
}

export function createQualificationRuntimeService(
  repository: QualificationRepositorySnapshotAdapter = qualificationRepository,
): QualificationRuntimeService {
  return {
    async advanceSampleLead(step) {
      const workspace = await repository.getWorkspace();
      if (workspace.simulationState === "empty" || workspace.simulationState === "skeleton") return { workspace };

      const sampleLeads = workspace.leads.filter((lead) => lead.sampleStage !== undefined);
      const targetStage = step === "qualify" ? "received" : "qualified";
      const activeLead = sampleLeads.findLast((lead) => lead.sampleStage === targetStage);
      let lead: QualificationLead;
      let eventType: QualificationAuditEvent["type"];

      if (step === "arrival") {
        if (sampleLeads.filter((lead) => !isCompletedSampleLead(lead)).length >= 4) return { workspace };
        const nextNumber = 1 + Math.max(0, ...sampleLeads.map((sample) => Number(sample.id.slice(SAMPLE_PREFIX.length))));
        const contact = sampleContacts[(nextNumber - 1) % sampleContacts.length];
        lead = {
          ...QUALIFICATION_TEST_LEAD_FIXTURE,
          ...contact,
          id: `${SAMPLE_PREFIX}${nextNumber}`,
          sampleStage: "received",
          phone: "—",
          phoneVerified: false,
          score: 0,
          tier: "discard",
          evaluation: [],
          recommendation: "Pendiente de evaluación",
          confidence: "—",
          responseDraft: `Hola ${contact.name}, hemos recibido tu consulta y podemos revisarla en una sesión técnica.`,
          sequenceState: "paused",
          lastEvent: "LEAD_RECEIVED",
        };
        eventType = "injection";
      } else {
        if (!activeLead) return { workspace };
        if (step === "qualify") {
          const number = Number(activeLead.id.slice(SAMPLE_PREFIX.length));
          const contact = sampleContacts[(number - 1) % sampleContacts.length];
          lead = {
            ...activeLead,
            sampleStage: "qualified",
            score: contact.score,
            tier: contact.score >= 85 ? "A" : "B",
            evaluation: [...contact.evaluation],
            recommendation: contact.recommendation,
            lastEvent: "LEAD_QUALIFIED",
          };
          eventType = "qualification";
        } else {
          lead = { ...activeLead, sampleStage: "completed", sequenceState: "completed", lastEvent: "LEAD_COMPLETED" };
          eventType = "dispatch";
        }
      }

      // Keep the newest completed examples and any record the visitor is reading.
      const priorSamples = sampleLeads.filter((sample) => sample.id !== lead.id && isCompletedSampleLead(sample));
      const keep = new Set(priorSamples.slice(0, 5).map((sample) => sample.id));
      const leads = [lead, ...workspace.leads.filter((entry) => entry.id !== lead.id && (
        !isCompletedSampleLead(entry) || keep.has(entry.id) || workspace.selectedLeadId === entry.id
      ))];
      const event = createLeadEvent(lead.id, eventType, lead.lastEvent, `${lead.id}-${step}`);
      const events = [...workspace.events.filter((entry) => entry.id !== event.id), event].slice(-40);
      return { workspace: await repository.updateWorkspace({ leads, events }), lead };
    },

    async selectLead({ leadId }) {
      const workspace = await repository.getWorkspace();
      if (!workspace.leads.some((lead) => lead.id === leadId)) throw new Error(`Lead not found: ${leadId}`);
      return repository.updateWorkspace({ selectedLeadId: leadId });
    },

    async setSimulationState({ state }) {
      return repository.updateWorkspace({ simulationState: state });
    },

    async approveAction({ leadId }) {
      const workspace = await repository.getWorkspace();
      const lead = getLeadOrThrow(workspace.leads, leadId);
      const validation = canApproveQualificationLead(lead);
      if (!validation.valid) throw new Error(validation.errors.join(" "));

      const event = createLeadEvent(leadId, "dispatch", "DISPATCH_APPROVED", `dispatch-approved-${leadId}`);
      const existingEvent = workspace.events.find((item) => item.id === event.id);
      if (existingEvent) return { lead, event: existingEvent };

      const updatedLead = await repository.updateLead(leadId, { lastEvent: "DISPATCH_APPROVED [✓]" });
      const persistedEvent = await repository.appendEvent(event);
      return { lead: updatedLead, event: persistedEvent };
    },

    async reassignLead({ leadId, owner }) {
      if (!isQualificationOwner(owner)) throw new Error("El responsable no pertenece al catálogo local.");
      const workspace = await repository.getWorkspace();
      getLeadOrThrow(workspace.leads, leadId);
      const lead = await repository.updateLead(leadId, { owner });
      await repository.appendEvent(createLeadEvent(leadId, "assignment", "OWNER_ASSIGNED", `assignment-${leadId}-${owner}`));
      return lead;
    },

    async updateResponse({ leadId, responseDraft }) {
      if (!isNonBlankText(responseDraft)) throw new Error("La respuesta mock no puede estar vacía.");
      const workspace = await repository.getWorkspace();
      getLeadOrThrow(workspace.leads, leadId);
      const lead = await repository.updateLead(leadId, { responseDraft: responseDraft.trim() });
      await repository.appendEvent(createLeadEvent(leadId, "response", "RESPONSE_UPDATED", `response-${leadId}`));
      return lead;
    },

    async toggleSequence({ leadId }) {
      const workspace = await repository.getWorkspace();
      const lead = getLeadOrThrow(workspace.leads, leadId);
      const sequenceState = lead.sequenceState === "running" ? "paused" : "running";
      const updatedLead = await repository.updateLead(leadId, { sequenceState });
      await repository.appendEvent(createLeadEvent(leadId, "sequence", `SEQUENCE_${sequenceState.toUpperCase()}`, `sequence-${leadId}-${sequenceState}`));
      return updatedLead;
    },

    async injectTestLead() {
      const existingWorkspace = await repository.getWorkspace();
      const existingLead = existingWorkspace.leads.find((lead) => lead.id === QUALIFICATION_TEST_LEAD_FIXTURE.id);
      const lead = existingLead ?? await repository.addLead({ ...QUALIFICATION_TEST_LEAD_FIXTURE, evaluation: [...QUALIFICATION_TEST_LEAD_FIXTURE.evaluation] });

      await repository.updateWorkspace({ selectedLeadId: lead.id, simulationState: "qualifying" });
      await repository.appendEvent(createInjectionEvent());

      return { workspace: await repository.getWorkspace(), lead };
    },
  };
}

export const qualificationRuntimeService = createQualificationRuntimeService();
