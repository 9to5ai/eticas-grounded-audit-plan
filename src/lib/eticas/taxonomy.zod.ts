import { z } from "zod";

/**
 * Runtime schema check for the vendored Eticas taxonomy data. Validation
 * runs at module load; on failure the loader logs the issue and degrades
 * to an empty concept list so the API can return a clean 503.
 */

const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TYPE_ENUM = z.enum(["category", "subgroup", "subcategory", "benchmark", "tool"]);
const RELATION_ENUM = z.enum([
  "exactMatch",
  "closeMatch",
  "narrowMatch",
  "broadMatch",
  "relatedMatch",
]);

export const frameworkInfoSchema = z.object({
  type: z.string().optional(),
  name: z.string().optional(),
  url: z.string().optional(),
  version: z.string().optional(),
  base_uri: z.string().optional(),
  paper: z.string().optional(),
  license: z.string().optional(),
});

export const mappingsFileSchema = z.object({
  frameworks: z.record(z.string(), frameworkInfoSchema),
});

export const configFileSchema = z.object({
  namespace: z.string().optional(),
  version: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  publisher: z.string().optional(),
  publisher_url: z.string().optional(),
  license_public: z.string().optional(),
  language: z.string().optional(),
});

const rawMappingSchema = z.object({
  framework: z.string(),
  target_id: z.string().optional(),
  target_label: z.string().optional(),
  target_url: z.string().optional(),
  relation: RELATION_ENUM.optional(),
  citation: z.string().optional(),
});

const rawConceptSchema = z.object({
  id: z.string().regex(KEBAB_CASE, "id must be kebab-case"),
  type: TYPE_ENUM,
  label: z.string().min(1).max(200),
  alt_labels: z.array(z.string()).optional(),
  definition: z.string().max(5000).optional(),
  broader: z.string().regex(KEBAB_CASE).optional(),
  scope: z.string().optional(),
  lifecycle_stages: z.array(z.string()).optional(),
  maturity: z.string().optional(),
  perspective: z.string().optional(),
  // `references` may be either a URL string or a structured object.
  references: z
    .array(
      z.union([
        z.string(),
        z.object({ label: z.string().optional(), url: z.string().optional() }).passthrough(),
      ]),
    )
    .optional(),
  mappings: z.array(rawMappingSchema).optional(),
});

export const taxonomyFileSchema = z.object({
  concepts: z.array(rawConceptSchema).min(1),
});

export type RawConcept = z.infer<typeof rawConceptSchema>;
export type RawMapping = z.infer<typeof rawMappingSchema>;
export type FrameworkInfo = z.infer<typeof frameworkInfoSchema>;

export type ValidationIssue = {
  path: string;
  message: string;
};

export type ValidationResult = { ok: true } | { ok: false; issues: ValidationIssue[] };

/**
 * Validates a parsed taxonomy bundle, including structural checks that go
 * beyond per-record Zod (orphan broader, cycles, duplicate ids).
 */
export function validateTaxonomyBundle(input: {
  config: unknown;
  mappings: unknown;
  taxonomy: unknown;
}): ValidationResult {
  const issues: ValidationIssue[] = [];

  const config = configFileSchema.safeParse(input.config);
  if (!config.success) {
    for (const i of config.error.issues) {
      issues.push({ path: "config." + i.path.join("."), message: i.message });
    }
  }

  const mappings = mappingsFileSchema.safeParse(input.mappings);
  if (!mappings.success) {
    for (const i of mappings.error.issues) {
      issues.push({ path: "mappings." + i.path.join("."), message: i.message });
    }
  }

  const taxonomy = taxonomyFileSchema.safeParse(input.taxonomy);
  if (!taxonomy.success) {
    for (const i of taxonomy.error.issues) {
      issues.push({ path: "taxonomy." + i.path.join("."), message: i.message });
    }
    return issues.length === 0 ? { ok: true } : { ok: false, issues };
  }

  const concepts = taxonomy.data.concepts;
  const ids = new Set<string>();
  for (const c of concepts) {
    if (ids.has(c.id)) {
      issues.push({ path: `taxonomy.concepts[${c.id}]`, message: "duplicate id" });
    }
    ids.add(c.id);
  }

  // broader references + cycles
  for (const c of concepts) {
    if (c.broader && !ids.has(c.broader)) {
      issues.push({
        path: `taxonomy.concepts.${c.id}.broader`,
        message: `broader id "${c.broader}" not found`,
      });
    }
    if (c.broader === c.id) {
      issues.push({
        path: `taxonomy.concepts.${c.id}.broader`,
        message: "concept is its own broader",
      });
    }
  }

  // Detect cycles via DFS.
  const adj = new Map<string, string | undefined>();
  for (const c of concepts) adj.set(c.id, c.broader);
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function dfs(id: string, stack: string[]): void {
    if (visited.has(id)) return;
    if (visiting.has(id)) {
      issues.push({
        path: `taxonomy.concepts.${id}.broader`,
        message: `broader cycle: ${stack.slice(stack.indexOf(id)).join(" -> ")} -> ${id}`,
      });
      return;
    }
    visiting.add(id);
    const parent = adj.get(id);
    if (parent) dfs(parent, [...stack, id]);
    visiting.delete(id);
    visited.add(id);
  }
  for (const c of concepts) dfs(c.id, []);

  // Mappings reference a known framework.
  if (mappings.success) {
    const knownFrameworks = new Set(Object.keys(mappings.data.frameworks));
    for (const c of concepts) {
      for (const m of c.mappings ?? []) {
        if (!knownFrameworks.has(m.framework)) {
          issues.push({
            path: `taxonomy.concepts.${c.id}.mappings[${m.framework}]`,
            message: `unknown framework "${m.framework}"`,
          });
        }
      }
    }
  }

  return issues.length === 0 ? { ok: true } : { ok: false, issues };
}
