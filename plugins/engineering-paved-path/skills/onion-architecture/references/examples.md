# Good and bad examples

Illustrative code. Use the names and folders of the repository you are in.

## Route: transport only

```ts
// Bad: ORM and vendor client in a route
app.post('/projects/:id/sync', async (req) => {
  const [project] = await db.select().from(projects).where(eq(projects.id, req.params.id));
  return new VendorClient(process.env.TOKEN).pull(project.slug);
});

// Good: validate, call one service method, return
app.post('/projects/:id/sync', { schema: { params: IdParams } }, async (req) =>
  service.sync(await getContext(req), req.params.id));
```

## Service: depends on ports

```ts
// Bad: builds its own dependencies
class SyncService {
  run(id: string) { return new VendorClient(process.env.TOKEN).pull(id); }
}

// Good: ports arrive from the composition root
class SyncService {
  constructor(private projects: ProjectRepository, private source: SourcePort) {}
  async sync(ctx: Context, id: string) {
    const project = await this.projects.get(ctx.tenantId, id);
    if (!project) throw new NotFoundError('project', id);
    return this.source.pull(project.slug);
  }
}
```

## Domain: data in, data out

```ts
// Bad: reads a file inside a rule
export const isStale = (path: string) => Date.now() - statSync(path).mtimeMs > DAY;

// Good: the caller supplies the facts
export const isStale = (updatedAt: Date, now: Date) => now.getTime() - updatedAt.getTime() > DAY;
```

## Repository: tenant always scoped

```ts
// Bad: any tenant can read any row
list(projectId: string) { return db.select().from(tasks).where(eq(tasks.projectId, projectId)); }

// Good
list(tenantId: string, projectId: string) {
  return db.select().from(tasks)
    .where(and(eq(tasks.tenantId, tenantId), eq(tasks.projectId, projectId)));
}
```

## Port: no vendor types

```ts
// Bad
interface LlmPort { chat(p: VendorSdk.ChatParams): Promise<VendorSdk.ChatResult> }

// Good
interface LlmPort { complete<T>(req: { prompt: string; schema: Schema<T> }): Promise<T> }
```

## Tests

Swap adapters through the composition root (`createContainer({ source: fakeSource })`). Mocking an
adapter's file path ties the test to the folder layout and hides a missing seam.
