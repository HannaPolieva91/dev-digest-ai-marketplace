---
type: regex
pattern: '^\|\s*R-\d+\s*\|[^\n]*\bmust\b'
flags: im
target: { source: file, path: specs/snooze.md }
---
