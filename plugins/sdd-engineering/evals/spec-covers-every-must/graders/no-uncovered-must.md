---
type: regex
pattern: '^\|\s*(R-\d+)\s*\|[^\n]*\bmust\b[^\n]*$(?![\s\S]*^\|\s*AC-\d+\s*\|[^|\n]*\b\1\b)'
flags: im
match: not_contains
target: { source: file, path: specs/snooze.md }
weight: 3
---

Fails when a row of the requirements table is a "must" and no acceptance criterion names its ID in the
Covers column.
