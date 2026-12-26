import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatTask, openTasks } from '../src/tasks.ts';

test('openTasks keeps only tasks that are not done', () => {
  const tasks = [
    { id: '1', title: 'Pay rent', done: true },
    { id: '2', title: 'Book flight', done: false },
  ];
  assert.deepEqual(openTasks(tasks).map((task) => task.id), ['2']);
});

test('formatTask shows the state, id and title', () => {
  assert.equal(formatTask({ id: '7', title: 'Call bank', done: false }), '[ ] 7 Call bank');
});
