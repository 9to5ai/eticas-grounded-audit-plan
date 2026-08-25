import { describe, expect, it } from "vitest";
import { taxonomyFileSchema, validateTaxonomyBundle } from "@/lib/eticas/taxonomy.zod";
import taxonomyRaw from "@/data/eticas/taxonomy.json";
import mappingsRaw from "@/data/eticas/mappings.json";
import configRaw from "@/data/eticas/config.json";

describe("taxonomy runtime validation", () => {
  it("accepts the vendored v3.0.0 dataset", () => {
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: taxonomyRaw,
    });
    expect(result.ok).toBe(true);
  });

  it("rejects a concept with a non-kebab id", () => {
    const bad = {
      concepts: [{ id: "NotKebab", type: "category", label: "Bad" }],
    };
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: bad,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.message.includes("kebab"))).toBe(true);
    }
  });

  it("rejects a concept pointing to an unknown broader id", () => {
    const bad = {
      concepts: [{ id: "child", type: "subcategory", label: "Child", broader: "missing-parent" }],
    };
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: bad,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.message.includes("broader id"))).toBe(true);
    }
  });

  it("rejects a self-referencing broader", () => {
    const bad = {
      concepts: [{ id: "self", type: "subcategory", label: "Self", broader: "self" }],
    };
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: bad,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.message.includes("its own broader"))).toBe(true);
    }
  });

  it("rejects a broader cycle", () => {
    const bad = {
      concepts: [
        { id: "a", type: "subcategory", label: "A", broader: "b" },
        { id: "b", type: "subcategory", label: "B", broader: "a" },
      ],
    };
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: bad,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.message.includes("cycle"))).toBe(true);
    }
  });

  it("rejects a mapping referencing an unknown framework", () => {
    const bad = {
      concepts: [
        {
          id: "ok",
          type: "category",
          label: "Ok",
          mappings: [{ framework: "nope", target_id: "x" }],
        },
      ],
    };
    const result = validateTaxonomyBundle({
      config: configRaw,
      mappings: mappingsRaw,
      taxonomy: bad,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((i) => i.message.includes("unknown framework"))).toBe(true);
    }
  });

  it("taxonomyFileSchema rejects extra top-level keys", () => {
    const result = taxonomyFileSchema.safeParse({ concepts: [], extra: true });
    expect(result.success).toBe(false);
  });
});

describe("taxonomyLoaded / taxonomyLoadErrors module-level", () => {
  it("exposes the validation status of the vendored dataset", async () => {
    const { taxonomyLoaded, taxonomyLoadErrors } = await import("@/lib/eticas/taxonomy");
    expect(taxonomyLoaded).toBe(true);
    expect(taxonomyLoadErrors).toEqual([]);
  });
});
