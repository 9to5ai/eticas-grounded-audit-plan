/**
 * Lightweight client-side heuristics for detecting low-signal system descriptions.
 *
 * The tool does not block submissions — auditors may legitimately want a quick
 * draft — but it surfaces a soft hint when the input is likely to produce a
 * low-quality plan. All signals are deterministic and run in O(n).
 */

export type QualitySignals = {
  tooShort: boolean;
  lowVowelRatio: boolean;
  lowDiversity: boolean;
  keyboardMash: boolean;
  missingStructure: boolean;
};

export type QualityVerdict = {
  looksLikeNonsense: boolean;
  signals: QualitySignals;
  reasons: string[];
};

// English vowels for the vowel-ratio check. We deliberately include y to avoid
// flagging "cryptic system" or other real terms that lean on it.
const VOWELS = /[aeiouyAEIOUY]/g;

// Common keyboard-mash sequences — qwerty rows and bigrams that almost never
// appear in real prose.
const KEYBOARD_PATTERNS = [
  /asdf/i,
  /qwer/i,
  /zxcv/i,
  /asd/i,
  /qwe/i,
  /dfg/i,
  /jkl/i,
  /(\w)\1{4,}/, // 5+ repeated chars in a row
];

// Words that frequently appear in real AI-system descriptions. If none of
// these appear in a description of meaningful length, the input is probably
// off-topic (e.g. "a bowl of ramen").
const STRUCTURAL_WORDS = [
  "system",
  "model",
  "models",
  "data",
  "training",
  "user",
  "customer",
  "users",
  "customers",
  "patients",
  "applicant",
  "applicants",
  "agent",
  "agents",
  "decision",
  "decisions",
  "automated",
  "automation",
  "ai",
  "ml",
  "llm",
  "gpt",
  "claude",
  "chatbot",
  "tool",
  "tools",
  "platform",
  "service",
  "api",
  "input",
  "output",
  "inputs",
  "outputs",
  "deploy",
  "deployment",
  "audit",
  "auditing",
  "risk",
  "risks",
  "human",
  "humans",
  "reviewer",
  "approval",
  "oversight",
  "compliance",
  "regulation",
  "polic",
  "content",
  "image",
  "video",
  "text",
  "code",
  "speech",
  "translation",
  "summariz",
  "classif",
  "detection",
  "recognition",
  "generation",
  "predict",
  "forecast",
  "recommend",
  "search",
  "ranking",
  "filtering",
  "redaction",
  "anthropic",
  "openai",
  "google",
  "microsoft",
  "amazon",
  "meta",
  "copilot",
  "langchain",
];

function vowelRatio(text: string): number {
  if (text.length === 0) return 0;
  const matches = text.match(VOWELS);
  return (matches?.length ?? 0) / text.length;
}

function uniqueRatio(text: string): number {
  if (text.length === 0) return 0;
  return new Set(text.toLowerCase()).size / text.length;
}

function hasKeyboardMash(text: string): boolean {
  return KEYBOARD_PATTERNS.some((p) => p.test(text));
}

function hasStructuralWord(text: string): boolean {
  const lower = text.toLowerCase();
  return STRUCTURAL_WORDS.some((w) => lower.includes(w));
}

export function evaluateDescriptionQuality(text: string): QualityVerdict {
  const trimmed = text.trim();
  const signals: QualitySignals = {
    tooShort: trimmed.length < 25,
    lowVowelRatio: trimmed.length >= 10 && vowelRatio(trimmed) < 0.2,
    lowDiversity: trimmed.length >= 15 && uniqueRatio(trimmed) < 0.2,
    keyboardMash: hasKeyboardMash(trimmed),
    // Off-topic heuristic: anything >= 10 chars that contains no AI-system
    // vocabulary is flagged. "a bowl of ramen" hits this.
    missingStructure: trimmed.length >= 10 && !hasStructuralWord(trimmed),
  };

  const reasons: string[] = [];
  if (signals.tooShort) reasons.push("very short");
  if (signals.lowVowelRatio) reasons.push("few vowels");
  if (signals.lowDiversity) reasons.push("low character variety");
  if (signals.keyboardMash) reasons.push("keyboard-mash pattern");
  if (signals.missingStructure) reasons.push("no system-relevant terms");

  // Two or more signals → likely nonsense.
  const signalCount = Object.values(signals).filter(Boolean).length;
  const looksLikeNonsense = signalCount >= 2;

  return { looksLikeNonsense, signals, reasons };
}
