/**
 * Heuristic mapping from a criterion's text to the AI system pipeline stages
 * the criterion is likely to exercise.
 *
 * Stages follow a typical AI-system pipeline:
 *   intake -> preprocessing -> inference -> postprocessing -> human-review -> decision
 *
 * Used to attach `pipelineStages` to each criterion server-side so auditors
 * can see at a glance which pipeline stages a criterion covers.
 */

export type PipelineStage =
  "intake" | "preprocessing" | "inference" | "postprocessing" | "human-review" | "decision";

const RULES: Array<{ stages: PipelineStage[]; patterns: RegExp[] }> = [
  {
    stages: ["intake"],
    patterns: [/\bintake\b/i, /\binput validation\b/i, /\brequest logging\b/i],
  },
  {
    stages: ["preprocessing"],
    patterns: [
      /\btraining data\b/i,
      /\bdataset\b/i,
      /\bdata preparation\b/i,
      /\bdata quality\b/i,
      /\bdata governance\b/i,
      /\bannotation\b/i,
      /\blabelling\b/i,
      /\bdata cleaning\b/i,
    ],
  },
  {
    stages: ["inference"],
    patterns: [
      /\bmodel\b/i,
      /\binference\b/i,
      /\bprompt\b/i,
      /\bgeneration\b/i,
      /\boutput quality\b/i,
    ],
  },
  {
    stages: ["postprocessing"],
    patterns: [
      /\bfiltering\b/i,
      /\bredaction\b/i,
      /\boutput filtering\b/i,
      /\bguardrail\b/i,
      /\bsafety filter\b/i,
    ],
  },
  {
    stages: ["human-review"],
    patterns: [
      /\bhuman oversight\b/i,
      /\bhuman review(er)?\b/i,
      /\bhuman-in-the-loop\b/i,
      /\bhuman approval\b/i,
      /\bmanual review\b/i,
      /\btwo-person\b/i,
    ],
  },
  {
    stages: ["decision"],
    patterns: [
      /\bdecision\b/i,
      /\bautomated decision\b/i,
      /\bact(s|ion)?\b/i,
      /\bcall(s|ing)?\b/i,
      /\brefund\b/i,
      /\bapproval\b/i,
    ],
  },
];

export function inferPipelineStages(text: string): PipelineStage[] {
  const stages = new Set<PipelineStage>();
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      for (const s of rule.stages) stages.add(s);
    }
  }
  return Array.from(stages);
}
