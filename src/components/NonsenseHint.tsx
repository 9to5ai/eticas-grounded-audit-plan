import { Lightbulb } from "lucide-react";
import { evaluateDescriptionQuality, type QualityVerdict } from "@/lib/ai/quality";

/**
 * Soft hint shown under the description textarea after the user has tried to
 * generate a plan and the input is likely to produce a low-quality result.
 *
 * The hint is *deliberately* not shown while the user is still typing.
 * Surfacing it on every keystroke is patronising; surfacing it after a
 * submit attempt is helpful. Generation is blocked when this hint is visible
 * (see `generate()` in `src/routes/index.tsx`), so the wording here tells
 * the user they need to expand the description rather than that they can
 * override.
 */
export function NonsenseHint({
  description,
  visible,
}: {
  description: string;
  visible: boolean;
}) {
  const verdict: QualityVerdict = evaluateDescriptionQuality(description);
  if (!visible || !verdict.looksLikeNonsense) return null;

  return (
    <aside
      role="note"
      className="mt-3 flex items-start gap-2 rounded-sm border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"
    >
      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="font-medium">
          Generation blocked — your description looks too vague or off-topic to produce a useful plan.
        </p>
        <p className="mt-1">
          Detected: {verdict.reasons.join(", ")}. Try covering at least these four areas:
        </p>
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
          <li>What the system <em>does</em> (purpose, capabilities)</li>
          <li>Who uses it or is affected (customers, employees, the public)</li>
          <li>What data it touches (CRM records, images, free-text inputs)</li>
          <li>How humans are involved (review, approval, override)</li>
        </ul>
      </div>
    </aside>
  );
}
