import { AlertTriangle } from "lucide-react";

export function DroppedIdsBanner({
  droppedIds,
  taxonomyVersion,
}: {
  droppedIds: string[];
  taxonomyVersion?: string;
}) {
  if (droppedIds.length === 0) return null;

  return (
    <aside
      role="status"
      className="mt-6 flex items-start gap-3 rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="font-medium text-destructive">
          {droppedIds.length} concept{droppedIds.length === 1 ? "" : "s"} the model selected{" "}
          {droppedIds.length === 1 ? "was" : "were"} not in the
          {taxonomyVersion ? ` Eticas Taxonomy v${taxonomyVersion}` : " Eticas Taxonomy"} and{" "}
          {droppedIds.length === 1 ? "was" : "were"} excluded.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          This typically indicates model hallucination of an id. Consider regenerating or providing
          a more detailed description. Excluded ids:
        </p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {droppedIds.map((id) => (
            <li
              key={id}
              className="rounded-sm border border-destructive/30 bg-destructive/10 px-1.5 py-0.5 font-mono text-[10px] text-destructive"
            >
              {id}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
