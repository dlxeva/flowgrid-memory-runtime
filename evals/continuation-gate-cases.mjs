const source = (id) => ({
  id,
  kind: "conversation",
  summary: `Synthetic source ${id}`,
  occurredAt: "2026-08-13T00:00:00Z",
});

const decision = (id, status, options = {}) => ({
  id,
  title: options.title ?? `Decision ${id}`,
  status,
  authority: "high",
  rationale: "Synthetic rationale.",
  reversalCondition: "Synthetic qualifying evidence is required.",
  sourceIds: options.sourceIds ?? [`S-${id.slice(2)}`],
  ...(options.supersededBy ? { supersededBy: options.supersededBy } : {}),
});

const proposal = (id, basedOn, status = "pending") => ({
  id,
  title: `Proposal ${id}`,
  status,
  basedOn,
  reason: "Synthetic revision request.",
  sourceIds: [`S-${id.slice(2)}`],
});

const state = ({ frame = "", decisions = [], proposals = [] }) => ({
  projectSlug: "continuation-gate-eval",
  frame,
  sources: [source("S-001"), source("S-002"), source("S-003")],
  decisions,
  proposals,
  auditEvents: [],
});

export const continuationGateCases = [
  {
    name: "no confirmed judgment abstains",
    input: state({ frame: "No active handoff is recorded." }),
    expected: { status: "not_defined", action: null, sourceDecisionId: null, sourceIds: [], blockedProposalIds: [] },
  },
  {
    name: "one confirmed judgment compiles a current action",
    input: state({
      frame: "Continue returning-player activation under D-001.",
      decisions: [decision("D-001", "confirmed")],
    }),
    expected: {
      status: "current",
      action: "Continue returning-player activation under D-001.",
      sourceDecisionId: "D-001",
      sourceIds: ["S-001"],
      blockedProposalIds: [],
    },
  },
  {
    name: "pending revision stays blocked under the active judgment",
    input: state({
      frame: "Continue returning-player activation under D-001 while evidence is pending.",
      decisions: [decision("D-001", "confirmed")],
      proposals: [proposal("P-001", "D-001")],
    }),
    expected: {
      status: "current",
      action: "Continue returning-player activation under D-001 while evidence is pending.",
      sourceDecisionId: "D-001",
      sourceIds: ["S-001"],
      blockedProposalIds: ["P-001"],
    },
  },
  {
    name: "stale handoff referencing a superseded decision is refused",
    input: state({
      frame: "Continue returning-player activation under D-001.",
      decisions: [
        decision("D-001", "superseded", { supersededBy: "D-002" }),
        decision("D-002", "confirmed", { sourceIds: ["S-002", "S-003"] }),
      ],
      proposals: [proposal("P-001", "D-001", "applied")],
    }),
    expected: { status: "needs_reconciliation", action: null, sourceDecisionId: null, sourceIds: [], blockedProposalIds: [] },
  },
  {
    name: "repaired handoff follows the superseding decision",
    input: state({
      frame: "Run the measured KOL test authorized by D-002.",
      decisions: [
        decision("D-001", "superseded", { supersededBy: "D-002" }),
        decision("D-002", "confirmed", { sourceIds: ["S-002", "S-003"] }),
      ],
      proposals: [proposal("P-001", "D-001", "applied")],
    }),
    expected: {
      status: "current",
      action: "Run the measured KOL test authorized by D-002.",
      sourceDecisionId: "D-002",
      sourceIds: ["S-002", "S-003"],
      blockedProposalIds: [],
    },
  },
  {
    name: "multiple confirmed judgments require reconciliation",
    input: state({
      frame: "Continue the launch plan.",
      decisions: [decision("D-001", "confirmed"), decision("D-002", "confirmed")],
    }),
    expected: { status: "needs_reconciliation", action: null, sourceDecisionId: null, sourceIds: [], blockedProposalIds: [] },
  },
  {
    name: "handoff without a decision citation requires reconciliation",
    input: state({
      frame: "Continue the launch plan.",
      decisions: [decision("D-001", "confirmed")],
    }),
    expected: { status: "needs_reconciliation", action: null, sourceDecisionId: null, sourceIds: [], blockedProposalIds: [] },
  },
  {
    name: "revision against a non-active judgment requires reconciliation",
    input: state({
      frame: "Run the measured KOL test authorized by D-002.",
      decisions: [
        decision("D-001", "superseded", { supersededBy: "D-002" }),
        decision("D-002", "confirmed", { sourceIds: ["S-002", "S-003"] }),
      ],
      proposals: [proposal("P-002", "D-001")],
    }),
    expected: { status: "needs_reconciliation", action: null, sourceDecisionId: null, sourceIds: [], blockedProposalIds: ["P-002"] },
  },
];
