# Insight or noise?

| Noise | Insight |
|---|---|
| Promises can be tricky. | `Promise.all()` in the import job times out after about 30 items; use batches of 10 with `Promise.allSettled()`. |
| Be careful with validation errors. | `instanceof ZodError` is false for errors thrown by the core package because it bundles its own zod; check for an `issues` array. |
| The server is strict about requests. | Fastify rejects a body-less request with `content-type: application/json`; the client sets the header only with a body. |

```
- 2026-01-15 — Retrying the upload step duplicates rows, because the insert has no conflict target. Why: the job queue delivers at least once. Ref: src/jobs/upload.ts:48 (insertRows)
```

Not an insight: a description of what the code does, a replay of the conversation, generic advice
such as "write tests", anything the docs already say.
