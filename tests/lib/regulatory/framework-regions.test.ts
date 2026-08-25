import { describe, expect, it } from "vitest";
import {
  groupMappingsByRegion,
  hasEURegionMapping,
  REGION_ORDER,
} from "@/lib/regulatory/framework-regions";
import type { FrameworkMapping } from "@/types/audit";

function fm(framework: string): FrameworkMapping {
  return { framework };
}

describe("framework-regions", () => {
  it("groups mappings by region in stable order", () => {
    const result = groupMappingsByRegion([fm("eu_ai_act"), fm("nist_rmf"), fm("mit")]);
    expect(result.map((g) => g.region)).toEqual(["eu", "us", "academic"]);
  });

  it("omits empty regions", () => {
    const result = groupMappingsByRegion([fm("eu_ai_act")]);
    expect(result.map((g) => g.region)).toEqual(["eu"]);
  });

  it("returns the same mapping back from its region", () => {
    const result = groupMappingsByRegion([fm("mit")]);
    expect(result[0]?.mappings[0]?.framework).toBe("mit");
  });

  it("REGION_ORDER has 5 entries", () => {
    expect(REGION_ORDER).toHaveLength(5);
  });

  it("hasEURegionMapping detects EU frameworks", () => {
    expect(hasEURegionMapping([fm("eu_ai_act")])).toBe(true);
    expect(hasEURegionMapping([fm("iso_42001")])).toBe(true);
    expect(hasEURegionMapping([fm("nist_rmf")])).toBe(false);
    expect(hasEURegionMapping([])).toBe(false);
  });

  it("falls back to international for unknown frameworks", () => {
    const result = groupMappingsByRegion([fm("brand_new_framework")]);
    expect(result[0]?.region).toBe("international");
  });
});
