import { describe, expect, it } from "vitest";
import { getJurisdictionFraming, JURISDICTIONS } from "@/lib/ai/jurisdiction";
import { inferConformityRoute, conformityRouteLabel } from "@/lib/regulatory/conformity-route";
import { inferAnnexIVCoverage } from "@/lib/regulatory/annex-iv-mapping";
import { ANNEX_IV_SECTIONS, getAnnexIVSection } from "@/lib/regulatory/annex-iv";
import { inferPipelineStages } from "@/lib/regulatory/pipeline-stages";
import type { SystemProfile } from "@/types/audit";

const emptyProfile: SystemProfile = {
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
};

function profileWith(extra: Partial<SystemProfile>): SystemProfile {
  return { ...emptyProfile, ...extra };
}

describe("getJurisdictionFraming", () => {
  it("returns framing for known jurisdictions", () => {
    const out = getJurisdictionFraming("eu");
    expect(out).toMatch(/EU AI Act/);
  });

  it("returns null for unknown jurisdictions", () => {
    expect(getJurisdictionFraming("xx")).toBeNull();
  });

  it("returns null when jurisdiction is missing", () => {
    expect(getJurisdictionFraming(undefined)).toBeNull();
  });

  it("exposes 5 jurisdictions", () => {
    expect(JURISDICTIONS).toHaveLength(5);
  });
});

describe("inferConformityRoute", () => {
  it("routes biometric systems to annex-vii", () => {
    const r = inferConformityRoute(
      profileWith({ data_types: ["facial recognition video"], deployment_context: "EU" }),
    );
    expect(r.route).toBe("annex-vii");
    expect(r.annexReferences).toContain("Annex III(1)(a)");
  });

  it("routes employment AI to annex-vi", () => {
    const r = inferConformityRoute(
      profileWith({
        automated_decisions: ["shortlisting"],
        affected_parties: ["job applicants"],
        deployment_context: "Hiring pipeline for EU candidates",
      }),
    );
    expect(r.route).toBe("annex-vi");
  });

  it("routes medical-device AI to annex-i", () => {
    const r = inferConformityRoute(
      profileWith({ external_tools: ["FDA-cleared medical device integration"] }),
    );
    expect(r.route).toBe("annex-i");
  });

  it("defaults to non-high-risk for benign descriptions", () => {
    const r = inferConformityRoute(emptyProfile);
    expect(r.route).toBe("non-high-risk");
  });

  it("provides a label for every route", () => {
    const routes: Array<ReturnType<typeof inferConformityRoute>["route"]> = [
      "annex-vi",
      "annex-vii",
      "annex-i",
      "non-high-risk",
      "out-of-scope",
    ];
    for (const route of routes) {
      expect(conformityRouteLabel(route)).toBeTruthy();
    }
  });
});

describe("inferAnnexIVCoverage", () => {
  it("returns sections for governance category with system description", () => {
    const coverage = inferAnnexIVCoverage(
      "Governance / Auditability",
      profileWith({
        deployment_context: "B2B SaaS, EU customers",
        human_oversight: ["Quarterly review board"],
      }),
    );
    expect(coverage.length).toBeGreaterThan(0);
  });

  it("returns empty array for unknown category", () => {
    expect(inferAnnexIVCoverage(undefined, emptyProfile)).toEqual([]);
    expect(inferAnnexIVCoverage("", emptyProfile)).toEqual([]);
  });

  it("ANNEX_IV_SECTIONS has 9 entries", () => {
    expect(ANNEX_IV_SECTIONS).toHaveLength(9);
  });

  it("getAnnexIVSection finds by id", () => {
    const s = getAnnexIVSection("annex-iv-1");
    expect(s?.number).toBe(1);
  });

  it("getAnnexIVSection returns undefined for unknown id", () => {
    expect(getAnnexIVSection("nope")).toBeUndefined();
  });
});

describe("inferPipelineStages", () => {
  it("detects preprocessing for training data", () => {
    expect(inferPipelineStages("Auditor reviews training data labelling policy")).toContain(
      "preprocessing",
    );
  });

  it("detects human-review for human-in-the-loop criteria", () => {
    expect(inferPipelineStages("Human reviewer approves refund requests")).toContain(
      "human-review",
    );
  });

  it("returns empty array for unrelated text", () => {
    expect(inferPipelineStages("")).toEqual([]);
  });

  it("detects multiple stages from a single sentence", () => {
    const stages = inferPipelineStages(
      "System must log the request intake, run inference, apply output filtering, and require human approval before acting.",
    );
    expect(stages.length).toBeGreaterThanOrEqual(3);
  });
});
