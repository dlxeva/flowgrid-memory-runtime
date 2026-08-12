const CONFIRMED_DECISION_ID = /^D-\d+$/;
const NO_ACTIVE_FRAME = "no active handoff is recorded.";
const DECISION_PATTERN = /\bD-\d+\b/g;

/**
 * @typedef {object} CurrentAction
 * @property {"current"|"needs_reconciliation"|"not_defined"} status
 * @property {string | null} action
 * @property {string | null} sourceDecisionId
 * @property {string[]} sourceIds
 * @property {string[]} blockedProposalIds
 * @property {string} reason
 */

function toTrimmedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function hasString(value) {
  return typeof value === "string" && value.length > 0;
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function actionDecisionIdFromFrame(frame) {
  const matches = toTrimmedString(frame).match(DECISION_PATTERN);
  return matches && matches.length > 0 ? matches[0] : null;
}

function summarizeIds(items) {
  return items
    .map((item) => item.id)
    .filter((id) => typeof id === "string");
}

function notDefinedReason(frameText) {
  if (!frameText || frameText.toLowerCase() === NO_ACTIVE_FRAME) return "No active frame is currently available for execution.";
  return "No confirmed decision currently authorizes an executable current action.";
}

function createCurrentAction({
  status,
  action,
  sourceDecisionId,
  sourceIds = [],
  blockedProposalIds = [],
  reason,
}) {
  return {
    status,
    action: action ?? null,
    sourceDecisionId: sourceDecisionId ?? null,
    sourceIds,
    blockedProposalIds,
    reason,
  };
}

function isPotentialPendingProposal(proposal) {
  return proposal?.status === "pending";
}

export function compileCurrentAction(state) {
  const frameText = toTrimmedString(state?.frame);
  const normalizedFrameText = frameText.toLowerCase();
  const decisions = Array.isArray(state?.decisions) ? state.decisions : [];
  const proposals = Array.isArray(state?.proposals) ? state.proposals : [];
  const confirmedDecisions = decisions.filter((decision) => decision?.status === "confirmed");
  const pendingProposals = proposals.filter(isPotentialPendingProposal);
  const blockedProposalIds = summarizeIds(pendingProposals);

  const framePresent = frameText.length > 0 && normalizedFrameText !== NO_ACTIVE_FRAME;
  if (!framePresent || confirmedDecisions.length === 0) {
    return createCurrentAction({
      status: "not_defined",
      action: null,
      sourceDecisionId: null,
      sourceIds: [],
      blockedProposalIds,
      reason: notDefinedReason(frameText),
    });
  }

  if (confirmedDecisions.length !== 1) {
    return createCurrentAction({
      status: "needs_reconciliation",
      action: null,
      sourceDecisionId: null,
      sourceIds: [],
      blockedProposalIds,
      reason: `Expected exactly one confirmed decision, but found ${confirmedDecisions.length}.`,
    });
  }

  const activeDecision = confirmedDecisions[0];
  const frameDecisionId = actionDecisionIdFromFrame(frameText);
  if (!frameDecisionId) {
    return createCurrentAction({
      status: "needs_reconciliation",
      action: null,
      sourceDecisionId: null,
      sourceIds: [],
      blockedProposalIds,
      reason: `The frame does not cite the confirmed decision ${activeDecision.id}.`,
    });
  }

  const mismatchedActiveFrame = frameDecisionId && frameDecisionId !== activeDecision.id;
  const hasNonActivePendingProposal = pendingProposals.some((proposal) => proposal?.basedOn !== activeDecision.id);

  if (mismatchedActiveFrame) {
    const message = CONFIRMED_DECISION_ID.test(frameDecisionId) ? `The frame references ${frameDecisionId}, but ${activeDecision.id} is the only confirmed decision.` : "The frame does not align to the confirmed decision history.";
    return createCurrentAction({
      status: "needs_reconciliation",
      action: null,
      sourceDecisionId: null,
      sourceIds: [],
      blockedProposalIds,
      reason: message,
    });
  }

  if (hasNonActivePendingProposal) {
    const blockingProposalIds = summarizeIds(pendingProposals.filter((proposal) => proposal?.basedOn !== activeDecision.id));
    return createCurrentAction({
      status: "needs_reconciliation",
      action: null,
      sourceDecisionId: null,
      sourceIds: [],
      blockedProposalIds,
      reason: `Pending proposals based on non-active decisions were found: ${blockingProposalIds.join(", ")}.`,
    });
  }

  const reason = blockedProposalIds.length > 0
    ? `The active handoff still follows ${activeDecision.id}; pending revisions remain blocked.`
    : "The active handoff agrees with the sole confirmed judgment.";
  return createCurrentAction({
    status: "current",
    action: frameText,
    sourceDecisionId: activeDecision.id,
    sourceIds: isStringArray(activeDecision?.sourceIds) ? [...activeDecision.sourceIds] : [],
    blockedProposalIds,
    reason,
  });
}

export function isCurrentAction(value) {
  if (!value || typeof value !== "object") return false;
  const action = value;

  if (typeof action.status !== "string" || !["current", "needs_reconciliation", "not_defined"].includes(action.status)) return false;
  if (action.sourceDecisionId !== null && !hasString(action.sourceDecisionId)) return false;
  if (typeof action.reason !== "string") return false;
  if (!isStringArray(action.sourceIds)) return false;
  if (!isStringArray(action.blockedProposalIds)) return false;

  if (action.status === "current") {
    if (!hasString(action.action)) return false;
  } else if (action.action !== null) {
    return false;
  }

  return true;
}
