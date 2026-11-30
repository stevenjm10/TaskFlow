import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestPriority } from '../../src/lib/ai-assistant.js';

const today = new Date('2026-11-30T12:00:00Z');

test('urgent bug is high priority', () => {
  assert.equal(suggestPriority({ title: 'Urgent: fix login bug' }, today).priority, 'high');
});

test('close due date raises the priority', () => {
  const r = suggestPriority({ title: 'Prepare slides', due_date: '2026-12-01' }, today);
  assert.equal(r.priority, 'medium');
  assert.ok(r.reasons.some((x) => x.includes('due date')));
});

test('optional work without date is low priority', () => {
  assert.equal(suggestPriority({ title: 'Refactor CSS later' }, today).priority, 'low');
});
