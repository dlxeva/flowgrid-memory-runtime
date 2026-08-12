export interface Decision {
  id: string;
  title: string;
  status: "confirmed" | "superseded";
  authority: "high" | "medium" | "low";
  rationale: string;
  reversalCondition: string;
  sourceIds: string[];
  supersededBy?: string;
}

export type CurrentActionStatus = "current" | "needs_reconciliation" | "not_defined";

export interface CurrentAction {
  status: CurrentActionStatus;
  action: string | null;
  sourceDecisionId: string | null;
  sourceIds: string[];
  blockedProposalIds: string[];
  reason: string;
}

export interface RuntimeSnapshotLike {
  projectSlug: string;
  frame: string;
  decisions: Decision[];
  proposals: Array<{
    id: string;
    status: "pending" | "applied";
    basedOn: string;
    title: string;
    reason: string;
    sourceIds: string[];
  }>;
  sources: Array<{
    id: string;
    kind: "conversation" | "evidence";
    summary: string;
    occurredAt: string;
  }>;
  auditEvents: Array<{
    id: string;
    action: "created" | "resumed" | "proposed" | "superseded";
    summary: string;
    occurredAt: string;
  }>;
  currentAction?: unknown;
}

export function compileCurrentAction(state: RuntimeSnapshotLike): CurrentAction;

export function isCurrentAction(value: unknown): value is CurrentAction;
