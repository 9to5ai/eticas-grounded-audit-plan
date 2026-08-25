import { Scale } from "lucide-react";
import {
  conformityRouteLabel,
  type ConformityRoute,
} from "@/lib/regulatory/conformity-route";

const JURISDICTION_COPY: Record<string, { title: string; framing: string }> = {
  eu: {
    title: "European Union — AI Act + GDPR",
    framing:
      "AI Act (Regulation 2024/1689) substantive high-risk obligations from 2 Aug 2026; Annex III triggers; Annex IV technical documentation; Annex VI/VII conformity assessment; GDPR remains the data-protection baseline.",
  },
  uk: {
    title: "United Kingdom",
    framing:
      "Not subject to the EU AI Act. ICO AI auditing framework and pro-innovation approach under the AI Growth Strategy; reference the UK Algorithmic Transparency Recording Standard for public-sector deployments.",
  },
  us: {
    title: "United States — NIST AI RMF",
    framing:
      "NIST AI Risk Management Framework 1.0 + Generative AI Profile (NIST AI 600-1) are the canonical voluntary frameworks. Sectoral regulators (FTC, HHS, CFPB) and state laws (Colorado SB 24-205, NYC LL 144) may impose additional obligations.",
  },
  global: {
    title: "Global / multi-jurisdiction",
    framing:
      "Conflicts between frameworks will be surfaced explicitly in the relevance explanations. EU AI Act high-risk triggers take precedence, followed by NIST AI RMF, then ISO/IEC 42001.",
  },
  other: {
    title: "Unspecified",
    framing:
      "Most restrictive common framework applied: EU AI Act + NIST AI RMF + ISO/IEC 42001.",
  },
};

/**
 * Sticky banner at the top of the audit view that names the active
 * jurisdiction and the framing that was injected into the Gemini system
 * prompt. Renders nothing when jurisdiction is unknown.
 */
export function JurisdictionBanner({
  jurisdiction,
  conformityRoute,
}: {
  jurisdiction: string | undefined;
  conformityRoute?: ConformityRoute;
}) {
  if (!jurisdiction) return null;
  const copy = JURISDICTION_COPY[jurisdiction];
  if (!copy) return null;

  return (
    <aside
      role="note"
      className="mt-6 flex items-start gap-3 rounded-sm border border-primary/30 bg-primary/5 px-4 py-3 text-sm"
    >
      <Scale className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <p className="font-medium text-primary">{copy.title}</p>
          {conformityRoute && conformityRoute !== "out-of-scope" ? (
            <span className="rounded-sm border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-primary uppercase">
              {conformityRouteLabel(conformityRoute)}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-foreground/80">{copy.framing}</p>
      </div>
    </aside>
  );
}
