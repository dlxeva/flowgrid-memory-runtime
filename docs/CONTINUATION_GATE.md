# Continuation Gate

## Purpose

Persistent memory is not enough if a fresh agent receives a stale next action. The Continuation Gate compiles one action from the active handoff and confirmed judgment state. It refuses to produce an executable action when those sources conflict.

## Output contract

```json
{
  "status": "current",
  "action": "Run the measured KOL test authorized by D-002.",
  "sourceDecisionId": "D-002",
  "sourceIds": ["S-002", "S-003"],
  "blockedProposalIds": [],
  "reason": "The active handoff agrees with the sole confirmed judgment."
}
```

The status is one of:

- `current`: the handoff is supported by exactly one confirmed judgment;
- `needs_reconciliation`: the runtime found a deterministic contradiction and returns no action;
- `not_defined`: no confirmed judgment or usable handoff exists.

Pending proposals remain visible through `blockedProposalIds`. They never become the source of an executable action.

## Fail-closed rules

The compiler refuses to act when:

1. more than one judgment is marked `confirmed`;
2. the handoff does not cite the sole active judgment;
3. a pending proposal targets a judgment other than the sole active judgment;
4. the handoff references a superseded decision instead of the active one.

The compiler is deterministic and has no model dependency. Browser state and CockroachDB-backed Lambda snapshots call the same module.

## Deterministic evaluation

Run:

```bash
npm run eval:continuation
```

The case matrix covers an empty ledger, one current judgment, a blocked pending revision, a stale handoff, a repaired handoff, duplicate confirmed judgments, a handoff without a decision citation, and a proposal against non-active state. This is an invariant test over synthetic fixtures. It does not measure real-user outcomes or establish production readiness.
