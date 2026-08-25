import type { AuditPlan } from "@/types/audit";

export function planToMarkdown(plan: AuditPlan): string {
  const lines: string[] = [];
  const active = plan.risks.filter((r) => r.status !== "removed");

  lines.push("# AI Audit Plan");
  lines.push("");
  lines.push(
    `Generated ${new Date(plan.metadata.generatedAt).toLocaleString()} · Model: ${plan.metadata.model}` +
      (plan.metadata.taxonomyVersion
        ? ` · ${plan.metadata.taxonomyTitle ?? "Eticas AI Risk Taxonomy"} v${plan.metadata.taxonomyVersion}`
        : ""),
  );
  lines.push("");
  lines.push(
    "> Source labels: **ETICAS** = taxonomy source content. **AI GENERATED — DERIVED FROM ETICAS** = generated audit guidance. **POTENTIAL TAXONOMY GAP — AI GENERATED** = generated risk concept without a precise taxonomy match. This plan does not determine compliance, control effectiveness, evidence sufficiency or any assurance conclusion.",
  );
  lines.push("");

  lines.push("## System description");
  lines.push("");
  lines.push(plan.systemDescription);
  lines.push("");

  if (plan.metadata.droppedTaxonomyIds?.length) {
    lines.push("## Note on dropped taxonomy ids");
    lines.push("");
    lines.push(
      `The model selected ${plan.metadata.droppedTaxonomyIds.length} concept${
        plan.metadata.droppedTaxonomyIds.length === 1 ? "" : "s"
      } not present in the ${plan.metadata.taxonomyTitle ?? "Eticas Taxonomy"}${
        plan.metadata.taxonomyVersion ? ` v${plan.metadata.taxonomyVersion}` : ""
      }. Excluded ids:`,
    );
    lines.push("");
    for (const id of plan.metadata.droppedTaxonomyIds) lines.push(`- \`${id}\``);
    lines.push("");
  }

  lines.push("## Audit overview");
  lines.push("");
  lines.push("_AI GENERATED_");
  lines.push("");
  lines.push(plan.summary);
  lines.push("");

  lines.push("## Audit plan");
  lines.push("");
  for (const risk of active) {
    lines.push(`### ${risk.riskName}`);
    lines.push("");
    lines.push(
      `\`ETICAS\` · id: \`${risk.taxonomyId}\`${risk.taxonomyCategory ? ` · ${risk.taxonomyCategory}` : ""} · relevance: ${risk.rank} (confidence: ${risk.relevanceConfidence})`,
    );
    lines.push("");
    lines.push(`**Eticas definition (ETICAS):** ${risk.taxonomyDefinition}`);
    lines.push("");
    lines.push(
      `**Why this appears relevant (AI GENERATED — DERIVED FROM ETICAS):** ${risk.relevance}`,
    );
    lines.push("");
    risk.criteria.forEach((c, i) => {
      lines.push(`**Audit criterion ${i + 1} (AI GENERATED — DERIVED FROM ETICAS):** ${c.text}`);
      lines.push("");
      if (c.evidenceRequests.length) {
        lines.push("Evidence to request:");
        lines.push("");
        for (const e of c.evidenceRequests) lines.push(`- ${e.text}`);
        lines.push("");
      }
    });
    lines.push("**Framework mappings (ETICAS):**");
    lines.push("");
    if (risk.frameworkMappings.length === 0) {
      lines.push("No Eticas framework mapping available.");
    } else {
      for (const m of risk.frameworkMappings) {
        lines.push(
          `- ${m.frameworkName ?? m.framework}${m.targetLabel ? ` — ${m.targetLabel}` : ""}${m.relation ? ` (${m.relation})` : ""}`,
        );
      }
    }
    lines.push("");
  }

  const gaps = plan.taxonomyGaps.filter((g) => g.status !== "dismissed");
  if (gaps.length) {
    lines.push("## Potential taxonomy gaps");
    lines.push("");
    for (const g of gaps) {
      lines.push(`### ${g.name}`);
      lines.push("");
      lines.push("`POTENTIAL TAXONOMY GAP — AI GENERATED`");
      lines.push("");
      lines.push(g.description);
      lines.push("");
      lines.push(`**Why relevant:** ${g.relevance}`);
      lines.push("");
      if (g.closestEticasRiskLabels.length) {
        lines.push(`**Closest Eticas concepts:** ${g.closestEticasRiskLabels.join(", ")}`);
        lines.push("");
      }
      lines.push(`**Why existing risks are insufficient:** ${g.insufficiencyExplanation}`);
      lines.push("");
      lines.push(`**Suggested criterion:** ${g.suggestedCriterion}`);
      lines.push("");
      if (g.suggestedEvidence.length) {
        lines.push("**Suggested evidence:**");
        lines.push("");
        for (const e of g.suggestedEvidence) lines.push(`- ${e}`);
        lines.push("");
      }
    }
  }

  return lines.join("\n");
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
