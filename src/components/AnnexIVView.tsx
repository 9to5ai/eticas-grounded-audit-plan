import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ANNEX_IV_SECTIONS } from "@/lib/regulatory/annex-iv";
import { cn } from "@/lib/utils";

/**
 * Renders the 9 sections of EU AI Act Annex IV alongside the risks whose
 * `annexIvCoverage` field references them. Auditors can scan a single view
 * to see which sections of the technical-documentation requirement are
 * covered by the generated plan.
 */
export function AnnexIVView({
  coverageBySection,
  onSelectSection,
}: {
  coverageBySection: Record<string, string[]>;
  onSelectSection?: (sectionId: string) => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section className="mt-10 rounded-sm border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-5 py-3 text-left"
        aria-expanded={open}
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            EU AI Act Annex IV coverage
          </h2>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="divide-y divide-border border-t border-border">
          {ANNEX_IV_SECTIONS.map((section) => {
            const covered = coverageBySection[section.id] ?? [];
            return (
              <div key={section.id} className="px-5 py-3 text-sm">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    §{section.number}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectSection?.(section.id)}
                    className="text-left font-medium underline-offset-4 hover:underline"
                  >
                    {section.title}
                  </button>
                  <span
                    className={cn(
                      "ml-auto rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase",
                      covered.length > 0
                        ? "border-eticas-foreground/30 bg-eticas/20 text-eticas-foreground"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {covered.length > 0
                      ? `${covered.length} risk${covered.length === 1 ? "" : "s"}`
                      : "no coverage"}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {section.description}
                </p>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
