import taxonomyRaw from "@/data/eticas/taxonomy.json";
import mappingsRaw from "@/data/eticas/mappings.json";
import configRaw from "@/data/eticas/config.json";
import type { FrameworkMapping, TaxonomyConcept } from "@/types/audit";
import {
  type FrameworkInfo,
  type RawConcept,
  type RawMapping,
  validateTaxonomyBundle,
} from "./taxonomy.zod";

const frameworks = (mappingsRaw as { frameworks?: Record<string, FrameworkInfo> }).frameworks ?? {};

export const taxonomyConfig = configRaw as {
  version?: string;
  title?: string;
  namespace?: string;
  publisher?: string;
};

// Runtime integrity check at module load. The check is intentionally strict:
// a malformed vendored dataset is treated as a deployment error, not a
// runtime surprise.
const validation = validateTaxonomyBundle({
  config: configRaw,
  mappings: mappingsRaw,
  taxonomy: taxonomyRaw,
});

export const taxonomyLoaded: boolean = validation.ok;
export const taxonomyLoadErrors: readonly { path: string; message: string }[] = validation.ok
  ? []
  : validation.issues;

if (!validation.ok) {
  // Surface a single consolidated error so log drain can capture it.
  // We deliberately do NOT throw: the API can still respond with 503, and
  // the dev server keeps running so the developer can see the issues.
  console.error(
    "[eticas taxonomy] integrity check failed:",
    JSON.stringify(validation.issues, null, 2),
  );
}

function normalizeMapping(m: RawMapping): FrameworkMapping {
  const info = frameworks[m.framework];
  return {
    framework: m.framework,
    ...(info?.name ? { frameworkName: info.name } : {}),
    ...(info?.url ? { frameworkUrl: info.url } : {}),
    ...(m.target_id ? { targetId: m.target_id } : {}),
    ...(m.target_label ? { targetLabel: m.target_label } : {}),
    ...(m.target_url ? { targetUrl: m.target_url } : {}),
    ...(m.relation ? { relation: m.relation } : {}),
    ...(m.citation ? { citation: m.citation } : {}),
  };
}

function normalizeConcept(c: RawConcept): TaxonomyConcept {
  return {
    id: c.id,
    type: c.type,
    label: c.label,
    ...(c.alt_labels ? { altLabels: c.alt_labels } : {}),
    ...(c.definition ? { definition: c.definition.trim() } : {}),
    ...(c.broader ? { broader: c.broader } : {}),
    ...(c.scope ? { scope: c.scope } : {}),
    ...(c.lifecycle_stages ? { lifecycleStages: c.lifecycle_stages } : {}),
    ...(c.maturity ? { maturity: c.maturity } : {}),
    ...(c.perspective ? { perspective: c.perspective } : {}),
    ...(c.mappings ? { mappings: c.mappings.map(normalizeMapping) } : {}),
  };
}

const rawConcepts: RawConcept[] = validation.ok
  ? ((taxonomyRaw as { concepts: RawConcept[] }).concepts ?? [])
  : [];

export const concepts: TaxonomyConcept[] = rawConcepts.map(normalizeConcept);

const index = new Map<string, TaxonomyConcept>(concepts.map((c) => [c.id, c]));

export function getConcept(id: string): TaxonomyConcept | undefined {
  return index.get(id);
}

export function isValidTaxonomyId(id: string): boolean {
  return index.has(id);
}

export function getChildren(id: string): TaxonomyConcept[] {
  return concepts.filter((c) => c.broader === id);
}

/** Full ancestor path label, e.g. "Bias & Fairness / Dynamic bias". */
export function getCategoryPath(id: string): string {
  const parts: string[] = [];
  let current = index.get(id);
  let guard = 0;
  while (current?.broader && guard++ < 10) {
    const parent = index.get(current.broader);
    if (!parent) break;
    parts.unshift(parent.label);
    current = parent;
  }
  return parts.join(" / ");
}

/** Compact catalogue passed to the matching stage (no framework mappings). */
export function getCatalogueForPrompt(): Array<Record<string, unknown>> {
  return concepts.map((c) => ({
    id: c.id,
    label: c.label,
    type: c.type,
    category: getCategoryPath(c.id),
    definition: c.definition ?? "",
    ...(c.scope ? { scope: c.scope } : {}),
    ...(c.lifecycleStages ? { lifecycle_stages: c.lifecycleStages } : {}),
  }));
}
