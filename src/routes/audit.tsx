import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, FileJson, Redo2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RiskCard } from "@/components/RiskCard";
import { TaxonomyGapCard } from "@/components/TaxonomyGapCard";
import { SourceBadge } from "@/components/SourceBadge";
import { SystemProfileCard } from "@/components/SystemProfileCard";
import { DroppedIdsBanner } from "@/components/DroppedIdsBanner";
import { AnnexIVView } from "@/components/AnnexIVView";
import { AutosaveIndicator } from "@/components/AutosaveIndicator";
import { JurisdictionBanner } from "@/components/JurisdictionBanner";
import { canRedo, canUndo, getPlan, pushUndo, redo, setPlan, undo } from "@/lib/plan-store";
import { downloadFile, planToMarkdown } from "@/lib/export/markdown";
import { planToAnnexIV } from "@/lib/export/annex-iv";
import { inferConformityRoute } from "@/lib/regulatory/conformity-route";
import type { AuditPlan } from "@/types/audit";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Audit plan — AI Audit Workbench" },
      {
        name: "description",
        content:
          "Review taxonomy-grounded risks, generated audit criteria and evidence requests for the AI system you described, then export the plan as Markdown.",
      },
      { property: "og:title", content: "Audit plan — AI Audit Workbench" },
      {
        property: "og:description",
        content:
          "Applicable Eticas risks, audit criteria and evidence requests for the described AI system.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditPage,
});

function AuditPage() {
  const [plan, setLocalPlan] = useState<AuditPlan | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setLocalPlan(getPlan());
    setHydrated(true);
  }, []);

  const update = (next: AuditPlan) => {
    setLocalPlan((prev) => {
      if (prev) pushUndo(prev);
      return next;
    });
    setPlan(next);
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      if (e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        const restored = undo();
        if (restored) setLocalPlan(restored);
      } else if ((e.key === "z" && e.shiftKey) || e.key === "y") {
        e.preventDefault();
        const restored = redo();
        if (restored) setLocalPlan(restored);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated) return null;

  if (!plan) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 text-center">
        <h1 className="font-serif text-2xl font-semibold">No audit plan in this session</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Describe the system you are auditing to generate a plan.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">
            <ArrowLeft className="size-4" /> Describe a system
          </Link>
        </Button>
      </main>
    );
  }

  const activeRisks = plan.risks.filter((r) => r.status !== "removed");
  const gaps = plan.taxonomyGaps.filter((g) => g.status !== "dismissed");
  const evidenceCount = activeRisks.reduce(
    (sum, r) => sum + r.criteria.reduce((s, c) => s + c.evidenceRequests.length, 0),
    0,
  );

  // Build an inverted index from Annex IV section id -> risk names that cover it.
  const coverageBySection: Record<string, string[]> = {};
  for (const r of activeRisks) {
    for (const sec of r.annexIvCoverage ?? []) {
      (coverageBySection[sec] ??= []).push(r.riskName);
    }
  }

  const jurisdiction = plan.metadata.jurisdiction;
  // Show Annex IV for jurisdictions where the EU AI Act is in scope (EU, global,
  // other / unspecified). Suppress only for clearly non-EU regimes (UK, US).
  const NON_EU_JURISDICTIONS = new Set(["uk", "us"]);
  const showAnnexIV = !jurisdiction || !NON_EU_JURISDICTIONS.has(jurisdiction);
  const conformityInference = inferConformityRoute(plan.systemProfile);

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> New audit
        </Link>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            disabled={!canUndo()}
            onClick={() => {
              const restored = undo();
              if (restored) setLocalPlan(restored);
            }}
            aria-label="Undo last edit"
          >
            <Undo2 className="size-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!canRedo()}
            onClick={() => {
              const restored = redo();
              if (restored) setLocalPlan(restored);
            }}
            aria-label="Redo edit"
          >
            <Redo2 className="size-3.5" />
          </Button>
          <AutosaveIndicator />
          <Button
            size="sm"
            onClick={() =>
              downloadFile("audit-plan.md", planToMarkdown(plan), "text/markdown;charset=utf-8")
            }
          >
            <Download className="size-3.5" /> Export Markdown
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              downloadFile(
                "audit-plan-annex-iv.md",
                planToAnnexIV(plan),
                "text/markdown;charset=utf-8",
              )
            }
          >
            Annex IV
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              downloadFile(
                "audit-plan.json",
                JSON.stringify(plan, null, 2),
                "application/json;charset=utf-8",
              )
            }
          >
            <FileJson className="size-3.5" /> JSON
          </Button>
        </div>
      </div>

      <header className="mt-8">
        <h1 className="font-serif text-3xl font-semibold">Audit plan</h1>
        <p className="mt-2 font-mono text-[11px] text-muted-foreground">
          {activeRisks.length} risks · {evidenceCount} evidence requests ·{" "}
          {plan.metadata.taxonomyTitle ?? "Eticas AI Risk Taxonomy"}
          {plan.metadata.taxonomyVersion ? ` v${plan.metadata.taxonomyVersion}` : ""} ·{" "}
          {new Date(plan.metadata.generatedAt).toLocaleString()}
        </p>
      </header>

      {plan.metadata.droppedTaxonomyIds?.length ? (
        <DroppedIdsBanner
          droppedIds={plan.metadata.droppedTaxonomyIds}
          {...(plan.metadata.taxonomyVersion
            ? { taxonomyVersion: plan.metadata.taxonomyVersion }
            : {})}
        />
      ) : null}

      <JurisdictionBanner
        jurisdiction={jurisdiction}
        conformityRoute={conformityInference.route}
      />

      <SystemProfileCard
        profile={plan.systemProfile}
        onChange={(profile) => update({ ...plan, systemProfile: profile })}
      />

      <section className="mt-8 rounded-sm border border-border bg-card p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Audit overview
          </h2>
          <SourceBadge source="AI_DERIVED_FROM_ETICAS" label="AI GENERATED" />
        </div>
        <p className="text-[15px] leading-relaxed">{plan.summary}</p>
        <details className="mt-4">
          <summary className="cursor-pointer font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
            System description
          </summary>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-foreground/80">
            {plan.systemDescription}
          </p>
        </details>
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Applicable risks
        </h2>
        <div className="mt-4 space-y-4">
          {plan.risks.map((risk, i) => (
            <RiskCard
              key={risk.taxonomyId}
              risk={risk}
              index={i}
              onChange={(next) =>
                update({
                  ...plan,
                  risks: plan.risks.map((r) => (r.taxonomyId === next.taxonomyId ? next : r)),
                })
              }
            />
          ))}
        </div>
      </section>

      {gaps.length ? (
        <section className="mt-12">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            Potential taxonomy gaps
          </h2>
          <div className="mt-4 space-y-4">
            {gaps.map((gap) => (
              <TaxonomyGapCard
                key={gap.id}
                gap={gap}
                onChange={(next) =>
                  update({
                    ...plan,
                    taxonomyGaps: plan.taxonomyGaps.map((g) => (g.id === next.id ? next : g)),
                  })
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {showAnnexIV ? (
        <AnnexIVView coverageBySection={coverageBySection} />
      ) : (
        <aside className="mt-12 rounded-sm border border-border bg-muted/40 px-5 py-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">EU AI Act Annex IV not the primary framework here.</p>
          <p className="mt-1 text-xs leading-relaxed">
            Annex IV is the EU AI Act's technical-documentation structure. This plan was
            generated under your selected jurisdiction's framing
            ({jurisdiction === "uk" ? "UK" : jurisdiction === "us" ? "US" : "non-EU"}).
            Generate a new plan with
            <span className="mx-1 inline-block rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[11px]">
              EU
            </span>
            or
            <span className="mx-1 inline-block rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[11px]">
              Global
            </span>
            selected to see Annex IV coverage.
          </p>
        </aside>
      )}

      <footer className="mt-16 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
        Content labelled ETICAS is retrieved from the Eticas AI Risk Taxonomy. Relevance
        explanations, audit criteria and evidence requests are AI-generated audit guidance derived
        from those concepts. This plan does not determine compliance, control effectiveness,
        evidence sufficiency or any assurance conclusion.
      </footer>
    </main>
  );
}
