import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/SourceBadge";
import type { TaxonomyGap } from "@/types/audit";

export function TaxonomyGapCard({
  gap,
  onChange,
}: {
  gap: TaxonomyGap;
  onChange: (next: TaxonomyGap) => void;
}) {
  return (
    <article className="rounded-sm border border-gap-foreground/20 bg-card">
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
        <h3 className="font-serif text-lg font-semibold">{gap.name}</h3>
        <SourceBadge source="AI_GENERATED_GAP" />
        {gap.status !== "pending" ? (
          <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
            {gap.status}
          </span>
        ) : null}
      </header>
      <div className="space-y-4 px-4 py-4 text-sm leading-relaxed">
        <p>{gap.description}</p>
        <Field label="Why relevant">{gap.relevance}</Field>
        <Field label="Closest Eticas concepts">
          {gap.closestEticasRiskLabels.length ? (
            <ul className="list-disc space-y-0.5 pl-5">
              {gap.closestEticasRiskLabels.map((l, i) => (
                <li key={`${l}-${i}`}>{l}</li>
              ))}
            </ul>
          ) : (
            <span className="text-muted-foreground italic">None identified.</span>
          )}
        </Field>
        <Field label="Why existing risks are insufficient">{gap.insufficiencyExplanation}</Field>
        <Field label="Suggested criterion">{gap.suggestedCriterion}</Field>
        <Field label="Suggested evidence">
          <ul className="list-disc space-y-0.5 pl-5">
            {gap.suggestedEvidence.map((e, i) => (
              <li key={`${e}-${i}`}>{e}</li>
            ))}
          </ul>
        </Field>
        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            variant={gap.status === "accepted" ? "default" : "secondary"}
            onClick={() => onChange({ ...gap, status: "accepted" })}
          >
            <Check className="size-3.5" /> Accept as additional risk
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onChange({ ...gap, status: "dismissed" })}
          >
            <X className="size-3.5" /> Dismiss
          </Button>
        </div>
      </div>
    </article>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-1 font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </h4>
      <div>{children}</div>
    </div>
  );
}
