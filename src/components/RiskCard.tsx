import { useState } from "react";
import { ChevronDown, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/SourceBadge";
import { SourceBadgeGlossary } from "@/components/SourceBadgeGlossary";
import { EditableText } from "@/components/EditableText";
import { EvidenceList } from "@/components/EvidenceList";
import { FrameworkMappings } from "@/components/FrameworkMappings";
import { WorkingPaperNotes } from "@/components/WorkingPaperNotes";
import { cn } from "@/lib/utils";
import type { AuditRisk } from "@/types/audit";

const RANK_STYLES: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive border-destructive/30",
  high: "bg-primary/10 text-primary border-primary/30",
  moderate: "bg-muted text-muted-foreground border-border",
};

export function RiskCard({
  risk,
  index,
  onChange,
}: {
  risk: AuditRisk;
  index: number;
  onChange: (next: AuditRisk) => void;
}) {
  const [open, setOpen] = useState(index < 2);
  const removed = risk.status === "removed";

  if (removed) {
    return (
      <div className="flex items-center justify-between rounded-sm border border-dashed border-border bg-muted/40 px-4 py-3">
        <span className="text-sm text-muted-foreground line-through">{risk.riskName}</span>
        <Button size="sm" variant="ghost" onClick={() => onChange({ ...risk, status: "accepted" })}>
          <RotateCcw className="size-3.5" /> Restore
        </Button>
      </div>
    );
  }

  return (
    <article className="rounded-sm border border-border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <header className="flex items-start gap-3 border-b border-border px-4 py-3">
        <span className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex-1 text-left"
          aria-expanded={open}
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-lg leading-tight font-semibold">{risk.riskName}</h3>
            <SourceBadgeGlossary source="ETICAS" />
            <span
              className={cn(
                "rounded-sm border px-1.5 py-0.5 font-mono text-[10px] tracking-wide uppercase",
                RANK_STYLES[risk.rank] ?? RANK_STYLES["moderate"],
              )}
            >
              {risk.rank} relevance
            </span>
            {risk.status === "edited" ? <SourceBadgeGlossary source="USER" /> : null}
          </div>
          <p className="mt-1 font-mono text-[11px] text-muted-foreground">
            {risk.taxonomyId}
            {risk.taxonomyCategory ? ` · ${risk.taxonomyCategory}` : ""} · confidence:{" "}
            {risk.relevanceConfidence}
          </p>
          {risk.lifecycleStages?.length ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                lifecycle:
              </span>
              {risk.lifecycleStages.map((stage) => (
                <span
                  key={stage}
                  className="rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                >
                  {stage}
                </span>
              ))}
            </div>
          ) : null}
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Remove risk"
            onClick={() => onChange({ ...risk, status: "removed" })}
            className="rounded-sm p-1.5 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </button>
          <button
            type="button"
            aria-label={open ? "Collapse" : "Expand"}
            onClick={() => setOpen((o) => !o)}
            className="rounded-sm p-1.5 text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </header>

      {open ? (
        <div className="space-y-6 px-4 py-4">
          <section>
            <SectionLabel>Eticas definition</SectionLabel>
            <p className="text-sm leading-relaxed text-foreground/90">{risk.taxonomyDefinition}</p>
          </section>

          <section>
            <SectionLabel badge="AI_DERIVED_FROM_ETICAS">Why this appears relevant</SectionLabel>
            <EditableText
              label="relevance"
              value={risk.relevance}
              onChange={(relevance) => onChange({ ...risk, relevance, status: "edited" })}
            />
          </section>

          {risk.criteria.map((criterion, ci) => (
            <section key={criterion.id} className="rounded-sm bg-muted/40 p-3">
              <SectionLabel badge="AI_DERIVED_FROM_ETICAS">
                Audit criterion {risk.criteria.length > 1 ? ci + 1 : ""}
              </SectionLabel>
              <EditableText
                label="audit criterion"
                value={criterion.text}
                className="font-medium"
                onChange={(text) =>
                  onChange({
                    ...risk,
                    status: "edited",
                    criteria: risk.criteria.map((c) =>
                      c.id === criterion.id ? { ...c, text, source: "USER" as const } : c,
                    ),
                  })
                }
              />
              {criterion.pipelineStages?.length ? (
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                    pipeline:
                  </span>
                  {criterion.pipelineStages.map((stage) => (
                    <span
                      key={stage}
                      className="rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {stage}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="mt-4">
                <SectionLabel badge="AI_DERIVED_FROM_ETICAS">Evidence to request</SectionLabel>
                <EvidenceList
                  items={criterion.evidenceRequests}
                  onChange={(evidenceRequests) =>
                    onChange({
                      ...risk,
                      status: "edited",
                      criteria: risk.criteria.map((c) =>
                        c.id === criterion.id ? { ...c, evidenceRequests } : c,
                      ),
                    })
                  }
                />
              </div>
            </section>
          ))}

          <section>
            <SectionLabel>Framework mappings</SectionLabel>
            <FrameworkMappings mappings={risk.frameworkMappings} />
          </section>

          <WorkingPaperNotes risk={risk} onChange={onChange} />
        </div>
      ) : null}
    </article>
  );
}

function SectionLabel({
  children,
  badge = "ETICAS",
}: {
  children: React.ReactNode;
  badge?: "ETICAS" | "AI_DERIVED_FROM_ETICAS";
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2">
      <h4 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {children}
      </h4>
      <SourceBadgeGlossary source={badge} />
    </div>
  );
}
