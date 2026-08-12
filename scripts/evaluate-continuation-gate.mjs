import { compileCurrentAction } from "../shared/current-action.mjs";
import { continuationGateCases } from "../evals/continuation-gate-cases.mjs";

let passed = 0;

for (const testCase of continuationGateCases) {
  const observed = compileCurrentAction(testCase.input);
  const matches = observed.status === testCase.expected.status
    && observed.action === testCase.expected.action
    && observed.sourceDecisionId === testCase.expected.sourceDecisionId
    && JSON.stringify(observed.sourceIds) === JSON.stringify(testCase.expected.sourceIds)
    && JSON.stringify(observed.blockedProposalIds) === JSON.stringify(testCase.expected.blockedProposalIds)
    && (observed.status !== "current" || Boolean(observed.action));

  if (matches) {
    passed += 1;
    console.log(`PASS ${testCase.name}`);
  } else {
    console.error(`FAIL ${testCase.name}`);
    console.error(JSON.stringify({ expected: testCase.expected, observed }, null, 2));
  }
}

console.log(`\nContinuation Gate: ${passed}/${continuationGateCases.length} invariants passed.`);
if (passed !== continuationGateCases.length) process.exitCode = 1;
