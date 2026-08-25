/**
 * Verbatim section summaries from Annex IV of EU AI Act Regulation (EU) 2024/1689.
 *
 * The numbered list in Annex IV requires the technical documentation to contain:
 *   1.  General description of the AI system
 *   2.  Detailed description of the elements of the AI system and of the process
 *       for its development
 *   3.  Detailed information on the monitoring, functioning and control of the AI system
 *   4.  Description of the appropriateness of the performance metrics
 *   5.  Detailed description of the risk-management system
 *   6.  Description of the relevant changes made by the provider through the lifecycle
 *   7.  List of the harmonised standards applied
 *   8.  Copy of the EU declaration of conformity
 *   9.  Detailed description of the post-market monitoring system
 */

export type AnnexIVSection = {
  id: string;
  number: number;
  title: string;
  description: string;
};

export const ANNEX_IV_SECTIONS: AnnexIVSection[] = [
  {
    id: "annex-iv-1",
    number: 1,
    title: "General description of the AI system",
    description:
      "Intended purpose, name, version, provider identity, hardware/software environment, user interface, instructions for use.",
  },
  {
    id: "annex-iv-2",
    number: 2,
    title: "Detailed description of elements and development process",
    description:
      "Methods and steps for development; design specifications, algorithms, key design choices; system architecture; computational resources; data requirements with provenance, scope and characteristics; human-oversight measures; pre-determined changes; validation and testing procedures with metrics.",
  },
  {
    id: "annex-iv-3",
    number: 3,
    title: "Monitoring, functioning and control",
    description:
      "Capabilities and limitations; foreseeable unintended outcomes and sources of risk to health, safety or fundamental rights; human-oversight measures; input-data specifications.",
  },
  {
    id: "annex-iv-4",
    number: 4,
    title: "Description of performance metrics",
    description:
      "Pre-defined metrics used to evaluate the AI system against the declared accuracy, robustness, cybersecurity and other relevant characteristics.",
  },
  {
    id: "annex-iv-5",
    number: 5,
    title: "Risk-management system (Article 9)",
    description:
      "Description of the risk-management system implemented in accordance with Article 9, including identification, estimation, evaluation and mitigation of risks across the lifecycle.",
  },
  {
    id: "annex-iv-6",
    number: 6,
    title: "Relevant changes through the lifecycle",
    description:
      "Description of relevant changes made by the provider through the lifecycle of the AI system, including how those changes affected the system's compliance.",
  },
  {
    id: "annex-iv-7",
    number: 7,
    title: "List of harmonised standards applied",
    description:
      "List of harmonised standards applied in full or in part. Where no harmonised standards were applied, a detailed description of the solutions adopted to meet the requirements.",
  },
  {
    id: "annex-iv-8",
    number: 8,
    title: "EU declaration of conformity",
    description: "Copy of the EU declaration of conformity referred to in Article 47.",
  },
  {
    id: "annex-iv-9",
    number: 9,
    title: "Post-market monitoring system",
    description:
      "Detailed description of the post-market monitoring system referred to in Article 72, including the post-market monitoring plan.",
  },
];

export function getAnnexIVSection(id: string): AnnexIVSection | undefined {
  return ANNEX_IV_SECTIONS.find((s) => s.id === id);
}
