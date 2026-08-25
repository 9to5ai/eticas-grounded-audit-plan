import { useEffect, useState } from "react";
import { subscribe } from "@/lib/plan-store";

/**
 * Live "Saved Xs ago" indicator. Drives off the plan-store subscription so it
 * re-renders on every `setPlan` / `loadPlan` / `deletePlan` call without
 * requiring prop drilling.
 */
export function AutosaveIndicator() {
  const [savedAt, setSavedAt] = useState<number>(() => Date.now());

  useEffect(() => {
    setSavedAt(Date.now());
    return subscribe(() => setSavedAt(Date.now()));
  }, []);

  const [elapsedMs, setElapsedMs] = useState(0);
  useEffect(() => {
    const tick = window.setInterval(() => setElapsedMs(Date.now() - savedAt), 1000);
    return () => window.clearInterval(tick);
  }, [savedAt]);

  return (
    <span role="status" aria-live="polite" className="font-mono text-[11px] text-muted-foreground">
      {elapsedMs < 5000 ? "Saved just now" : `Saved ${formatAgo(elapsedMs)}`}
    </span>
  );
}

function formatAgo(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}
