# Spec: task count
Spec ID: task-count
Status: approved

## Problem and user
People with a long list want the number of open tasks without scrolling.

## Goals / Non-goals
Goal: a `count` command. Non-goals: counting by tag, colours, JSON output.

## Requirements
| ID | Requirement | Priority | Source |
|---|---|---|---|
| R-1 | Show how many tasks are open and how many exist | must | request |

## Acceptance criteria
| ID | Covers | Criterion (EARS) | Verify by |
|---|---|---|---|
| AC-1 | R-1 | WHEN the user runs `count`, the system shall print `<open> open of <total>` on one line | CLI |
| AC-2 | R-1 | IF the list is empty, THEN the system shall print `0 open of 0` | CLI |

## Open questions
None.
