# Good and bad examples

Illustrative code. Use the names and folders of the repository you are in.

## Rules leave the page

```tsx
// Bad: invisible to unit tests, copied by the next page
const open = (tasks ?? []).filter((t) => t.status !== 'done').sort((a, b) => b.priority - a.priority);

// Good: tasks/helpers.ts, tested without React
export function openByPriority(tasks: Task[]) {
  return tasks.filter((t) => t.status !== 'done').sort((a, b) => b.priority - a.priority);
}
```

## Server state goes through one client

```tsx
// Bad
useEffect(() => { fetch(`/api/tasks/${id}`).then((r) => r.json()).then(setTask); }, [id]);

// Good: the hook wraps the shared HTTP client
const { data: task, isLoading, error } = useTask(id);
```

## Container and presentation

```tsx
export function TaskPage({ id }: Props) {
  const { data, isLoading, error } = useTask(id);
  if (isLoading) return <TaskSkeleton />;
  if (error) return <TaskError error={error} />;
  return <TaskDetails task={data} comments={newestFirst(data.comments)} />;
}
```

`TaskDetails` takes props and returns markup. It does not fetch.

## Composition over flags

```tsx
// Bad
<Card showHeader headerTitle="…" showFooter footerAction="…" compact />

// Good
<Card><Card.Header>{title}</Card.Header>{body}</Card>
```

## Promotion

`routes/tasks/_components/PriorityBadge` is used by the tasks route only. When the reports route
needs it, move it to the shared components in the same change. Do not import it across routes.
