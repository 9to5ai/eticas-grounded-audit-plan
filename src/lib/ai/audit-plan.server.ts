import { callModelJson } from "./gateway.server";
import {
  getCatalogueForPrompt,
  getCategoryPath,
  getConcept,
  isValidTaxonomyId,
  taxonomyConfig,
} from "@/lib/eticas/taxonomy";
import type {
  AuditPlan,
  AuditRisk,
  RelevanceRank,
  SystemProfile,
  TaxonomyGap,
} from "@/types/audit";

export const MODEL = "google/gemini-3.6-flash";

const BASE_SYSTEM = `You are assisting a professional AI auditor with AUDIT PLANNING.

Rules that override everything else:
- The Eticas AI Risk Taxonomy concepts supplied to you are authoritative source material. NEVER invent taxonomy entries, ids, definitions or framework mappings.
- Select only risks that are supported by characteristics explicitly present in the auditor's system description. Prefer fewer, high-relevance risks over exhaustive speculative coverage.
- Audit criteria and evidence requests are generated guidance, not Eticas-authored content. They must be testable, outcome-oriented and technology-neutral unless the description names specific technology.
- Evidence requests must identify concrete artifacts, configurations, records, logs, procedures or test results an auditor could reasonably request. Never write generic requests such as "provide relevant policies".
- Do NOT determine compliance, control effectiveness, evidence sufficiency, materiality or any assurance opinion.
- Never invent architecture details. Where the description is insufficient, say more information is required.`;

const stringArray = { type: "array", items: { type: "string" } };

const stageASchema = {
  type: "object",
  additionalProperties: false,
  required: ["system_profile", "selected_risks"],
  properties: {
    system_profile: {
      type: "object",
      additionalProperties: false,
      required: [
        "system_purpose",
        "users",
        "affected_parties",
        "ai_capabilities",
        "data_types",
        "data_sources",
        "outputs",
        "automated_decisions",
        "automated_actions",
        "external_tools",
        "human_oversight",
        "deployment_context",
        "uncertainties",
      ],
      properties: {
        system_purpose: { type: ["string", "null"] },
        users: stringArray,
        affected_parties: stringArray,
        ai_capabilities: stringArray,
        data_types: stringArray,
        data_sources: stringArray,
        outputs: stringArray,
        automated_decisions: stringArray,
        automated_actions: stringArray,
        external_tools: stringArray,
        human_oversight: stringArray,
        deployment_context: { type: ["string", "null"] },
        uncertainties: stringArray,
      },
    },
    selected_risks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["taxonomy_id", "relevance", "confidence", "rank"],
        properties: {
          taxonomy_id: { type: "string" },
          relevance: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
          rank: { type: "string", enum: ["critical", "high", "moderate"] },
        },
      },
    },
  },
};

const stageBSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "risks", "taxonomy_gaps"],
  properties: {
    summary: { type: "string" },
    risks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["taxonomy_id", "criteria"],
        properties: {
          taxonomy_id: { type: "string" },
          criteria: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["text", "evidence_requests"],
              properties: {
                text: { type: "string" },
                evidence_requests: stringArray,
              },
            },
          },
        },
      },
    },
    taxonomy_gaps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "gap_name",
          "description",
          "reason_relevant",
          "closest_eticas_risks",
          "why_existing_risks_are_insufficient",
          "suggested_audit_criterion",
          "suggested_evidence",
        ],
        properties: {
          gap_name: { type: "string" },
          description: { type: "string" },
          reason_relevant: { type: "string" },
          closest_eticas_risks: stringArray,
          why_existing_risks_are_insufficient: { type: "string" },
          suggested_audit_criterion: { type: "string" },
          suggested_evidence: stringArray,
        },
      },
    },
  },
};

type StageA = {
  system_profile: SystemProfile;
  selected_risks: Array<{
    taxonomy_id: string;
    relevance: string;
    confidence: "high" | "medium" | "low";
    rank: RelevanceRank;
  }>;
};

type StageB = {
  summary: string;
  risks: Array<{
    taxonomy_id: string;
    criteria: Array<{ text: string; evidence_requests: string[] }>;
  }>;
  taxonomy_gaps: Array<{
    gap_name: string;
    description: string;
    reason_relevant: string;
    closest_eticas_risks: string[];
    why_existing_risks_are_insufficient: string;
    suggested_audit_criterion: string;
    suggested_evidence: string[];
  }>;
};

const rankOrder: Record<RelevanceRank, number> = { critical: 0, high: 1, moderate: 2 };

let counter = 0;
function newId(prefix: string) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export async function generateAuditPlan(
  systemDescription: string,
  apiKey: string,
): Promise<AuditPlan> {
  // ---------- Stage A: understand & match ----------
  const catalogue = getCatalogueForPrompt();

  const stageA = await callModelJson<StageA>({
    apiKey,
    model: MODEL,
    schemaName: "system_analysis",
    schema: stageASchema,
    system: `${BASE_SYSTEM}

STAGE A — Understand the described system and match it to Eticas taxonomy concepts.
- Build a factual system profile. Use null or [] where the description does not say; never guess.
- Select between 5 and 15 taxonomy concepts, ranked. Omit speculative low-value matches.
- "taxonomy_id" MUST be copied exactly from the supplied catalogue. Unknown ids are rejected by the server.
- Each "relevance" explanation MUST reference a concrete characteristic from the auditor's description (not a generic statement about the technology class).`,
    user: `ETICAS TAXONOMY CATALOGUE (authoritative, ${catalogue.length} concepts):
${JSON.stringify(catalogue)}

AUDITOR'S SYSTEM DESCRIPTION:
"""
${systemDescription}
"""`,
  });

  const droppedTaxonomyIds: string[] = [];
  const seen = new Set<string>();
  const selected = stageA.selected_risks.filter((r) => {
    if (!isValidTaxonomyId(r.taxonomy_id) || seen.has(r.taxonomy_id)) {
      if (!isValidTaxonomyId(r.taxonomy_id)) droppedTaxonomyIds.push(r.taxonomy_id);
      return false;
    }
    seen.add(r.taxonomy_id);
    return true;
  });

  if (selected.length === 0) {
    throw new Error(
      "No valid Eticas taxonomy concepts could be matched to this description. Try describing the system in more detail.",
    );
  }

  // Rehydrate authoritative concept data from the taxonomy source.
  const selectedConcepts = selected.map((r) => {
    const c = getConcept(r.taxonomy_id)!;
    return {
      id: c.id,
      label: c.label,
      definition: c.definition ?? "",
      category: getCategoryPath(c.id),
      relevance: r.relevance,
    };
  });

  // ---------- Stage B: build the audit plan ----------
  const stageB = await callModelJson<StageB>({
    apiKey,
    model: MODEL,
    schemaName: "audit_plan",
    schema: stageBSchema,
    system: `${BASE_SYSTEM}

STAGE B — Build the audit plan from the validated Eticas concepts.
- Write a short overview summary (3-5 sentences) of the system and what the plan focuses on.
- For every supplied taxonomy_id, produce 1-2 audit criteria. Each criterion describes a control OUTCOME an auditor could evaluate, tied to that risk and to this specific system.
- For each criterion produce 4-10 concrete evidence requests naming specific artifacts, configurations, records, logs, procedures or test results. Avoid duplication across criteria.
- Taxonomy gaps: apply a DELIBERATELY HIGH threshold. Only report a materially different risk concept that the supplied concepts do not adequately represent. Wording granularity is not a gap. Usually return an empty array.
- "closest_eticas_risks" must contain ids from the supplied list only.`,
    user: `SYSTEM PROFILE:
${JSON.stringify(stageA.system_profile)}

VALIDATED ETICAS CONCEPTS (authoritative):
${JSON.stringify(selectedConcepts)}

AUDITOR'S SYSTEM DESCRIPTION:
"""
${systemDescription}
"""`,
  });

  const criteriaById = new Map(stageB.risks.map((r) => [r.taxonomy_id, r.criteria]));

  const risks: AuditRisk[] = selected
    .map((r) => {
      const c = getConcept(r.taxonomy_id)!;
      const criteria = (criteriaById.get(r.taxonomy_id) ?? []).map((cr) => ({
        id: newId("crit"),
        text: cr.text,
        source: "AI_DERIVED_FROM_ETICAS" as const,
        evidenceRequests: cr.evidence_requests.map((e) => ({
          id: newId("ev"),
          text: e,
          source: "AI_DERIVED_FROM_ETICAS" as const,
        })),
      }));
      return {
        taxonomyId: c.id,
        riskName: c.label,
        taxonomyDefinition: c.definition ?? "",
        taxonomyCategory: getCategoryPath(c.id),
        ...(c.lifecycleStages ? { lifecycleStages: c.lifecycleStages } : {}),
        relevance: r.relevance,
        relevanceConfidence: r.confidence,
        rank: r.rank,
        criteria,
        frameworkMappings: c.mappings ?? [],
        status: "accepted" as const,
        source: "ETICAS" as const,
      };
    })
    .sort((a, b) => rankOrder[a.rank] - rankOrder[b.rank]);

  const taxonomyGaps: TaxonomyGap[] = (stageB.taxonomy_gaps ?? []).map((g) => {
    const closest = g.closest_eticas_risks.filter(isValidTaxonomyId);
    return {
      id: newId("gap"),
      name: g.gap_name,
      description: g.description,
      relevance: g.reason_relevant,
      closestEticasRiskIds: closest,
      closestEticasRiskLabels: closest.map((id) => getConcept(id)?.label ?? id),
      insufficiencyExplanation: g.why_existing_risks_are_insufficient,
      suggestedCriterion: g.suggested_audit_criterion,
      suggestedEvidence: g.suggested_evidence,
      status: "pending" as const,
      source: "AI_GENERATED_GAP" as const,
    };
  });

  return {
    systemDescription,
    systemProfile: stageA.system_profile,
    summary: stageB.summary,
    risks,
    taxonomyGaps,
    metadata: {
      ...(taxonomyConfig.version ? { taxonomyVersion: taxonomyConfig.version } : {}),
      ...(taxonomyConfig.title ? { taxonomyTitle: taxonomyConfig.title } : {}),
      generatedAt: new Date().toISOString(),
      model: MODEL,
      ...(droppedTaxonomyIds.length ? { droppedTaxonomyIds } : {}),
    },
  };
}
