import type { FrameworkMapping } from "@/types/audit";

/**
 * Categorises framework mappings by jurisdiction region so the UI can group
 * them and surface jurisdiction-specific gaps.
 *
 * Categories are derived from the framework ids in the vendored taxonomy
 * (`src/data/eticas/mappings.json`). New frameworks added by Eticas can be
 * mapped here without changing the UI.
 */

export type FrameworkRegion =
  | "eu"
  | "us"
  | "international"
  | "industry"
  | "academic";

const REGION_BY_FRAMEWORK: Record<string, FrameworkRegion> = {
  // EU compliance + reference frameworks.
  eu_ai_act: "eu",
  iso_42001: "eu",
  aiuc1: "eu",
  coe_ai_convention: "eu",
  ieee_7001: "eu",
  ieee_7002: "eu",
  ieee_7003: "eu",
  // US.
  nist_rmf: "us",
  nist_600: "us",
  // Industry / sectoral.
  csa_agentic_profile: "industry",
  owasp_agentic_top10: "industry",
  ibm_atlas: "industry",
  tc260: "international", // China — international for jurisdictional labelling.
  // International / soft law.
  oecd: "international",
  ieee_2894: "international",
  // Academic / taxonomy.
  mit: "academic",
  air_2024: "academic",
  dpv_ai: "academic",
};

export function regionOf(mapping: FrameworkMapping): FrameworkRegion {
  return REGION_BY_FRAMEWORK[mapping.framework] ?? "international";
}

export const REGION_LABELS: Record<FrameworkRegion, string> = {
  eu: "EU compliance & standards",
  us: "US frameworks",
  international: "International / soft law",
  industry: "Industry / sectoral",
  academic: "Academic & taxonomies",
};

export const REGION_ORDER: FrameworkRegion[] = [
  "eu",
  "us",
  "international",
  "industry",
  "academic",
];

/**
 * Returns framework mappings grouped by region, in a stable display order.
 * Empty regions are omitted.
 */
export function groupMappingsByRegion(
  mappings: FrameworkMapping[],
): Array<{ region: FrameworkRegion; mappings: FrameworkMapping[] }> {
  const buckets = new Map<FrameworkRegion, FrameworkMapping[]>();
  for (const m of mappings) {
    const region = regionOf(m);
    const list = buckets.get(region) ?? [];
    list.push(m);
    buckets.set(region, list);
  }
  return REGION_ORDER.flatMap((region) => {
    const list = buckets.get(region);
    return list?.length ? [{ region, mappings: list }] : [];
  });
}

/**
 * Returns true if the mapping list contains at least one EU-region framework.
 * Used to flag risks whose evidence does not satisfy any EU compliance
 * instrument.
 */
export function hasEURegionMapping(mappings: FrameworkMapping[]): boolean {
  return mappings.some((m) => regionOf(m) === "eu");
}
