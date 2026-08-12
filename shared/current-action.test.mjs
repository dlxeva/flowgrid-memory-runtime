import { describe, expect, it } from "vitest";
import { applyConversionEvidence, createDemoState, proposeKolRevision } from "../src/runtime";
import { compileCurrentAction } from "./current-action.mjs";

const baseDecision = {
  id: "D-001",
  title: "Current action example",
  status: "confirmed",
  authority: "high",
  rationale: "Decision with source evidence.",
  reversalCondition: "Collect additional evidence.",
  sourceIds: ["S-001"],
};

describe("shared current-action compiler", () => {
  it("derives current when there is one confirmed decision and a non-empty frame", () => {
    const state = createDemoState();
    const currentAction = compileCurrentAction(state);

    expect(currentAction).toMatchObject({
      status: "current",
      action: "Continue returning-player activation under D-001; do not start KOL-heavy promotion without qualifying conversion evidence.",
      sourceDecisionId: "D-001",
      blockedProposalIds: [],
      reason: "The active handoff agrees with the sole confirmed judgment.",
    });
  });

  it("keeps a pending proposal as blocked while staying on the active decision", () => {
    const state = proposeKolRevision(createDemoState());
    const currentAction = compileCurrentAction(state);

    expect(currentAction).toMatchObject({
      status: "current",
      action: "Continue returning-player activation under D-001; do not start KOL-heavy promotion without qualifying conversion evidence.",
      sourceDecisionId: "D-001",
      blockedProposalIds: ["P-001"],
      reason: "The active handoff still follows D-001; pending revisions remain blocked.",
    });
    expect(currentAction.blockedProposalIds).toContain("P-001");
  });

  it("advances current action after evidence applies a replacement", () => {
    const state = applyConversionEvidence(proposeKolRevision(createDemoState()));
    const currentAction = compileCurrentAction(state);

    expect(currentAction).toMatchObject({
      status: "current",
      action: "Run a measured KOL conversion campaign alongside reactivation under D-002.",
      sourceDecisionId: "D-002",
      blockedProposalIds: [],
    });
  });

  it("returns not_defined when no confirmed decision exists", () => {
    const actionless = { ...createDemoState(), frame: "No confirmed decisions yet.", decisions: [] };
    const currentAction = compileCurrentAction(actionless);

    expect(currentAction).toMatchObject({
      status: "not_defined",
      sourceDecisionId: null,
      action: null,
    });
  });

  it("returns needs_reconciliation when multiple confirmed decisions exist", () => {
    const state = createDemoState();
    const secondDecision = {
      ...baseDecision,
      id: "D-999",
      sourceIds: ["S-002"],
    };
    const currentAction = compileCurrentAction({ ...state, decisions: [...state.decisions, secondDecision] });

    expect(currentAction).toMatchObject({
      status: "needs_reconciliation",
      sourceDecisionId: null,
      action: null,
    });
  });

  it("returns needs_reconciliation when a pending proposal is based on a non-active decision", () => {
    const state = createDemoState();
    const pendingDifferentBase = {
      ...state,
      proposals: [
        {
          id: "P-200",
          title: "Shift focus to another channel",
          status: "pending",
          basedOn: "D-900",
          reason: "Need alternative plan.",
          sourceIds: ["S-007"],
        },
      ],
    };
    const currentAction = compileCurrentAction(pendingDifferentBase);

    expect(currentAction).toMatchObject({
      status: "needs_reconciliation",
      sourceDecisionId: null,
      action: null,
      blockedProposalIds: ["P-200"],
    });
  });

  it("returns needs_reconciliation when the frame points to a non-active superseded decision", () => {
    const state = {
      ...createDemoState(),
      frame: "D-099 is currently active.",
    };
    const currentAction = compileCurrentAction(state);

    expect(currentAction).toMatchObject({
      status: "needs_reconciliation",
      sourceDecisionId: null,
      action: null,
      reason: "The frame references D-099, but D-001 is the only confirmed decision.",
    });
  });

  it("returns needs_reconciliation when the frame does not cite its confirmed decision", () => {
    const state = {
      ...createDemoState(),
      frame: "Continue the launch plan.",
    };
    const currentAction = compileCurrentAction(state);

    expect(currentAction).toMatchObject({
      status: "needs_reconciliation",
      sourceDecisionId: null,
      action: null,
      reason: "The frame does not cite the confirmed decision D-001.",
    });
  });
});
