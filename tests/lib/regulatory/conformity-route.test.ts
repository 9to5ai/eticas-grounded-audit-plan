import { describe, expect, it } from "vitest";
import { inferConformityRoute } from "@/lib/regulatory/conformity-route";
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

describe("inferConformityRoute — Annex III coverage", () => {
  describe("credit (Annex III 5(b))", () => {
    it("flags 'credit decisions'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "credit decisions" }));
      expect(r.route).toBe("annex-vi");
      expect(r.matchedTerms).toContain("credit");
    });

    it("flags 'loan approval'", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "loan approval workflow for retail customers" }),
      );
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'mortgage underwriting'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "mortgage underwriting" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'creditworthiness assessment' verbatim", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "creditworthiness assessment tool" }),
      );
      expect(r.route).toBe("annex-vi");
    });

    it("does NOT flag 'discredit' (word boundary)", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "do not discredit users" }));
      expect(r.route).toBe("non-high-risk");
    });
  });

  describe("insurance (Annex III 5(c))", () => {
    it("flags 'insurance premium'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "insurance premium calculation" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'actuarial risk'", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "actuarial risk modelling for life insurance" }),
      );
      expect(r.route).toBe("annex-vi");
    });
  });

  describe("employment (Annex III 4)", () => {
    it("flags 'recruitment'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "recruitment platform" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'CV screening'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "automated CV screening" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'employee performance evaluation'", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "employee performance evaluation tool" }),
      );
      expect(r.route).toBe("annex-vi");
    });
  });

  describe("education (Annex III 3)", () => {
    it("flags 'student admissions'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "student admissions triage" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'exam cheating'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "exam cheating detection" }));
      expect(r.route).toBe("annex-vi");
    });
  });

  describe("biometric (Annex III 1(a))", () => {
    it("flags 'facial recognition'", () => {
      const r = inferConformityRoute(
        profileWith({ data_types: ["facial recognition video"], deployment_context: "EU" }),
      );
      expect(r.route).toBe("annex-vii");
      expect(r.annexReferences).toContain("Annex III(1)(a)");
    });
  });

  describe("law enforcement (Annex III 6)", () => {
    it("flags 'predictive policing'", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "predictive policing system" }),
      );
      expect(r.route).toBe("annex-vi");
    });
  });

  describe("justice and democratic processes (Annex III 8)", () => {
    it("flags 'court verdict'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "court verdict prediction" }));
      expect(r.route).toBe("annex-vi");
    });

    it("flags 'election'", () => {
      const r = inferConformityRoute(profileWith({ system_purpose: "election monitoring" }));
      expect(r.route).toBe("annex-vi");
    });
  });

  describe("Annex I (product-embedded)", () => {
    it("flags medical device", () => {
      const r = inferConformityRoute(
        profileWith({ external_tools: ["FDA-cleared medical device integration"] }),
      );
      expect(r.route).toBe("annex-i");
    });
  });

  describe("non-high-risk", () => {
    it("defaults to non-high-risk for benign descriptions", () => {
      const r = inferConformityRoute(emptyProfile);
      expect(r.route).toBe("non-high-risk");
    });

    it("does not match on irrelevant substrings", () => {
      const r = inferConformityRoute(
        profileWith({ system_purpose: "an internal chatbot for HR FAQs" }),
      );
      // Internal HR FAQs isn't Annex III employment unless it's screening /
      // evaluation. "chatbot" + "HR" alone should not fire.
      expect(r.route).toBe("non-high-risk");
    });
  });

  describe("rule ordering", () => {
    it("prefers annex-i over annex-vi for medical-device AI", () => {
      const r = inferConformityRoute(
        profileWith({
          system_purpose: "loan decisioning for medical-device financing",
          external_tools: ["medical device integration"],
        }),
      );
      expect(r.route).toBe("annex-i");
    });
  });
});
