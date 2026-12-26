# Engineering Paved Path

Shared engineering skills for TypeScript products. Other plugins refer to them by namespaced name,
so a rule is written once. The skills give rules and examples; they do not run anything.

## Install

```bash
claude plugin marketplace add HannaPolieva91/dev-digest-ai-marketplace --scope project
claude plugin install engineering-paved-path@dev-digest-ai-marketplace --scope project
```

## Skills

| Skill | Use it for |
|---|---|
| `engineering-paved-path:onion-architecture` | Which backend layer code belongs to |
| `engineering-paved-path:frontend-architecture` | Where code goes in a React or Next.js client |
| `engineering-paved-path:react-best-practices` | Components, hooks and state |
| `engineering-paved-path:next-best-practices` | App Router conventions and server/client boundaries |
| `engineering-paved-path:fastify-best-practices` | Routes, plugins, hooks and errors in Fastify |
| `engineering-paved-path:drizzle-orm-patterns` | Schema, queries, transactions and migrations |
| `engineering-paved-path:postgresql-table-design` | Types, constraints and indexes |
| `engineering-paved-path:zod` | Schemas at a trust boundary |
| `engineering-paved-path:typescript-expert` | Types, compiler settings and project structure |
| `engineering-paved-path:unit-testing` | Unit tests that do not depend on time, network or order |
| `engineering-paved-path:react-testing-library` | Component and hook tests |
| `engineering-paved-path:security` | Input, secrets, authentication and authorisation |
| `engineering-paved-path:ux-review` | Missing states and accessibility before code exists |
| `engineering-paved-path:mermaid-diagram` | Diagrams in Markdown |

Rules in your repository's `CLAUDE.md` or `AGENTS.md` win over these skills.

## Permission to read the rule files

Some skills keep long rules in separate files. Claude Code asks before it reads them, because they are
outside your project. To allow only these files, add this to your settings:

```json
{ "permissions": { "allow": ["Read(~/.claude/plugins/cache/dev-digest-ai-marketplace/**)"] } }
```

## Owner and licence

Owner: [@HannaPolieva91](https://github.com/HannaPolieva91). MIT. Several skills are adapted from
other MIT projects, listed in
[THIRD_PARTY_NOTICES.md](https://github.com/HannaPolieva91/dev-digest-ai-marketplace/blob/main/THIRD_PARTY_NOTICES.md).
