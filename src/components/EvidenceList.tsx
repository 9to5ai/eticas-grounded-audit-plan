import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditableText } from "@/components/EditableText";
import type { EvidenceRequest } from "@/types/audit";

export function EvidenceList({
  items,
  onChange,
}: {
  items: EvidenceRequest[];
  onChange: (next: EvidenceRequest[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([
      ...items,
      { id: `ev-user-${Date.now()}-${items.length}`, text, source: "USER" },
    ]);
    setDraft("");
  };

  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-start gap-2">
            <span className="mt-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex-1">
              <EditableText
                label="evidence request"
                value={item.text}
                onChange={(text) =>
                  onChange(
                    items.map((it) =>
                      it.id === item.id ? { ...it, text, source: "USER" as const } : it,
                    ),
                  )
                }
              />
            </div>
            <button
              type="button"
              aria-label="Delete evidence request"
              onClick={() => onChange(items.filter((it) => it.id !== item.id))}
              className="mt-0.5 rounded-sm p-1 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2 pt-1">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Add an evidence request…"
          className="h-8 text-sm"
        />
        <Button size="sm" variant="secondary" onClick={add} className="h-8">
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
    </div>
  );
}
