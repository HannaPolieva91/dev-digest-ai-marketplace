---
name: onion-architecture
description: Onion (ports and adapters) layering for TypeScript backends. Use when adding or changing a route, service, repository, adapter or DI wiring, when asking "which layer does this go in?" or "can this route call X directly?", and when reviewing a backend diff for layering violations. Covers dependency direction and placement; framework, ORM and schema details live in their own skills.
---

# Onion architecture

**The one rule:** code depends only on layers closer to the centre. The centre knows nothing about
HTTP, the database, vendor SDKs, the file system or an LLM provider. Infrastructure plugs in from
outside through interfaces (ports) and is wired in one place, the composition root.

## First: read the repository's own rules

This skill describes roles, not paths. Before placing or judging code:

1. Read the architecture docs the repository has (`ARCHITECTURE.md`, `docs/architecture*`, ADRs,
   `CLAUDE.md` / `AGENTS.md`). They win over this skill.
2. Map each role below to the real folder by looking at one existing feature end to end.
3. If the repository deliberately uses another architecture, say so and stop applying this skill.

## Layers

| Layer | Typical files | May import | Must not import |
|---|---|---|---|
| Domain (centre) | entities, pure rules, contracts, port interfaces | other domain code, a schema library | web framework, ORM, SDKs, file system, `process.env` |
| Application | services, use cases | domain, ports, repository interfaces | ORM operators, tables, concrete adapters, request/reply objects |
| Infrastructure | adapters, repositories, db | domain types, ports, vendor SDKs, ORM | routes, services |
| Edge | routes, controllers, CLI, message handlers | its own service, request schemas, error types | ORM, tables, adapters, secrets |
| Composition root | container, `main`, app factory | everything | nothing imports it back |

## Where does this code go?

1. Parses input, validates, sets a status code → **edge**: schema, one service call, return.
2. A rule that is true whatever the transport or storage → **domain**, as a pure function.
3. Coordinates a use case → a **service** method.
4. Talks to an external system → an **adapter** behind a port, with a test double.
5. Reads or writes the database → a **repository**. If the data is multi-tenant, every query is
   scoped by the tenant key.
6. Needed by another module → expose it through the container or move the rule inwards. Do not
   import another module's internals.

## Rules with the most leverage

1. Routes never touch infrastructure.
2. Services use ports, not concrete adapters.
3. The domain does no I/O.
4. Only the composition root instantiates adapters.
5. Ports are shaped by the use case. No vendor types in a port.
6. Adapters translate vendor errors into application errors; only the edge knows HTTP codes.
7. A contract is defined once. If the repository keeps copies, change all of them together.

Good and bad code for each: [references/examples.md](references/examples.md).

## Reviewing a diff

`[severity] path:line — rule broken — why it matters — fix (target layer or file)`

- **critical**: a dependency points outwards in new code; the domain does I/O; a secret is read
  outside the secrets port; a tenant-scoped query has no tenant filter.
- **major**: a business rule in a route or repository; a module imports another module's internals;
  a vendor type leaks through a port; an adapter has no test double.
- **minor**: a file misplaced inside the right layer; a port named after a vendor.

Existing debt the diff only touches is a follow-up, not a blocker. If the repository has an import
linter (dependency-cruiser, eslint boundaries), it decides import direction; do not overrule it.
