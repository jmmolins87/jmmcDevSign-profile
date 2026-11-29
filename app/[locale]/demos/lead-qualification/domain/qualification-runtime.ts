import type { QualificationRepositorySnapshotAdapter, QualificationRuntimeService } from "./qualification-contracts";
import { QUALIFICATION_TEST_LEAD_FIXTURE } from "./qualification-fixtures";
import { qualificationRepository } from "./qualification-repository";
import { canApproveQualificationLead, isNonBlankText, isQualificationOwner } from "./qualification-validation";
import type { QualificationAuditEvent, QualificationLead } from "./qualification-types";

const MOCK_EVENT_TIME = "09:00:12";
const SAMPLE_PREFIX = "lead-simulation-";
const sampleContacts = [
  { name: "Lucía Ramos", company: "Northline", email: "lucia@northline.example", score: 92 },
  { name: "Noah Chen", company: "Harbor Labs", email: "noah@harbor.example", score: 85 },
  { name: "Amelia Costa", company: "Atlas Studio", email: "amelia@atlas.example", score: 77 },
] as const;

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
      const activeLead = sampleLeads.find((lead) => !isCompletedSampleLead(lead));
      let lead: QualificationLead;
      let eventType: QualificationAuditEvent["type"];

      if (step === "arrival") {
        if (activeLead) return { workspace, lead: activeLead };
        const nextNumber = 1 + Math.max(0, ...sampleLeads.map((sample) => Number(sample.id.slice(SAMPLE_PREFIX.length))));
        const contact = sampleContacts[(nextNumber - 1) % sampleContacts.length];
        lead = {
          ...QUALIFICATION_TEST_LEAD_FIXTURE,
          ...contact,
          id: `${SAMPLE_PREFIX}${nextNumber}`,
          sampleStage: "received",
          phone: "+1 202 555 0148",
          score: 0,
          tier: "discard",
          evaluation: [],
          recommendation: "Pendiente de evaluación",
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
            evaluation: [...QUALIFICATION_TEST_LEAD_FIXTURE.evaluation],
            recommendation: QUALIFICATION_TEST_LEAD_FIXTURE.recommendation,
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
