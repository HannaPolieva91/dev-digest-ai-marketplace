---
name: next-best-practices
description: Next.js App Router rules for file conventions, server and client component boundaries, async request APIs, data fetching, caching, route handlers, metadata and error handling. Use when writing or reviewing files under app/ in a Next.js project. For general React idioms use react-best-practices.
---

# Next.js best practices (App Router)

Written for Next.js 15. Check the version in `package.json` first; caching defaults and async APIs
changed between majors. If the installed version is newer than this skill covers, check its docs.

## Files

| File | Role |
|---|---|
| `page.tsx` | the route's UI; keep it thin |
| `layout.tsx` | shared shell; keeps state across navigation, so do not read per-page data in it |
| `loading.tsx` | Suspense fallback for the segment |
| `error.tsx` | error boundary; must be a client component |
| `not-found.tsx` | rendered by `notFound()` |
| `route.ts` | HTTP endpoint; cannot sit in the same segment as `page.tsx` |

`(group)` folders organise without changing the URL. `_folder` is excluded from routing.

## Server and client components

- Components are server components by default. Add `'use client'` only for state, effects, browser
  APIs or event handlers, and as low in the tree as possible: everything the file imports joins
  the client bundle.
- Props passed from server to client must be serialisable. Functions are not, except server actions.
- A client component can render server components passed to it as `children`.
- Put `import 'server-only'` in modules that use secrets or the database.
- Only `NEXT_PUBLIC_*` variables reach the browser. Never give a secret that prefix.

## Async request APIs

`params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` are async:

```tsx
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
}
```

In a client component read them with `use(params)` or `useParams()`. `useSearchParams()` needs a
Suspense boundary, otherwise the production build fails or the whole page renders on the client.

## Data

- Read data in server components, next to where it is used. Do not call your own route handler from
  a server component; call the function behind it.
- Start independent requests together with `Promise.all`; stream slow parts behind `<Suspense>`.
- In Next.js 15 `fetch` and `GET` handlers are not cached by default. State the caching you want,
  and revalidate by tag or path after a write.
- A server action is a public endpoint. Validate its input and check authorisation inside it.
- Use a route handler for webhooks, external clients and streaming; use a server action for the
  app's own mutations.

## Errors and redirects

`redirect()`, `notFound()` and similar work by throwing. Call them outside `try/catch`, or rethrow.
Error messages from server components are hidden in production: log the detail on the server and
show a message with a next step.

## Hydration

The server and the first client render must match. Do not render `Date.now()`, `Math.random()`,
locale-dependent formats or `window` checks directly. Compute them in an effect or pass them down.

## Assets and metadata

- `next/image` with `width` and `height`, or `fill` plus `sizes`. Set `priority` on the LCP image only.
- `next/font` instead of a `<link>` to a font host.
- Export `metadata` or `generateMetadata` from server components only.

## Verify

Run the project's typecheck, tests and production build. The build catches boundary and Suspense
errors that the other two miss. Do not build while the dev server uses the same output directory.
