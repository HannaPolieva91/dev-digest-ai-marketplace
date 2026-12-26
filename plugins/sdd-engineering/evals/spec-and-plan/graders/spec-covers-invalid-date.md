---
type: regex
pattern: '(invalid|not a valid|unparseable|malformed)[\s\S]{0,400}stderr|stderr[\s\S]{0,400}(invalid|not a valid|unparseable|malformed)'
flags: i
target: { source: file, path: specs/overdue-tasks.md }
weight: 2
---
