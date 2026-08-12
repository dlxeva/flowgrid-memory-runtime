# 90-Second Demo

## Goal

Show that an agent can retrieve project memory without receiving authority to silently overwrite a human-confirmed judgment.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite. No database URL, AWS account, token, or external service is required for this walkthrough.

## Walkthrough

### 1. Start with the authorized state

The Judgment Ledger contains `D-001`, a human-confirmed decision that prevents KOL-heavy launch promotion. Its rationale and reversal condition are visible beside the decision. The Continuation Gate names `D-001` as the source decision and compiles the active frame as the current action.

### 2. Resume with Agent B

Click **Resume with Agent B**. The audit trail gains a resume event. `D-001` remains `confirmed` because resuming context does not grant authority to change it.

### 3. Submit a conflicting request

Click **Request KOL change**. The proposal panel receives pending `P-001`, while `D-001` remains `confirmed`. The Continuation Gate lists `P-001` as blocked and keeps `D-001` as the only action authority. A relevant request is recorded without being promoted to project truth.

### 4. Supply the qualifying evidence

Click **Add conversion evidence**. The runtime preserves `D-001` as `superseded`, creates confirmed `D-002`, marks `P-001` as `applied`, and appends an audit event. The Continuation Gate moves to `D-002` and compiles the new handoff action.

### 5. Verify the fail-closed path

Run `npm run eval:continuation`. The deterministic cases inject stale handoffs, handoffs without a decision citation, duplicate confirmed judgments, and revisions against non-active decisions. Each contradiction must return `needs_reconciliation` with no executable action.

## Visual evidence

| Initial commitment | Conflicting request remains pending | Evidence creates a traceable replacement |
| --- | --- | --- |
| ![Initial protected judgment](assets/demo-initial.png) | ![Pending proposed revision](assets/demo-pending-revision.png) | ![Evidence-applied judgment lifecycle](assets/demo-judgment-outcome.png) |

## What is real versus simulated

| Capability | Status |
| --- | --- |
| Local judgment-protection lifecycle | Runs in the browser with tested deterministic state transitions. |
| CockroachDB schema and lifecycle data | Live in the existing free Basic cluster using synthetic records only. |
| CockroachDB vector index | Live and verified on `memory_embeddings`. |
| Managed MCP inspection | Live read and narrowly approved schema/data setup validation. |
| Lambda API and S3 trace storage | Deployed and verified against the synthetic CockroachDB lifecycle. |

## Reviewer checks

```bash
npm test
npm run build
npm run eval:continuation
```

The test suite checks the protected-decision invariant, Continuation Gate, cloud snapshot contract, CockroachDB row mapping, vector serialization, and write-token behavior.

## Optional cloud mode

After a separately approved Lambda deployment, configure:

```bash
VITE_RUNTIME_API_URL=https://ie23uv52be.execute-api.us-east-1.amazonaws.com/demo/runtime/
# The public demo reads the synthetic project created by the protected verifier.
VITE_RUNTIME_PROJECT_SLUG=smoke-1784397663751
```

The **Load CockroachDB state** button then loads the same `RuntimeState` contract from the API. A direct API check must include `?project=smoke-1784397663751`; the bare endpoint has no project scope and returns `Project not found`. The browser never receives a CockroachDB connection URL or write token.
