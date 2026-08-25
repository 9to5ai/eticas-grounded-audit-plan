import { ExternalLink } from "lucide-react";
import type { FrameworkMapping } from "@/types/audit";
import { groupMappingsByRegion, REGION_LABELS } from "@/lib/regulatory/framework-regions";

export function FrameworkMappings({ mappings }: { mappings: FrameworkMapping[] }) {
  if (!mappings.length) {
    return (
      <p className="text-sm text-muted-foreground italic">
        No Eticas framework mapping available.
      </p>
    );
  }

  const groups = groupMappingsByRegion(mappings);

  return (
    <div className="space-y-3">
      {groups.map(({ region, mappings: groupMappings }) => (
        <div key={region} className="rounded-sm border border-border">
          <div className="border-b border-border bg-muted/40 px-3 py-1.5">
            <span className="font-mono text-[10px] font-semibold tracking-[0.10em] text-muted-foreground uppercase">
              {REGION_LABELS[region]}
            </span>
          </div>
          <ul className="divide-y divide-border">
            {groupMappings.map((m, i) => (
              <li key={`${m.framework}-${m.targetId ?? i}`} className="px-3 py-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  {m.frameworkUrl ? (
                    <a
                      href={m.frameworkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {m.frameworkName ?? m.framework}
                      <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    <span className="text-sm font-medium">
                      {m.frameworkName ?? m.framework}
                    </span>
                  )}
                  {m.relation ? (
                    <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                      {m.relation}
                    </span>
                  ) : null}
                </div>
                {m.targetLabel ? (
                  m.targetUrl ? (
                    <a
                      href={m.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-sm text-foreground/80 underline-offset-4 hover:underline"
                    >
                      {m.targetLabel}
                      <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    <p className="mt-0.5 text-sm text-foreground/80">{m.targetLabel}</p>
                  )
                ) : null}
                {m.citation ? (
                  <p className="mt-1 text-xs text-muted-foreground">{m.citation}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
