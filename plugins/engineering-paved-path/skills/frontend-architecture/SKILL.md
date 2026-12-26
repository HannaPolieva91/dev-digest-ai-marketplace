---
name: frontend-architecture
description: Where code goes in a React or Next.js client and what it may depend on. Use when creating, moving, splitting or reviewing a component, hook, helper, constant, style, type, data-fetching call or UI string, and for questions like "where should this live?", "should I split this component?", "helpers or lib?". Covers placement and boundaries only; React idioms, Next.js APIs and testing live in their own skills.
---

# Frontend architecture

Two principles drive every rule:

1. **Colocation.** Code lives as close as possible to where it is used. It moves up only when a
   second consumer appears.
2. **One-way dependencies.** `design system and contracts → lib → shared components → routes`.
   Lower layers never import higher ones.

## First: read the repository's own rules

Read the repository's architecture docs and `CLAUDE.md` / `AGENTS.md`, then open one existing
feature and note its real folders and naming. Existing conventions win over the names used here.

## Where does this go?

Stop at the first "yes":

1. **A route?** The framework's route file. Keep it thin: read params, call hooks, compose.
2. **User-facing text?** The translation files if the project has i18n; otherwise next to the
   component. Never returned from a helper.
3. **Talks to the server?** The one HTTP client module, wrapped by a data hook. Components never
   call `fetch` directly.
4. **A pure rule over domain data?** A pure function: one component → its `helpers`; one route →
   the route's `helpers`; two or more routes → `lib/<topic>`.
5. **A domain-free utility?** `lib/<verb-noun>`.
6. **A hook without server calls?** The folder of its only consumer, or a shared `hooks` folder
   once two sections need it.
7. **A component?** One parent → inside the parent's folder; one route → private to the route; two
   or more routes → shared components. Check the design system before creating a primitive.
8. **A constant or type?** The narrowest scope that covers its consumers. Server types are imported
   from the contract, never redefined.

## Three kinds of logic

| Kind | Example | Lives in | Tested with |
|---|---|---|---|
| Business | sort by priority, count blockers | pure function | plain unit test |
| Application | selection, URL state, subscriptions | hook | hook or component test |
| UI | markup, event wiring | component | component test |

`filter`, `sort` or `reduce` over domain data inside a page or hook body is a smell: extract a
named function and test it.

## Splitting components

Split when a component does two jobs, when a block owns state nobody else reads, when a block has a
name, when loading, empty, error and data are each a large branch, or when markup repeats. Do not
split by line count alone, or when the child would need six props that are only the parent's locals.
Examples: [references/examples.md](references/examples.md).

## Reviewing a diff

`[severity] path:line — rule broken — why it matters — where it should go`

- **critical**: a component calls the server directly; client code imports server-only code or a
  secret; a shared component imports from a route; a server contract is redefined.
- **major**: business logic inline in a page, component or hook; hard-coded UI text in a project
  with i18n; logic duplicated that already exists in `lib`; a component imported from an unrelated
  route's private folder.
- **minor**: a misplaced constant or style; a deep relative import where an alias exists; a new
  helper with logic and no test.

Flag what the diff changes. Existing issues it touches are follow-ups.
