import type { AuditPlan } from "@/types/audit";
import { ANNEX_IV_SECTIONS } from "@/lib/regulatory/annex-iv";

/**
 * Renders an audit plan as the 9-section structure required by Annex IV of
 * the EU AI Act (Regulation 2024/1689). Each section lists the relevant
 * system-profile fields, applicable risks, criteria, evidence and framework
 * mappings so the auditor can drop the output directly into the provider's
 * technical-documentation file.
 *
 * The output is Markdown so it remains human-reviewable; a downstream tool
 * can convert it to the official EU declaration template.
 */
export function planToAnnexIV(plan: AuditPlan): string {
  const active = plan.risks.filter((r) => r.status !== "removed");
  const lines: string[] = [];

  lines.push("# EU AI Act Annex IV — Technical Documentation Draft");
  lines.push("");
  lines.push(
    `Generated ${new Date(plan.metadata.generatedAt).toISOString()} · Model: ${plan.metadata.model}`,
  );
  lines.push("");
  lines.push(
    "This draft maps the audit plan to the nine sections of Annex IV (Regulation (EU) 2024/1689). It is not the official Annex IV; consult the AI Act text before final submission.",
  );
  lines.push("");

  // Per-section material.
  for (const section of ANNEX_IV_SECTIONS) {
    lines.push(`## §${section.number} — ${section.title}`);
    lines.push("");
    lines.push(section.description);
    lines.push("");

    const matching = active.filter((r) =>
      (r.annexIvCoverage ?? []).some((id) => id === section.id),
    );

    if (matching.length === 0) {
      lines.push("_No plan risks currently cover this section._");
      lines.push("");
      continue;
    }

    lines.push("### Applicable risks");
    lines.push("");
    for (const risk of matching) {
      lines.push(`- **${risk.riskName}** — \`${risk.taxonomyId}\``);
    }
    lines.push("");

    lines.push("### Criteria and evidence");
    lines.push("");
    for (const risk of matching) {
      for (const criterion of risk.criteria) {
        lines.push(`- **Criterion:** ${criterion.text}`);
        for (const ev of criterion.evidenceRequests) {
          lines.push(`  - _Evidence:_ ${ev.text}`);
        }
      }
    }
    lines.push("");

    lines.push("### Framework mappings");
    lines.push("");
    for (const risk of matching) {
      if (!risk.frameworkMappings.length) continue;
      for (const m of risk.frameworkMappings) {
        lines.push(
          `- ${m.frameworkName ?? m.framework}${m.targetLabel ? ` — ${m.targetLabel}` : ""}${m.relation ? ` (${m.relation})` : ""}`,
        );
      }
    }
    lines.push("");
  }

  return lines.join("\n");
}
