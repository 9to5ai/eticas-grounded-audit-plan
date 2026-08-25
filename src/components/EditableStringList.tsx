import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditableText } from "@/components/EditableText";

/**
 * A simple editable list of strings. Used by SystemProfileCard for the
 * array-typed profile fields (users, affected_parties, data_types, etc.).
 */
export function EditableStringList({
  items,
  onChange,
  label,
  placeholder = "Add an item…",
}: {
  items: string[];
  onChange: (next: string[]) => void;
  label: string;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, text]);
    setDraft("");
  };

  return (
    <div className="space-y-2">
      {items.length === 0 ? (
        <p className="text-xs italic text-muted-foreground">No items yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item, i) => (
            <li key={`${i}-${item}`} className="flex items-start gap-2">
              <span className="mt-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="flex-1">
                <EditableText
                  label={label}
                  value={item}
                  onChange={(text) => onChange(items.map((it, idx) => (idx === i ? text : it)))}
                />
              </div>
              <button
                type="button"
                aria-label="Delete item"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                className="mt-0.5 rounded-sm p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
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
          placeholder={placeholder}
          className="h-8 text-sm"
        />
        <Button size="sm" variant="secondary" onClick={add} className="h-8">
          <Plus className="size-3.5" /> Add
        </Button>
      </div>
    </div>
  );
}
