import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { EditableText } from "@/components/EditableText";
import { EditableStringList } from "@/components/EditableStringList";
import { SourceBadge } from "@/components/SourceBadge";
import { ConformityRouteBadge } from "@/components/ConformityRouteBadge";
import { inferConformityRoute } from "@/lib/regulatory/conformity-route";
import type { SystemProfile } from "@/types/audit";

type ArrayField = Exclude<keyof SystemProfile, "system_purpose" | "deployment_context">;

const ARRAY_FIELDS: { key: ArrayField; label: string; placeholder: string }[] = [
  { key: "users", label: "users", placeholder: "Add a user type…" },
  { key: "affected_parties", label: "affected parties", placeholder: "Add an affected party…" },
  { key: "ai_capabilities", label: "AI capabilities", placeholder: "Add a capability…" },
  { key: "data_types", label: "data types", placeholder: "Add a data type…" },
  { key: "data_sources", label: "data sources", placeholder: "Add a data source…" },
  { key: "outputs", label: "outputs", placeholder: "Add an output…" },
  { key: "automated_decisions", label: "automated decisions", placeholder: "Add a decision…" },
  { key: "automated_actions", label: "automated actions", placeholder: "Add an action…" },
  { key: "external_tools", label: "external tools", placeholder: "Add a tool…" },
  { key: "human_oversight", label: "human oversight", placeholder: "Add an oversight measure…" },
  { key: "uncertainties", label: "uncertainties", placeholder: "Add an uncertainty…" },
];

export function SystemProfileCard({
  profile,
  onChange,
}: {
  profile: SystemProfile;
  onChange: (next: SystemProfile) => void;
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
            System profile
          </h2>
          <SourceBadge source="AI_DERIVED_FROM_ETICAS" label="AI GENERATED" />
          <ConformityRouteBadge inference={inferConformityRoute(profile)} />
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="space-y-6 border-t border-border px-5 py-5">
          <ProfileField label="System purpose">
            {profile.system_purpose ? (
              <EditableText
                label="system purpose"
                value={profile.system_purpose}
                onChange={(text) => onChange({ ...profile, system_purpose: text })}
              />
            ) : (
              <p className="text-xs italic text-muted-foreground">No system purpose recorded.</p>
            )}
          </ProfileField>

          <ProfileField label="Deployment context">
            {profile.deployment_context ? (
              <EditableText
                label="deployment context"
                value={profile.deployment_context}
                onChange={(text) => onChange({ ...profile, deployment_context: text })}
              />
            ) : (
              <p className="text-xs italic text-muted-foreground">
                No deployment context recorded.
              </p>
            )}
          </ProfileField>

          {ARRAY_FIELDS.map((field) => (
            <ProfileField key={field.key} label={field.label}>
              <EditableStringList
                items={profile[field.key]}
                onChange={(next) => onChange({ ...profile, [field.key]: next })}
                label={field.label}
                placeholder={field.placeholder}
              />
            </ProfileField>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ProfileField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 font-mono text-[11px] font-semibold tracking-[0.10em] text-muted-foreground uppercase">
        {label}
      </h3>
      {children}
    </div>
  );
}
