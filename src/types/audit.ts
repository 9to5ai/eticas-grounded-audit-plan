export type ContentSource = "ETICAS" | "AI_DERIVED_FROM_ETICAS" | "AI_GENERATED_GAP" | "USER";

export type FrameworkMapping = {
  framework: string;
  frameworkName?: string;
  frameworkUrl?: string;
  targetId?: string;
  targetLabel?: string;
  targetUrl?: string;
  relation?: string;
  citation?: string;
};

export type TaxonomyConcept = {
  id: string;
  type: string;
  label: string;
  altLabels?: string[];
  definition?: string;
  broader?: string;
  scope?: string;
  lifecycleStages?: string[];
  maturity?: string;
  perspective?: string;
  mappings?: FrameworkMapping[];
};

export type SystemProfile = {
  system_purpose: string | null;
  users: string[];
  affected_parties: string[];
  ai_capabilities: string[];
  data_types: string[];
  data_sources: string[];
  outputs: string[];
  automated_decisions: string[];
  automated_actions: string[];
  external_tools: string[];
  human_oversight: string[];
  deployment_context: string | null;
  uncertainties: string[];
};

export type EvidenceRequest = {
  id: string;
  text: string;
  source: ContentSource;
};

export type AuditCriterion = {
  id: string;
  text: string;
  source: ContentSource;
  evidenceRequests: EvidenceRequest[];
  testType?: "design" | "operating" | "both";
  pipelineStages?: (
    "intake" | "preprocessing" | "inference" | "postprocessing" | "human-review" | "decision"
  )[];
};

export type RelevanceRank = "critical" | "high" | "moderate";

export type AuditRisk = {
  taxonomyId: string;
  riskName: string;
  taxonomyDefinition: string;
  taxonomyCategory?: string;
  lifecycleStages?: string[];
  relevance: string;
  relevanceConfidence: "high" | "medium" | "low";
  rank: RelevanceRank;
  criteria: AuditCriterion[];
  frameworkMappings: FrameworkMapping[];
  status: "accepted" | "edited" | "removed";
  source: ContentSource;
  // Auditor-supplied working-paper fields.
  scope?: string;
  materiality?: "high" | "medium" | "low";
  samplingNotes?: string;
  testOfDesign?: boolean;
  testOfOperatingEffectiveness?: boolean;
  annexIvCoverage?: string[];
};

export type TaxonomyGap = {
  id: string;
  name: string;
  description: string;
  relevance: string;
  closestEticasRiskIds: string[];
  closestEticasRiskLabels: string[];
  insufficiencyExplanation: string;
  suggestedCriterion: string;
  suggestedEvidence: string[];
  status: "pending" | "accepted" | "dismissed";
  source: ContentSource;
};

export type AuditPlan = {
  systemDescription: string;
  systemProfile: SystemProfile;
  summary: string;
  risks: AuditRisk[];
  taxonomyGaps: TaxonomyGap[];
  metadata: {
    taxonomyVersion?: string;
    taxonomyTitle?: string;
    generatedAt: string;
    model: string;
    droppedTaxonomyIds?: string[];
    jurisdiction?: string;
  };
};
