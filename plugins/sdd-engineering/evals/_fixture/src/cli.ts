import { readFileSync } from 'node:fs';
import { formatTask, openTasks, type Task } from './tasks.ts';

const [file, command = 'list'] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node src/cli.ts <file.json> [list|open]');
  process.exit(1);
}
const tasks: Task[] = JSON.parse(readFileSync(file, 'utf8'));
const selected = command === 'open' ? openTasks(tasks) : tasks;
for (const task of selected) console.log(formatTask(task));
