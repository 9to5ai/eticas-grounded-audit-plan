import { z } from "zod";

// ---------- request bodies ----------

export const requestBodySchema = z.object({
  systemDescription: z
    .string({ invalid_type_error: "systemDescription must be a string" })
    .trim()
    .min(1, "systemDescription must not be empty")
    .max(20000, "systemDescription must be at most 20000 characters"),
  jurisdiction: z.string().optional(),
});

export type RequestBody = z.infer<typeof requestBodySchema>;

// ---------- Gemini stage outputs ----------

export const systemProfileSchema = z.object({
  system_purpose: z.string().nullable(),
  users: z.array(z.string()),
  affected_parties: z.array(z.string()),
  ai_capabilities: z.array(z.string()),
  data_types: z.array(z.string()),
  data_sources: z.array(z.string()),
  outputs: z.array(z.string()),
  automated_decisions: z.array(z.string()),
  automated_actions: z.array(z.string()),
  external_tools: z.array(z.string()),
  human_oversight: z.array(z.string()),
  deployment_context: z.string().nullable(),
  uncertainties: z.array(z.string()),
});

export const stageARiskSchema = z.object({
  taxonomy_id: z.string(),
  relevance: z.string(),
  confidence: z.enum(["high", "medium", "low"]),
  rank: z.enum(["critical", "high", "moderate"]),
});

export const stageAResultSchema = z.object({
  system_profile: systemProfileSchema,
  selected_risks: z.array(stageARiskSchema),
});

export const stageBCriterionSchema = z.object({
  text: z.string(),
  evidence_requests: z.array(z.string()),
});

export const stageBRiskSchema = z.object({
  taxonomy_id: z.string(),
  criteria: z.array(stageBCriterionSchema),
});

export const stageBGapSchema = z.object({
  gap_name: z.string(),
  description: z.string(),
  reason_relevant: z.string(),
  closest_eticas_risks: z.array(z.string()),
  why_existing_risks_are_insufficient: z.string(),
  suggested_audit_criterion: z.string(),
  suggested_evidence: z.array(z.string()),
});

export const stageBResultSchema = z.object({
  summary: z.string(),
  risks: z.array(stageBRiskSchema),
  taxonomy_gaps: z.array(stageBGapSchema),
});

export type StageAResult = z.infer<typeof stageAResultSchema>;
export type StageBResult = z.infer<typeof stageBResultSchema>;

// ---------- persisted audit plan ----------

const contentSource = z.enum(["ETICAS", "AI_DERIVED_FROM_ETICAS", "AI_GENERATED_GAP", "USER"]);

export const evidenceRequestSchema = z.object({
  id: z.string(),
  text: z.string(),
  source: contentSource,
});

export const auditCriterionSchema = z.object({
  id: z.string(),
  text: z.string(),
  source: contentSource,
  evidenceRequests: z.array(evidenceRequestSchema),
  testType: z.enum(["design", "operating", "both"]).optional(),
  pipelineStages: z
    .array(
      z.enum([
        "intake",
        "preprocessing",
        "inference",
        "postprocessing",
        "human-review",
        "decision",
      ]),
    )
    .optional(),
});

export const frameworkMappingSchema = z.object({
  framework: z.string(),
  frameworkName: z.string().optional(),
  frameworkUrl: z.string().optional(),
  targetId: z.string().optional(),
  targetLabel: z.string().optional(),
  targetUrl: z.string().optional(),
  relation: z.string().optional(),
  citation: z.string().optional(),
});

export const auditRiskSchema = z.object({
  taxonomyId: z.string(),
  riskName: z.string(),
  taxonomyDefinition: z.string(),
  taxonomyCategory: z.string().optional(),
  lifecycleStages: z.array(z.string()).optional(),
  relevance: z.string(),
  relevanceConfidence: z.enum(["high", "medium", "low"]),
  rank: z.enum(["critical", "high", "moderate"]),
  criteria: z.array(auditCriterionSchema),
  frameworkMappings: z.array(frameworkMappingSchema),
  status: z.enum(["accepted", "edited", "removed"]),
  source: contentSource,
  scope: z.string().optional(),
  materiality: z.enum(["high", "medium", "low"]).optional(),
  samplingNotes: z.string().optional(),
  testOfDesign: z.boolean().optional(),
  testOfOperatingEffectiveness: z.boolean().optional(),
  annexIvCoverage: z.array(z.string()).optional(),
});

export const taxonomyGapSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  relevance: z.string(),
  closestEticasRiskIds: z.array(z.string()),
  closestEticasRiskLabels: z.array(z.string()),
  insufficiencyExplanation: z.string(),
  suggestedCriterion: z.string(),
  suggestedEvidence: z.array(z.string()),
  status: z.enum(["pending", "accepted", "dismissed"]),
  source: contentSource,
});

export const auditPlanMetadataSchema = z.object({
  taxonomyVersion: z.string().optional(),
  taxonomyTitle: z.string().optional(),
  generatedAt: z.string(),
  model: z.string(),
  droppedTaxonomyIds: z.array(z.string()).optional(),
  jurisdiction: z.string().optional(),
});

export const auditPlanSchema = z.object({
  systemDescription: z.string(),
  systemProfile: systemProfileSchema,
  summary: z.string(),
  risks: z.array(auditRiskSchema),
  taxonomyGaps: z.array(taxonomyGapSchema),
  metadata: auditPlanMetadataSchema,
});

export type AuditPlanShape = z.infer<typeof auditPlanSchema>;
