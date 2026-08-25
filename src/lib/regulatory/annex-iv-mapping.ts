import type { SystemProfile } from "@/types/audit";

/**
 * Heuristic mapping from an Eticas taxonomy category to the EU AI Act Annex IV
 * sections that the evidence requests for that category typically satisfy.
 *
 * The mapping is intentionally conservative: when in doubt, leave the section
 * unmapped. Auditors should treat this as a navigation aid, not a substitute
 * for legal review.
 *
 * Mapping source: derived from the correspondence between Eticas category
 * labels and the substantive requirements in Articles 9–17 of the AI Act,
 * which Annex IV implements.
 */

type CategoryMatch = (systemProfile: SystemProfile) => boolean;

const CATEGORY_RULES: Array<{ id: string; test: CategoryMatch }> = [
  {
    id: "governance",
    test: (p) =>
      (p.uncertainties.length > 0 || p.human_oversight.length > 0) && p.deployment_context !== null,
  },
  { id: "reliability", test: (p) => p.ai_capabilities.length > 0 },
  { id: "privacy-confidentiality", test: (p) => p.data_types.length > 0 },
  {
    id: "bias-fairness",
    test: (p) => p.affected_parties.length > 0 || p.automated_decisions.length > 0,
  },
  { id: "transparency-explainability", test: (p) => p.outputs.length > 0 },
  { id: "security-misuse", test: (p) => p.external_tools.length > 0 },
  { id: "agentic-ai", test: (p) => p.external_tools.length > 0 || p.automated_actions.length > 0 },
];

// Section coverage heuristics: which Annex IV sections does each risk category
// typically produce evidence for?
const SECTION_COVERAGE: Record<string, string[]> = {
  governance: ["annex-iv-5", "annex-iv-7", "annex-iv-9"],
  reliability: ["annex-iv-2", "annex-iv-4"],
  "privacy-confidentiality": ["annex-iv-2"],
  "bias-fairness": ["annex-iv-2", "annex-iv-3"],
  "transparency-explainability": ["annex-iv-3"],
  "security-misuse": ["annex-iv-2", "annex-iv-5"],
  "agentic-ai": ["annex-iv-2", "annex-iv-3", "annex-iv-5"],
};

export function inferAnnexIVCoverage(
  taxonomyCategory: string | undefined,
  systemProfile: SystemProfile,
): string[] {
  if (!taxonomyCategory) return [];

  const root = taxonomyCategory.split(" / ")[0]?.toLowerCase().trim();
  if (!root) return [];

  // Match by category root (the top-level Eticas category).
  const sections = SECTION_COVERAGE[root] ?? [];

  // Add Annex IV §1 (general description) and §6 (lifecycle changes) for any
  // risk that involves human oversight or automated decisions — both must be
  // documented per the AI Act.
  const rule = CATEGORY_RULES.find((r) => r.id === root);
  if (rule && rule.test(systemProfile)) {
    if (!sections.includes("annex-iv-1")) sections.push("annex-iv-1");
  }

  return sections;
}
