import { useEffect, useRef, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function EditableText({
  value,
  onChange,
  className,
  label = "text",
}: {
  value: string;
  onChange: (next: string) => void;
  className?: string;
  label?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing) ref.current?.focus();
  }, [editing]);

  if (editing) {
    return (
      <div className="space-y-2">
        <Textarea
          ref={ref}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-h-24 text-sm"
          aria-label={`Edit ${label}`}
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              onChange(draft.trim());
              setEditing(false);
            }}
          >
            <Check className="size-3.5" /> Save
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft(value);
              setEditing(false);
            }}
          >
            <X className="size-3.5" /> Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="group/edit flex items-start gap-2">
      <p className={cn("flex-1 text-sm leading-relaxed", className)}>{value}</p>
      <button
        type="button"
        aria-label={`Edit ${label}`}
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        className="mt-0.5 shrink-0 rounded-sm p-1 text-muted-foreground opacity-0 transition-opacity group-hover/edit:opacity-100 hover:text-foreground focus:opacity-100"
      >
        <Pencil className="size-3.5" />
      </button>
    </div>
  );
}
