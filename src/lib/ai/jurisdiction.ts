/**
 * Jurisdiction framing snippets appended to the base system prompt.
 *
 * These are deliberately short: the model's grounding is the Eticas taxonomy;
 * jurisdiction-specific framing only biases which external framework mappings
 * the reviewer is likely to want emphasised. All factual claims about
 * regulations still originate in the vendored taxonomy mappings.
 */

export const JURISDICTIONS = [
  { value: "eu", label: "EU (AI Act + GDPR)" },
  { value: "uk", label: "UK" },
  { value: "us", label: "US (NIST AI RMF)" },
  { value: "global", label: "Global / Multi-jurisdiction" },
  { value: "other", label: "Other" },
] as const;

export type Jurisdiction = (typeof JURISDICTIONS)[number]["value"];

const FRAMING: Record<Jurisdiction, string> = {
  eu: "Primary jurisdiction: European Union. The EU AI Act (Regulation 2024/1689) substantive high-risk obligations apply from 2 August 2026. Annex III conditions determine high-risk classification; Annex IV defines the technical documentation structure; conformity assessment is Annex VI (internal control) or Annex VII (notified body). GDPR remains the data-protection baseline.",
  uk: "Primary jurisdiction: United Kingdom. The UK is not directly subject to the EU AI Act but operates the ICO AI auditing framework and the pro-innovation approach under the AI Growth Strategy. Reference the UK Algorithmic Transparency Recording Standard for public-sector deployments.",
  us: "Primary jurisdiction: United States. The NIST AI Risk Management Framework (AI RMF 1.0) and the Generative AI Profile (NIST AI 600-1) are the canonical voluntary frameworks. Sectoral regulators (FTC, HHS, CFPB) may impose additional obligations. State-level laws (e.g., Colorado SB 24-205, NYC LL 144) may apply to specific use cases.",
  global:
    "Multi-jurisdiction deployment. Surface conflicts between frameworks explicitly in the relevance explanations. Highlight EU AI Act high-risk triggers first, then NIST AI RMF, then ISO/IEC 42001.",
  other:
    "Jurisdiction not specified. Apply the most restrictive common framework (EU AI Act + NIST AI RMF) when classifying and prioritising risks.",
};

/**
 * Returns the framing snippet for the given jurisdiction, or `null` if the
 * jurisdiction is missing or unrecognised (the caller should fall back to the
 * base system prompt).
 */
export function getJurisdictionFraming(jurisdiction: string | undefined): string | null {
  if (!jurisdiction) return null;
  const match = (JURISDICTIONS as readonly { value: string }[]).find(
    (j) => j.value === jurisdiction,
  );
  if (!match) return null;
  return `\nJURISDICTION FRAMING — ${FRAMING[jurisdiction as Jurisdiction]}`;
}
