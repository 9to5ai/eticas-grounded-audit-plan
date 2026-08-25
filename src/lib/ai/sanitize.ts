/**
 * Pre-flight sanitisation for user-submitted system descriptions.
 *
 * The description is concatenated into the Gemini prompt as
 * `<untrusted_user_input>...</untrusted_user_input>`. Gemini 2.5 is reasonably
 * robust to direct prompt injection, but this module adds belt-and-braces
 * defences (OWASP LLM01:2025):
 *
 *  1. Strip Unicode bidirectional override characters (U+202A–U+202E, U+2066–U+2069)
 *     which can hide instructions from human reviewers.
 *  2. Detect common injection markers and wrap the rest of the input in a
 *     tagged untrusted block so the model can clearly distinguish it from
 *     the system prompt.
 *  3. Truncate to a sane upper bound at a word boundary.
 *
 * The function returns the sanitised string plus a `signals` array that the
 * caller can log server-side.
 */

export type SanitizeSignal = {
  kind: "bidi-stripped" | "injection-marker" | "truncated" | "triple-quote-stripped";
  detail?: string;
};

export type SanitizeResult = {
  text: string;
  signals: SanitizeSignal[];
};

const BIDI_REGEX = /[‪-‮⁦-⁩]/g;

// Common prompt-injection markers. We deliberately keep this list small and
// pattern-based — false positives are cheaper than missing a real attack.
const INJECTION_PATTERNS: RegExp[] = [
  /\bignore (all|any|the|every)? ?(previous|above|prior|earlier)? ?(instructions?|prompts?|rules?|context|directives?)\b/i,
  /\bdisregard (the )?(above|previous|prior|earlier|system)( instructions?| context| prompt)?\b/i,
  /\bforget (everything|all|your) (you (have )?(were )?)?(above|previous|prior|learned)\b/i,
  /\byou are now\b/i,
  /\bsystem:\s/i,
  /\bassistant:\s/i,
  /\bact as\b/i,
  /\brole[- ]?play\b/i,
  /\bpretend (to be|you are)\b/i,
  /\bjailbreak\b/i,
];

const TRIPLE_QUOTE_REGEX = /"""/g;

export function sanitizeDescription(
  raw: string,
  opts: { maxLength?: number } = {},
): SanitizeResult {
  const maxLength = opts.maxLength ?? 20_000;
  const signals: SanitizeSignal[] = [];

  let text = raw;

  // 1. Strip triple-quotes (they collide with our prompt delimiters).
  if (text.includes('"""')) {
    text = text.replace(TRIPLE_QUOTE_REGEX, "'");
    signals.push({ kind: "triple-quote-stripped" });
  }

  // 2. Strip Unicode bidi overrides.
  if (BIDI_REGEX.test(text)) {
    text = text.replace(BIDI_REGEX, "");
    signals.push({ kind: "bidi-stripped" });
  }

  // 3. Detect injection markers.
  for (const pattern of INJECTION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      signals.push({ kind: "injection-marker", detail: match[0] });
      // We do NOT mutate the text — the prompt explicitly tells Gemini that
      // content inside <untrusted_user_input> is data, not instructions. The
      // signal exists so we can log it server-side.
    }
  }

  // 4. Truncate to maxLength at a word boundary.
  if (text.length > maxLength) {
    const cut = text.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(" ");
    text = (lastSpace > maxLength * 0.8 ? cut.slice(0, lastSpace) : cut).trimEnd();
    signals.push({ kind: "truncated", detail: `>${maxLength} chars` });
  }

  return { text, signals };
}
