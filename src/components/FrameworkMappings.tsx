import type { FrameworkMapping } from "@/types/audit";

export function FrameworkMappings({ mappings }: { mappings: FrameworkMapping[] }) {
  if (!mappings.length) {
    return (
      <p className="text-sm text-muted-foreground italic">
        No Eticas framework mapping available.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-sm border border-border">
      {mappings.map((m, i) => (
        <li key={`${m.framework}-${m.targetId ?? i}`} className="px-3 py-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-sm font-medium">{m.frameworkName ?? m.framework}</span>
            {m.relation ? (
              <span className="font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
                {m.relation}
              </span>
            ) : null}
          </div>
          {m.targetLabel ? (
            <p className="mt-0.5 text-sm text-foreground/80">{m.targetLabel}</p>
          ) : null}
          {m.citation ? (
            <p className="mt-1 text-xs text-muted-foreground">{m.citation}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
