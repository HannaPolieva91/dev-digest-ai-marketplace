export type Task = {
  id: string;
  title: string;
  done: boolean;
  /** ISO 8601 instant in UTC. Missing means no deadline. */
  dueAt?: string;
};

/** Tasks that are not done, in their original order. */
export function openTasks(tasks: Task[]): Task[] {
  return tasks.filter((task) => !task.done);
}

export function formatTask(task: Task): string {
  return `${task.done ? '[x]' : '[ ]'} ${task.id} ${task.title}`;
}
