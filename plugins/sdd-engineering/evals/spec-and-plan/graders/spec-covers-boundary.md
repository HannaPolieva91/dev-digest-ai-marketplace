---
type: regex
pattern: '(exactly|equal|same instant|=)[\s\S]{0,160}(now|current)|(now|current)[\s\S]{0,160}(exactly|equal|strictly)'
flags: i
target: { source: file, path: specs/overdue-tasks.md }
---
