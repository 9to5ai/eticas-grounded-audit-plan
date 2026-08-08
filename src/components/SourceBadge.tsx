import { cn } from "@/lib/utils";
import type { ContentSource } from "@/types/audit";

const LABELS: Record<ContentSource, string> = {
  ETICAS: "ETICAS",
  AI_DERIVED_FROM_ETICAS: "AI GENERATED — DERIVED FROM ETICAS",
  AI_GENERATED_GAP: "POTENTIAL TAXONOMY GAP — AI GENERATED",
  USER: "EDITED BY AUDITOR",
};

const STYLES: Record<ContentSource, string> = {
  ETICAS: "bg-eticas text-eticas-foreground border-eticas-foreground/25",
  AI_DERIVED_FROM_ETICAS: "bg-derived text-derived-foreground border-derived-foreground/25",
  AI_GENERATED_GAP: "bg-gap text-gap-foreground border-gap-foreground/25",
  USER: "bg-secondary text-secondary-foreground border-border",
};

export function SourceBadge({
  source,
  className,
  label,
}: {
  source: ContentSource;
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase",
        STYLES[source],
        className,
      )}
    >
      {label ?? LABELS[source]}
    </span>
  );
}
