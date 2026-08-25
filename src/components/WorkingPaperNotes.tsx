import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditableText } from "@/components/EditableText";
import { SourceBadge } from "@/components/SourceBadge";
import { cn } from "@/lib/utils";
import type { AuditRisk } from "@/types/audit";

const MATERIALITY_OPTIONS: Array<NonNullable<AuditRisk["materiality"]>> = ["high", "medium", "low"];

/**
 * Auditor-facing working-paper fields: scope, materiality, sampling notes,
 * and which tests to perform (design / operating effectiveness).
 *
 * None of these are produced by the model. All edits flip the risk status
 * to `edited` so downstream consumers can distinguish AI content.
 */
export function WorkingPaperNotes({
  risk,
  onChange,
}: {
  risk: AuditRisk;
  onChange: (next: AuditRisk) => void;
}) {
  const [open, setOpen] = useState(false);

  const apply = (patch: Partial<AuditRisk>): AuditRisk => ({
    ...risk,
    ...patch,
    status: "edited",
  });

  const clearMateriality = (): AuditRisk => {
    const { materiality: _omit, ...rest } = risk;
    return { ...rest, status: "edited" };
  };

  return (
    <section className="rounded-sm border border-dashed border-border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
        aria-expanded={open}
      >
        <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          Working-paper notes
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="space-y-4 border-t border-border px-3 py-3">
          <Field label="Scope">
            {risk.scope ? (
              <EditableText
                label="scope"
                value={risk.scope}
                onChange={(text) => onChange(apply({ scope: text }))}
                className="text-sm"
              />
            ) : (
              <EmptyFieldPlaceholder onAdd={(text) => onChange(apply({ scope: text }))} />
            )}
          </Field>

          <Field label="Materiality">
            <div className="flex flex-wrap gap-2">
              {MATERIALITY_OPTIONS.map((option) => (
                <Button
                  key={option ?? "unset"}
                  size="sm"
                  variant={risk.materiality === option ? "default" : "outline"}
                  onClick={() => onChange(apply({ materiality: option }))}
                >
                  {option}
                </Button>
              ))}
              {risk.materiality ? (
                <Button size="sm" variant="ghost" onClick={() => onChange(clearMateriality())}>
                  Clear
                </Button>
              ) : null}
            </div>
          </Field>

          <Field label="Sampling notes">
            {risk.samplingNotes ? (
              <EditableText
                label="sampling notes"
                value={risk.samplingNotes}
                onChange={(text) => onChange(apply({ samplingNotes: text }))}
                className="text-sm"
              />
            ) : (
              <EmptyFieldPlaceholder onAdd={(text) => onChange(apply({ samplingNotes: text }))} />
            )}
          </Field>

          <Field label="Tests to perform">
            <div className="flex flex-wrap gap-3">
              <CheckboxRow
                label="Test of design"
                checked={risk.testOfDesign ?? false}
                onChange={(checked) => onChange(apply({ testOfDesign: checked }))}
              />
              <CheckboxRow
                label="Test of operating effectiveness"
                checked={risk.testOfOperatingEffectiveness ?? false}
                onChange={(checked) => onChange(apply({ testOfOperatingEffectiveness: checked }))}
              />
            </div>
          </Field>

          {risk.status === "edited" ? (
            <div className="flex justify-end">
              <SourceBadge source="USER" />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h5 className="mb-1 font-mono text-[10px] font-semibold tracking-[0.10em] text-muted-foreground uppercase">
        {label}
      </h5>
      {children}
    </div>
  );
}

function CheckboxRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 rounded-sm border-border"
      />
      {label}
    </label>
  );
}

function EmptyFieldPlaceholder({ onAdd }: { onAdd: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="text-xs italic text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Add a note…
      </button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        className="h-8 text-sm"
        aria-label="Add note"
      />
      <Button
        size="sm"
        onClick={() => {
          const text = value.trim();
          if (text) onAdd(text);
          setValue("");
          setEditing(false);
        }}
      >
        Save
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => {
          setValue("");
          setEditing(false);
        }}
      >
        Cancel
      </Button>
    </div>
  );
}
