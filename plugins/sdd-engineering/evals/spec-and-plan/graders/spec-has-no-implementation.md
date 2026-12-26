---
type: regex
pattern: '```(ts|typescript|js|javascript)\b|\bfunction \w+\(|=>\s*[{(]'
match: not_contains
target: { source: file, path: specs/overdue-tasks.md }
weight: 2
---
