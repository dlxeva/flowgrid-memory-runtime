import { describe, expect, it } from "vitest";
import { DEFAULT_RUNTIME_PROJECT_SLUG, parseRuntimeSnapshot, resolveRuntimeProjectSlug } from "./cloud-runtime";

const snapshot = {
  projectSlug: "hackathon-demo",
  frame: "D-002 is confirmed.",
  sources: [{ id: "S-001", kind: "conversation", summary: "Owner confirmation", occurredAt: "2026-07-18T09:00:00Z" }],
  decisions: [{ id: "D-002", title: "Scoped KOL test", status: "confirmed", authority: "high", rationale: "Evidence met threshold.", reversalCondition: "Recheck after cohort.", sourceIds: ["S-001"] }],
  proposals: [],
  auditEvents: [{ id: "A-001", action: "created", summary: "D-002 confirmed", occurredAt: "2026-07-18T09:00:00Z" }],
};

describe("cloud runtime contract", () => {
  it("accepts the runtime snapshot shared by Lambda and the browser", () => {
    const parsed = parseRuntimeSnapshot(snapshot);
    expect(parsed).toMatchObject({
      projectSlug: "hackathon-demo",
      frame: "D-002 is confirmed.",
    });
    expect(parsed.currentAction).toMatchObject({
      status: "current",
      sourceDecisionId: "D-002",
      action: "D-002 is confirmed.",
      blockedProposalIds: [],
    });
  });

  it("rejects an incomplete cloud response", () => {
    expect(() => parseRuntimeSnapshot({ frame: "missing lifecycle state" })).toThrow("invalid snapshot");
  });

  it("validates a provided currentAction shape", () => {
    expect(() => parseRuntimeSnapshot({
      ...snapshot,
      currentAction: {
        status: "current",
        action: null,
        sourceDecisionId: null,
        sourceIds: [],
        blockedProposalIds: [],
      },
    })).toThrow("invalid current action");
  });

  it("recompiles the gate instead of trusting a semantically stale remote action", () => {
    const parsed = parseRuntimeSnapshot({
      ...snapshot,
      currentAction: {
        status: "current",
        action: "Follow D-999.",
        sourceDecisionId: "D-999",
        sourceIds: [],
        blockedProposalIds: [],
        reason: "Stale server output.",
      },
    });

    expect(parsed.currentAction).toMatchObject({
      status: "current",
      sourceDecisionId: "D-002",
      action: "D-002 is confirmed.",
    });
  });

  it("uses the same deployed project by default while allowing an explicit demo override", () => {
    expect(DEFAULT_RUNTIME_PROJECT_SLUG).toBe("demo-launch");
    expect(resolveRuntimeProjectSlug()).toBe("demo-launch");
    expect(resolveRuntimeProjectSlug("  reviewer-demo  ")).toBe("reviewer-demo");
  });
});
