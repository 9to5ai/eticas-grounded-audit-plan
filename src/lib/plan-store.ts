import type { AuditPlan } from "@/types/audit";

/**
 * Plan persistence layer.
 *
 * Storage strategy:
 * - Active plan: `localStorage` keyed by `audit-workbench-plan-active`.
 * - Index: `localStorage` keyed by `audit-workbench-plan-index`.
 * - Each plan: `localStorage` keyed by `audit-workbench-plan-${id}`.
 *
 * `sessionStorage` was the original choice but prevents tab-to-tab persistence
 * (the privacy-conscious stance the README documents). `localStorage` retains
 * between sessions while remaining client-only and avoiding a backend.
 *
 * A small in-memory ring buffer backs `undo()` / `redo()` (50 steps per plan).
 */

const INDEX_KEY = "audit-workbench-plan-index";
const ACTIVE_KEY = "audit-workbench-plan-active";
const PLAN_KEY_PREFIX = "audit-workbench-plan-";
const UNDO_CAPACITY = 50;

export type PlanIndexEntry = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  riskCount: number;
};

type StoredShape<T> = { ok: true; value: T } | { ok: false; reason: string };

function safeRead<T>(raw: string | null, label: string): StoredShape<T> {
  if (raw === null) return { ok: false, reason: `${label} missing` };
  try {
    return { ok: true, value: JSON.parse(raw) as T };
  } catch {
    return { ok: false, reason: `${label} corrupted` };
  }
}

function safeWrite(key: string, value: unknown): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    // QuotaExceededError or serialisation failure — caller can surface this.
    console.warn("[plan-store] write failed", key, err);
    return false;
  }
}

function readIndex(): Record<string, PlanIndexEntry> {
  if (typeof localStorage === "undefined") return {};
  const r = safeRead<Record<string, PlanIndexEntry>>(localStorage.getItem(INDEX_KEY), INDEX_KEY);
  return r.ok ? r.value : {};
}

function writeIndex(index: Record<string, PlanIndexEntry>): void {
  safeWrite(INDEX_KEY, index);
}

function planKey(id: string): string {
  return `${PLAN_KEY_PREFIX}${id}`;
}

function undoKey(id: string): string {
  return `${PLAN_KEY_PREFIX}${id}-undo`;
}

function planTitle(plan: AuditPlan): string {
  const trimmed = plan.systemDescription.trim().replace(/\s+/g, " ");
  if (!trimmed) return "Untitled audit";
  return trimmed.length > 80 ? `${trimmed.slice(0, 77)}…` : trimmed;
}

// In-memory active-plan cache for SSR safety.
let memoryPlan: AuditPlan | null = null;
let memoryPlanId: string | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((l) => l());
}

function generateId(): string {
  return `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- active plan shortcuts ----------

export function setPlan(plan: AuditPlan | null): void {
  if (plan === null) {
    memoryPlan = null;
    memoryPlanId = null;
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem(ACTIVE_KEY);
      } catch {
        /* ignore */
      }
    }
    notify();
    return;
  }

  // Persist the plan.
  if (typeof localStorage !== "undefined") {
    const isNew = !plan.metadata.generatedAt || !memoryPlanId;
    const id = memoryPlanId ?? generateId();
    safeWrite(planKey(id), plan);
    safeWrite(ACTIVE_KEY, id);

    const index = readIndex();
    const existing = index[id];
    index[id] = {
      id,
      title: planTitle(plan),
      createdAt: existing?.createdAt ?? plan.metadata.generatedAt,
      updatedAt: new Date().toISOString(),
      riskCount: plan.risks.filter((r) => r.status !== "removed").length,
    };
    writeIndex(index);
    memoryPlanId = id;
  }

  memoryPlan = plan;
  notify();
}

export function getPlan(): AuditPlan | null {
  if (memoryPlan) return memoryPlan;
  if (typeof localStorage === "undefined") return null;

  const activeId = localStorage.getItem(ACTIVE_KEY);
  if (!activeId) {
    // Fall back to the legacy single-key shape (migration).
    const legacy = localStorage.getItem("audit-workbench-plan");
    if (legacy) {
      const r = safeRead<AuditPlan>(legacy, "audit-workbench-plan");
      if (r.ok) {
        memoryPlan = r.value;
        return r.value;
      }
    }
    return null;
  }

  const stored = localStorage.getItem(planKey(activeId));
  if (!stored) return null;
  const r = safeRead<AuditPlan>(stored, planKey(activeId));
  if (r.ok) {
    memoryPlan = r.value;
    return r.value;
  }
  return null;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ---------- multi-plan API ----------

export function listPlans(): PlanIndexEntry[] {
  const index = readIndex();
  return Object.values(index).sort((a, b) => (a.updatedAt > b.updatedAt ? -1 : 1));
}

export function loadPlan(id: string): AuditPlan | null {
  if (typeof localStorage === "undefined") return null;
  const stored = localStorage.getItem(planKey(id));
  if (!stored) return null;
  const r = safeRead<AuditPlan>(stored, planKey(id));
  if (!r.ok) return null;
  memoryPlan = r.value;
  memoryPlanId = id;
  safeWrite(ACTIVE_KEY, id);
  notify();
  return r.value;
}

export function deletePlan(id: string): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(planKey(id));
  localStorage.removeItem(undoKey(id));
  const index = readIndex();
  delete index[id];
  writeIndex(index);
  if (memoryPlanId === id) {
    memoryPlan = null;
    memoryPlanId = null;
    try {
      localStorage.removeItem(ACTIVE_KEY);
    } catch {
      /* ignore */
    }
  }
  notify();
}

export function duplicatePlan(id: string): AuditPlan | null {
  if (typeof localStorage === "undefined") return null;
  const stored = localStorage.getItem(planKey(id));
  if (!stored) return null;
  const r = safeRead<AuditPlan>(stored, planKey(id));
  if (!r.ok) return null;
  const now = new Date().toISOString();
  const copy: AuditPlan = {
    ...r.value,
    metadata: { ...r.value.metadata, generatedAt: now },
  };
  // Force a fresh id so the duplicate doesn't overwrite the source plan.
  memoryPlanId = null;
  setPlan(copy);
  return copy;
}

// ---------- undo / redo ----------

type UndoState = { past: AuditPlan[]; future: AuditPlan[] };
const undoState = new Map<string, UndoState>();

function getUndoState(id: string): UndoState {
  let s = undoState.get(id);
  if (!s) {
    if (typeof localStorage !== "undefined") {
      const stored = safeRead<UndoState>(localStorage.getItem(undoKey(id)), undoKey(id));
      s = stored.ok ? stored.value : { past: [], future: [] };
    } else {
      s = { past: [], future: [] };
    }
    undoState.set(id, s);
  }
  return s;
}

function persistUndoState(id: string): void {
  const s = undoState.get(id);
  if (!s) return;
  safeWrite(undoKey(id), s);
}

export function pushUndo(plan: AuditPlan, id: string = memoryPlanId ?? ""): void {
  if (!id) return;
  const s = getUndoState(id);
  s.past.push(plan);
  if (s.past.length > UNDO_CAPACITY) s.past.shift();
  s.future = [];
  persistUndoState(id);
}

export function undo(): AuditPlan | null {
  const id = memoryPlanId;
  if (!id) return null;
  const s = getUndoState(id);
  const previous = s.past.pop();
  if (!previous) return null;
  const current = memoryPlan;
  if (current) s.future.push(current);
  setPlan(previous);
  persistUndoState(id);
  return previous;
}

export function redo(): AuditPlan | null {
  const id = memoryPlanId;
  if (!id) return null;
  const s = getUndoState(id);
  const next = s.future.pop();
  if (!next) return null;
  const current = memoryPlan;
  if (current) s.past.push(current);
  setPlan(next);
  persistUndoState(id);
  return next;
}

export function canUndo(): boolean {
  const id = memoryPlanId;
  if (!id) return false;
  return getUndoState(id).past.length > 0;
}

export function canRedo(): boolean {
  const id = memoryPlanId;
  if (!id) return false;
  return getUndoState(id).future.length > 0;
}
