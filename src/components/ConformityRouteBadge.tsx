import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { conformityRouteLabel, type ConformityInference } from "@/lib/regulatory/conformity-route";

const ROUTE_STYLES: Record<ConformityInference["route"], string> = {
  "annex-vii": "border-destructive/30 bg-destructive/10 text-destructive",
  "annex-vi": "border-derived-foreground/30 bg-derived/15 text-derived-foreground",
  "annex-i": "border-primary/30 bg-primary/10 text-primary",
  "non-high-risk": "border-border bg-muted text-muted-foreground",
  "out-of-scope": "border-border bg-muted text-muted-foreground",
};

export function ConformityRouteBadge({ inference }: { inference: ConformityInference }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={
            "inline-flex cursor-help items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] uppercase " +
            (ROUTE_STYLES[inference.route] ?? ROUTE_STYLES["non-high-risk"])
          }
        >
          {conformityRouteLabel(inference.route)}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-sm">
        <p className="font-medium">{inference.rationale}</p>
        {inference.matchedTerms.length > 0 ? (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Matched: {inference.matchedTerms.join(", ")}
          </p>
        ) : null}
        {inference.annexReferences.length ? (
          <p className="mt-1 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
            References: {inference.annexReferences.join(", ")}
          </p>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}
