import type { SystemProfile } from "@/types/audit";

/**
 * Conformity-assessment route inference under the EU AI Act (Reg. 2024/1689).
 *
 * Routes:
 *  - annex-vi  — internal control (Art. 43(1)(a), Annex VI)
 *  - annex-vii — third-party notified-body assessment (Art. 43(1)(b), Annex VII)
 *  - annex-i   — embedded in regulated product under Annex I (e.g., MDR, machinery)
 *  - non-high-risk
 *  - out-of-scope
 *
 * Heuristics are conservative: when in doubt we return `non-high-risk`. The
 * auditor must verify against the actual AI Act text before acting.
 *
 * Note (Aug 2026): the Digital Omnibus on AI (in force 27 July 2026) makes
 * Annex III high-risk obligations conditional on harmonised-standard readiness,
 * with a long-stop of 2 December 2027. This module does not currently
 * encode that deferral — auditors should treat any `annex-vi` / `annex-vii`
 * route as "potentially high-risk, verification required".
 */

export type ConformityRoute =
  | "annex-vi"
  | "annex-vii"
  | "annex-i"
  | "non-high-risk"
  | "out-of-scope";

export type ConformityInference = {
  route: ConformityRoute;
  rationale: string;
  annexReferences: string[];
  matchedTerms: string[];
};

// Each Annex III category gets its own term list and reference. The reference
// is surfaced in the badge tooltip so auditors know exactly which article the
// heuristic flagged.

type CategoryRule = {
  route: Exclude<ConformityRoute, "out-of-scope">;
  annexReferences: string[];
  rationale: string;
  terms: string[];
};

const BIOMETRIC_RULE: CategoryRule = {
  route: "annex-vii",
  annexReferences: ["Art. 43(1)(b)", "Annex III(1)(a)", "Annex VII"],
  rationale:
    "Biometric identification systems fall under Annex III point 1(a). A notified body assessment is generally required unless harmonised standards or common specifications fully cover the requirements.",
  terms: [
    "biometric",
    "facial recognition",
    "face recognition",
    "fingerprint",
    "iris",
    "iris scan",
    "retina",
    "voice recognition",
    "voiceprint",
    "remote biometric identification",
    "emotion recognition",
    "gait recognition",
  ],
};

const EMBEDDED_PRODUCT_RULE: CategoryRule = {
  route: "annex-i",
  annexReferences: ["Art. 6(1)", "Art. 8(2)", "Annex I"],
  rationale:
    "System description references product categories in Annex I (regulated products such as medical devices or machinery). The relevant sectoral conformity-assessment procedure applies; AI Act documentation is integrated.",
  terms: [
    "medical device",
    "mdr",
    "in-vitro diagnostic",
    "ivdr",
    "machinery",
    "vehicle",
    "automotive",
    "aviation",
    "rail",
    "toy",
    "implantable",
    "prosthetic",
  ],
};

// Annex III point 5(b) — creditworthiness. Plain "credit" alone is enough
// because the AI Act's plain reading covers any credit-eligibility decision.
const CREDIT_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(5)(b)", "Annex VI"],
  rationale:
    "System description matches Annex III point 5(b) — creditworthiness assessment. Internal control under Annex VI applies; verify whether harmonised standards (Art. 40) are sufficient before adopting Annex VI (otherwise Annex VII is required).",
  terms: [
    "credit",
    "credits",
    "loan",
    "loans",
    "lending",
    "lender",
    "borrower",
    "mortgage",
    "underwriting",
    "underwriter",
    "creditworthiness",
    "credit scoring",
    "credit decision",
    "credit decisions",
    "credit assessment",
    "credit check",
    "credit risk",
    "credit eligibility",
    "credit limit",
    "credit history",
    "credit report",
    "credit bureau",
    "financing",
    "leasing",
    "debt",
  ],
};

// Annex III point 5(c) — insurance risk assessment.
const INSURANCE_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(5)(c)", "Annex VI"],
  rationale:
    "System description matches Annex III point 5(c) — life or health insurance risk assessment and pricing.",
  terms: [
    "insurance",
    "insur",
    "actuarial",
    "premium",
    "claims",
  ],
};

// Annex III point 4 — employment.
const EMPLOYMENT_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(4)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 4 employment use case (recruitment, evaluation, promotion, termination, task allocation).",
  terms: [
    "employment",
    "hiring",
    "recruitment",
    "recruiting",
    "applicant",
    "candidate",
    "workforce",
    "employee",
    "employees",
    "performance evaluation",
    "performance review",
    "promotion",
    "termination",
    "firing",
    "layoff",
    "task allocation",
    "talent",
    "cv screening",
    "resume screen",
  ],
};

// Annex III point 3 — education and vocational training.
const EDUCATION_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(3)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 3 education or vocational-training use case (admissions, evaluation, exam cheating detection).",
  terms: [
    "education",
    "educational",
    "school",
    "student",
    "students",
    "university",
    "admissions",
    "applicant",
    "exam",
    "examination",
    "grading",
    "academic",
    "learning",
    "tutoring",
    "cheating",
    "plagiarism",
  ],
};

// Annex III point 5(a) — essential public services.
const ESSENTIAL_SERVICES_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(5)(a)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 5(a) essential public-service use case (welfare, healthcare access, social benefits, emergency dispatch).",
  terms: [
    "welfare",
    "social benefit",
    "social security",
    "public housing",
    "emergency",
    "dispatch",
    "911",
    "112",
    "999",
    "healthcare access",
    "public service",
    "benefit eligibility",
  ],
};

// Annex III point 6 — law enforcement.
const LAW_ENFORCEMENT_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(6)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 6 law-enforcement use case (risk assessment, lie detection, recidivism prediction, profiling).",
  terms: [
    "law enforcement",
    "police",
    "predictive policing",
    "recidivism",
    "lie detection",
    "profiling",
    "criminal",
    "crime",
    "offender",
    "suspect",
    "investigation",
    "forensic",
  ],
};

// Annex III point 7 — migration, asylum, border control.
const MIGRATION_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(7)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 7 migration / asylum / border-control use case.",
  terms: [
    "migration",
    "asylum",
    "refugee",
    "border control",
    "visa",
    "deportation",
    "immigration",
  ],
};

// Annex III point 8 — administration of justice and democratic processes.
const JUSTICE_RULE: CategoryRule = {
  route: "annex-vi",
  annexReferences: ["Art. 43(1)(a)", "Annex III(8)", "Annex VI"],
  rationale:
    "System description matches an Annex III point 8 administration-of-justice or democratic-process use case.",
  terms: [
    "court",
    "judge",
    "judicial",
    "verdict",
    "sentencing",
    "election",
    "voting",
    "campaign",
    "referendum",
  ],
};

// Order matters:
//  1. Annex I (medical, vehicle, machinery) — sectoral overrides everything.
//  2. Annex VII biometric — explicitly listed in 1(a) as notified-body territory.
//  3. Other Annex III high-risk use cases — internal control (Annex VI).
const HIGH_RISK_RULES: CategoryRule[] = [
  EMBEDDED_PRODUCT_RULE,
  BIOMETRIC_RULE,
  CREDIT_RULE,
  INSURANCE_RULE,
  EMPLOYMENT_RULE,
  EDUCATION_RULE,
  ESSENTIAL_SERVICES_RULE,
  LAW_ENFORCEMENT_RULE,
  MIGRATION_RULE,
  JUSTICE_RULE,
];

/**
 * Word-boundary aware substring match. Each term is wrapped in a `\b...\b`
 * regex so "loan" matches "the loan" but not "loanshark", and "credit"
 * matches "credit decisions" but not "discredit".
 */
function findMatchingTerms(haystack: string, terms: string[]): string[] {
  const lower = haystack.toLowerCase();
  const matched: string[] = [];
  for (const term of terms) {
    // Escape regex metacharacters in the term before wrapping with word
    // boundaries.
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "i");
    if (re.test(lower)) matched.push(term);
  }
  return matched;
}

export function inferConformityRoute(systemProfile: SystemProfile): ConformityInference {
  const allStrings = [
    systemProfile.system_purpose ?? "",
    systemProfile.deployment_context ?? "",
    ...systemProfile.users,
    ...systemProfile.affected_parties,
    ...systemProfile.ai_capabilities,
    ...systemProfile.data_types,
    ...systemProfile.outputs,
    ...systemProfile.automated_decisions,
    ...systemProfile.automated_actions,
    ...systemProfile.external_tools,
    ...systemProfile.human_oversight,
    ...systemProfile.uncertainties,
  ];
  const corpus = allStrings.join(" ");

  for (const rule of HIGH_RISK_RULES) {
    const matched = findMatchingTerms(corpus, rule.terms);
    if (matched.length > 0) {
      return {
        route: rule.route,
        rationale: rule.rationale,
        annexReferences: rule.annexReferences,
        matchedTerms: matched,
      };
    }
  }

  // Soft fallback: if automated decisions exist that affect identified
  // individuals, we cannot rule out Annex III. Default to non-high-risk with
  // a verification rationale rather than annex-vi without a positive signal.
  if (
    systemProfile.automated_decisions.length > 0 &&
    systemProfile.affected_parties.length > 0 &&
    findMatchingTerms(systemProfile.affected_parties.join(" "), [
      "customer",
      "user",
      "patient",
      "citizen",
      "applicant",
      "employee",
      "student",
      "borrower",
    ]).length > 0
  ) {
    return {
      route: "non-high-risk",
      rationale:
        "System performs automated decisions affecting identified individuals, but the description does not name an Annex III use case. Confirm with the deployer whether Article 6(2) Annex III conditions apply; this module defaults to non-high-risk in the absence of an explicit signal.",
      annexReferences: ["Art. 6", "Art. 50"],
      matchedTerms: [],
    };
  }

  return {
    route: "non-high-risk",
    rationale:
      "Description does not match an Annex III high-risk use case or an Annex I product category. The system is presumed non-high-risk; transparency obligations under Art. 50 may still apply.",
    annexReferences: ["Art. 50"],
    matchedTerms: [],
  };
}

export function conformityRouteLabel(route: ConformityRoute): string {
  switch (route) {
    case "annex-vi":
      return "Annex VI — Internal control";
    case "annex-vii":
      return "Annex VII — Notified-body assessment";
    case "annex-i":
      return "Annex I — Product-embedded";
    case "non-high-risk":
      return "Non-high-risk";
    case "out-of-scope":
      return "Out of scope";
  }
}
