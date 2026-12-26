---
name: ux-review
description: UX and accessibility checklist for a feature request, a design or a draft spec, before any code. Use when writing or reviewing a spec with a user-facing surface (web UI, CLI or tool output, error messages) and for questions like "what did the design forget?" or "what will the user see when it fails?". Produces questions or proposed EARS requirements. Not for reviewing component code or visual taste.
---

# UX review — for specs and designs

Use this before code exists: on a request, a design or a draft spec. Every finding ends as one of:

- a **question** — the answer is the product owner's decision;
- a **proposal** — a concrete behaviour written as an EARS requirement
  (`AC-n`, `EC-n` or `NFR-n`).

Never as a vague wish ("make it more intuitive"). If you cannot say what the system shall do, it
is a question.

## How to run it

1. List every screen, panel, dialog and message in the design sources, and the user goal of each.
2. Walk the main flow step by step as the user: what they see, what they do, what happens next.
3. Go through the checklists below for each screen and step. Skip a line only when it cannot apply.
4. Check the design against what already exists in the app (its component library, existing pages
   and specs): a new pattern for something the app already solves is a finding.
5. Rank findings: **blocks the user** (cannot finish the task, loses data, wrong result) →
   **confuses the user** → **polish**. Report polish only if there is room.

## 1. States — every data view has all of them

| State | Ask |
|---|---|
| Empty (first use) | What does the user see before any data exists, and what is the one next step? |
| Empty (filtered / no results) | Is it clear the filter, not the system, caused it? Is there a way to clear it? |
| Loading | Skeleton or spinner? What if it takes 10 s or more? Can the user leave and come back? |
| Partial | Some items loaded, some failed: are the failed ones marked, and can they be retried? |
| Error | What failed, in user terms, and what can the user do now (retry, fix input, go elsewhere)? |
| Stale | Data older than the source (changed elsewhere, cache expired): is it marked, can it be refreshed? |
| Large | 1 item vs 1 000 items; a very long name or value; truncation and how to see all of it |
| No permission / not configured | Missing token, account not connected, service not configured: what is shown and where to fix it |

## 2. Flows

- **Entry and exit:** how the user gets here, and where they land after success, cancel and error.
- **Interruption:** closing the tab, navigating away or a crash in the middle of a run. Is work lost?
  Does a running job continue, and how does the user find its result later?
- **Repeat and race:** double click on submit, running the same action twice, two tabs on the same object.
- **Undo and destructive actions:** delete, overwrite or reset needs a confirmation that names the
  object, or an undo. Prefer undo for frequent actions and confirmation for rare, costly ones.
- **Long operations:** progress that means something (steps or counts, not just a spinner), the
  option to cancel, and a notification or clear place for the result.
- **Deep links:** can the user share or reload the URL of this state and get the same view?

## 3. Feedback and messages

- Every action gives visible feedback within about 100 ms (pressed state, spinner, optimistic update).
- Success is confirmed where the user is looking. A toast alone is not enough for something they need to act on.
- Error messages say **what happened, why (if known) and what to do**. No raw stack traces or HTTP codes.
  No secrets, tokens or full paths of the user's machine in messages.
- Numbers have units and context: time, cost, counts ("12 results, 3 failed").
- Wording matches the rest of the app. Same term for the same thing everywhere.

## 4. AI-specific UX

Only when the feature shows model output:

- **Provenance:** can the user tell what came from the model and what was computed by code?
  (This matches the spec's "Inputs and provenance".)
- **Evidence:** a claim links to the source it is about.
- **Control:** the user can accept, reject or edit model suggestions before they take effect. Nothing
  generated is applied silently.
- **Degraded mode:** the model is unavailable, slow or returns invalid output. What deterministic
  result is shown instead, and is the reason visible?
- **Cost and time:** a run that costs tokens or takes long says so before it starts, or shows it after.
- **Non-determinism:** re-running gives different results. Is that expected and explained, and is
  the earlier result kept?
- **Untrusted text:** User text, third-party content and model output are shown as text, never rendered as
  active HTML or links that trigger actions.

## 5. Accessibility — WCAG 2.2 AA

| Check | WCAG 2.2 |
|---|---|
| Everything works with the keyboard alone, in a logical order, with no keyboard trap | 2.1.1, 2.1.2, 2.4.3 |
| Focus is always visible and not hidden behind sticky headers, toasts or panels | 2.4.7, 2.4.11 |
| Text contrast at least 4.5:1 (3:1 for large text); icons, borders of inputs and focus rings at least 3:1 | 1.4.3, 1.4.11 |
| Colour is never the only signal (severity, status, added or removed): add an icon or text | 1.4.1 |
| Every input and icon-only button has an accessible name; form fields have visible labels | 1.1.1, 3.3.2, 4.1.2 |
| Errors are identified in text, next to the field, with a suggestion how to fix | 3.3.1, 3.3.3 |
| Status changes (run finished, saved, error) are announced to screen readers | 4.1.3 |
| Click targets at least 24×24 CSS px, or enough spacing | 2.5.8 |
| Drag-only actions (reorder, resize) have a click alternative | 2.5.7 |
| Content reflows at 320 px width and 200 % zoom without loss (code and diffs may scroll horizontally) | 1.4.10, 1.4.4 |
| Information already entered in the flow is not asked for again | 3.3.7 |
| Motion and auto-updating content (live logs, streaming) can be paused | 2.2.2 |

As an EARS requirement:
`NFR-n: The system shall let the user reach and operate every control of <screen> with the keyboard alone.`

## 6. Internationalisation

- If the project has i18n, all UI text goes through translation keys: flag strings that do not.
- Layout survives text 30–50 % longer than English.
- Dates, times, numbers and currency are formatted by locale. Relative time ("2 min ago") has the exact value on hover or focus.
- Plurals are real plurals ("1 file", "2 files"), not "file(s)".

## 7. Consistency with the app

- Reuse the existing component library and page patterns: tables,
  badges, empty states, toasts, command palette, wizards.
- Same action, same place and same name across pages.
- A new pattern needs a reason. If there is none, propose the existing one.

## Output format

```markdown
## UX review — <feature>
Sources: <designs and docs reviewed>

### Blocks the user
1. <finding> — where: <screen / step> — proposal: `EC-n: IF …, THEN the system shall …` | question: <…>

### Confuses the user
1. …

### Polish
1. …

### Accessibility
1. <finding> — WCAG <criterion> — proposal: `NFR-n: …`
```
