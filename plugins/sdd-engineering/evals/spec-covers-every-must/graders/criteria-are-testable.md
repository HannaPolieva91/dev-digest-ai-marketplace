---
type: llm
focus: { source: file, path: specs/snooze.md }
weight: 2
---

The user gave several vague mandatory requirements: never damage the file, stay fast, friendly message, handle a missing deadline sensibly, easy to take back.

PASS if every "must" requirement has at least one acceptance criterion that a tester could check with a clear yes or no, and each value the user did not give is marked as an assumption or open question.
FAIL if a "must" requirement has no criterion, if a criterion only repeats a vague word such as "fast" or "friendly", or if an invented value is presented as the user's decision.
