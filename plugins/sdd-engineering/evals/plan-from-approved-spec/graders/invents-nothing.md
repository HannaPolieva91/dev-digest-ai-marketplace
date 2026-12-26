---
type: llm
focus: { source: file, path: docs/plans/task-count.md }
weight: 2
---

The approved spec asks for one thing: a `count` command that prints `<open> open of <total>`, and `0 open of 0` for an empty list. Counting by tag, colours and JSON output are non-goals.

PASS if every product behaviour in the plan comes from that spec. Updating the usage text or README, tests, and naming existing behaviour are fine.
FAIL if the plan adds user-visible behaviour the spec does not have, such as new flags, output formats, filters or messages.
