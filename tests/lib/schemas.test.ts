import { describe, expect, it } from "vitest";
import {
  auditPlanSchema,
  requestBodySchema,
  stageAResultSchema,
  stageBResultSchema,
} from "@/lib/schemas";

describe("requestBodySchema", () => {
  it("accepts a description of at least 1 non-whitespace char", () => {
    const r = requestBodySchema.safeParse({ systemDescription: "x" });
    expect(r.success).toBe(true);
  });
  it("rejects an empty description", () => {
    const r = requestBodySchema.safeParse({ systemDescription: "" });
    expect(r.success).toBe(false);
  });
  it("rejects a whitespace-only description (trimmed)", () => {
    const r = requestBodySchema.safeParse({ systemDescription: "   \n   " });
    expect(r.success).toBe(false);
  });
  it("rejects descriptions longer than 20000 chars", () => {
    const r = requestBodySchema.safeParse({ systemDescription: "x".repeat(20001) });
    expect(r.success).toBe(false);
  });
  it("rejects non-string descriptions", () => {
    const r = requestBodySchema.safeParse({ systemDescription: 123 });
    expect(r.success).toBe(false);
  });
  it("accepts an optional jurisdiction", () => {
    const r = requestBodySchema.safeParse({
      systemDescription: "x",
      jurisdiction: "EU",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.jurisdiction).toBe("EU");
  });
});

describe("stage schemas", () => {
  it("stageAResultSchema rejects unknown risk ids in shape", () => {
    const r = stageAResultSchema.safeParse({
      system_profile: {
        system_purpose: null,
        users: [],
        affected_parties: [],
        ai_capabilities: [],
        data_types: [],
        data_sources: [],
        outputs: [],
        automated_decisions: [],
        automated_actions: [],
        external_tools: [],
        human_oversight: [],
        deployment_context: null,
        uncertainties: [],
      },
      selected_risks: [{ taxonomy_id: "x", relevance: "y", confidence: "maybe", rank: "fatal" }],
    });
    expect(r.success).toBe(false);
  });

  it("stageBResultSchema accepts a minimal valid payload", () => {
    const r = stageBResultSchema.safeParse({
      summary: "ok",
      risks: [{ taxonomy_id: "x", criteria: [{ text: "c", evidence_requests: ["e"] }] }],
      taxonomy_gaps: [],
    });
    expect(r.success).toBe(true);
  });
});

describe("auditPlanSchema", () => {
  const basePlan = {
    systemDescription: "x".repeat(100),
    systemProfile: {
      system_purpose: null,
      users: [],
      affected_parties: [],
      ai_capabilities: [],
      data_types: [],
      data_sources: [],
      outputs: [],
      automated_decisions: [],
      automated_actions: [],
      external_tools: [],
      human_oversight: [],
      deployment_context: null,
      uncertainties: [],
    },
    summary: "s",
    risks: [],
    taxonomyGaps: [],
    metadata: { generatedAt: new Date().toISOString(), model: "test" },
  };

  it("accepts a minimal plan", () => {
    expect(auditPlanSchema.safeParse(basePlan).success).toBe(true);
  });

  it("rejects an invalid source enum on a criterion", () => {
    const bad = {
      ...basePlan,
      risks: [
        {
          taxonomyId: "x",
          riskName: "X",
          taxonomyDefinition: "",
          relevance: "",
          relevanceConfidence: "high",
          rank: "high",
          criteria: [{ id: "c", text: "t", source: "BOGUS", evidenceRequests: [] }],
          frameworkMappings: [],
          status: "accepted",
          source: "ETICAS",
        },
      ],
    };
    expect(auditPlanSchema.safeParse(bad).success).toBe(false);
  });
});
