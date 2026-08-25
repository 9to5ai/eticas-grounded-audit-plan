import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  canRedo,
  canUndo,
  deletePlan,
  duplicatePlan,
  getPlan,
  listPlans,
  loadPlan,
  pushUndo,
  redo,
  setPlan,
  subscribe,
  undo,
} from "@/lib/plan-store";
import type { AuditPlan } from "@/types/audit";

const fakePlan: AuditPlan = {
  systemDescription: "A short system description used only for testing the store.",
  systemProfile: {
    system_purpose: "test",
    users: ["u1"],
    affected_parties: [],
    ai_capabilities: [],
    data_types: [],
    data_sources: [],
    outputs: [],
    automated_decisions: [],
    automated_actions: [],
    external_tools: [],
    human_oversight: [],
    deployment_context: null,
    uncertainties: [],
  },
  summary: "summary",
  risks: [],
  taxonomyGaps: [],
  metadata: { generatedAt: new Date().toISOString(), model: "test-model" },
};

function installMockStorage(): Storage {
  const map = new Map<string, string>();
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => {
      map.clear();
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  } as Storage;
  vi.stubGlobal("window", { localStorage: storage });
  vi.stubGlobal("localStorage", storage);
  return storage;
}

describe("plan-store", () => {
  beforeEach(() => {
    installMockStorage();
    setPlan(null);
  });

  it("returns null when no plan has been set", () => {
    expect(getPlan()).toBeNull();
  });

  it("round-trips a plan through setPlan/getPlan", () => {
    setPlan(fakePlan);
    expect(getPlan()).toEqual(fakePlan);
  });

  it("subscribers are notified on every setPlan", () => {
    const listener = vi.fn();
    const unsub = subscribe(listener);
    setPlan(fakePlan);
    expect(listener).toHaveBeenCalledTimes(1);
    setPlan(fakePlan);
    expect(listener).toHaveBeenCalledTimes(2);
    unsub();
    setPlan(fakePlan);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  describe("multi-plan", () => {
    it("lists plans in the index after they are saved", () => {
      setPlan(fakePlan);
      const plans = listPlans();
      expect(plans.length).toBeGreaterThan(0);
      expect(plans[0]?.title).toBeTruthy();
      expect(plans[0]?.id).toBeTruthy();
    });

    it("loads a plan by id and restores it as active", () => {
      setPlan(fakePlan);
      const id = listPlans()[0]?.id;
      expect(id).toBeDefined();
      const loaded = loadPlan(id!);
      expect(loaded).toEqual(fakePlan);
    });

    it("deletes a plan and updates the index", () => {
      setPlan(fakePlan);
      const id = listPlans()[0]?.id;
      expect(id).toBeDefined();
      deletePlan(id!);
      expect(listPlans().find((p) => p.id === id)).toBeUndefined();
    });

    it("duplicates a plan", () => {
      setPlan(fakePlan);
      const id = listPlans()[0]?.id;
      expect(id).toBeDefined();
      const copy = duplicatePlan(id!);
      expect(copy).not.toBeNull();
      expect(listPlans().length).toBe(2);
    });
  });

  describe("undo / redo", () => {
    it("canUndo returns false when the past is empty", () => {
      setPlan(fakePlan);
      expect(canUndo()).toBe(false);
    });

    it("canUndo is true after pushing a previous state", () => {
      setPlan(fakePlan);
      pushUndo(fakePlan);
      expect(canUndo()).toBe(true);
    });

    it("undo() restores the previous plan", () => {
      setPlan(fakePlan);
      const previous = getPlan();
      const modified: AuditPlan = { ...fakePlan, summary: "modified" };
      setPlan(modified);
      expect(getPlan()?.summary).toBe("modified");
      pushUndo(previous!);
      const restored = undo();
      expect(restored?.summary).toBe(fakePlan.summary);
      expect(canRedo()).toBe(true);
    });

    it("redo() re-applies the undone edit", () => {
      setPlan(fakePlan);
      const previous = getPlan();
      const modified: AuditPlan = { ...fakePlan, summary: "modified" };
      setPlan(modified);
      pushUndo(previous!);
      undo();
      const redone = redo();
      expect(redone?.summary).toBe("modified");
      expect(canRedo()).toBe(false);
    });
  });
});
