---
name: skill-routing
description: Which engineering-paved-path skill to load for a task. For the sdd-engineering agents, when a task needs technology rules that the repository does not give.
user-invocable: false
---

# Skill routing

Load a skill with the `Skill` tool only when both are true:

1. the task goes into its topic, and the repository already uses that technology;
2. you need its rules for a decision you are about to make.

A small change usually needs none or one. Do not load a skill to confirm what the repository's own
docs or code already show. Repository rules win.

| The task decides about | Skill |
|---|---|
| layers, ports, services, dependency direction in a backend | `engineering-paved-path:onion-architecture` |
| Fastify routes, plugins, hooks, errors | `engineering-paved-path:fastify-best-practices` |
| Drizzle schema, queries, transactions, migrations | `engineering-paved-path:drizzle-orm-patterns` |
| PostgreSQL types, constraints, indexes | `engineering-paved-path:postgresql-table-design` |
| where client code goes and what it may import | `engineering-paved-path:frontend-architecture` |
| React components, hooks, state | `engineering-paved-path:react-best-practices` |
| Next.js route files, server and client boundary | `engineering-paved-path:next-best-practices` |
| Zod schemas at a trust boundary | `engineering-paved-path:zod` |
| hard types, compiler or project settings | `engineering-paved-path:typescript-expert` |
| input from outside, secrets, auth, files, URLs, prompts | `engineering-paved-path:security` |
| unit tests that touch time, network, randomness or shared state | `engineering-paved-path:unit-testing` |
| React component or hook tests | `engineering-paved-path:react-testing-library` |
| a user-facing surface that is still being designed | `engineering-paved-path:ux-review` |
| a diagram the document needs | `engineering-paved-path:mermaid-diagram` |

If a skill you need fails to load, say so in your report.
