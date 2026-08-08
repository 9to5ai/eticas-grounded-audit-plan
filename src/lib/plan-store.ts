import type { AuditPlan } from "@/types/audit";

const KEY = "audit-workbench-plan";

let memoryPlan: AuditPlan | null = null;
const listeners = new Set<() => void>();

export function setPlan(plan: AuditPlan | null) {
  memoryPlan = plan;
  if (typeof window !== "undefined") {
    if (plan) sessionStorage.setItem(KEY, JSON.stringify(plan));
    else sessionStorage.removeItem(KEY);
  }
  listeners.forEach((l) => l());
}

export function getPlan(): AuditPlan | null {
  if (memoryPlan) return memoryPlan;
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    memoryPlan = JSON.parse(raw) as AuditPlan;
    return memoryPlan;
  } catch {
    return null;
  }
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
