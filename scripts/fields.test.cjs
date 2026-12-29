const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { groupGoals } = require('@/components/pages/earth/goal-groups');
const { habitWeek, parseDeadline } = require('@/components/pages/earth/planner');

const now = new Date(2026, 2, 9, 12);
const task = { type: 'task', importance: 'important', challenge: 'none' };

test('Field Notes shows today’s priority before pins, with each item in a single group', () => {
	const goals = [
		{ ...task, id: 'later', dueAt: parseDeadline('2026-03-10') },
		{ ...task, id: 'urgent', dueAt: parseDeadline('2026-03-08') },
		{ ...task, id: 'pin' },
		{ ...task, id: 'whenever' },
		{ ...task, id: 'first', dueAt: parseDeadline('2026-03-09') },
		{ ...task, id: 'today', dueAt: parseDeadline('2026-03-09') },
	];
	const groups = groupGoals(goals, ['pin'], 'first', now);
	assert.deepEqual(groups.map(([section, items]) => [section, items.map(item => item.id)]), [
		['Up first', ['first', 'pin']], ['Overdue', ['urgent']], ['Today', ['today']],
		['Upcoming', ['later']], ['Anytime', ['whenever']],
	]);
});

test('custom repeat check-ins keep their local day and future cycles stay in Upcoming', () => {
	const habit = {
		...task, type: 'habit', repeat: 'custom', daysOfWeek: ['monday', 'friday'],
		id: 'cycle', seriesId: 'series', createdAt: new Date(2026, 2, 4).toISOString(),
		scheduledFor: new Date(2026, 2, 13).toISOString(),
	};
	const history = [6, 9].map(day => ({ ...habit, id: String(day), completedAt: new Date(2026, 2, day, 10).toISOString() }));
	assert.deepEqual(habitWeek(habit, history, now).map(day => day.status),
		['before start', 'rest', 'rest', 'completed', 'rest', 'rest', 'completed']);
	assert.deepEqual(groupGoals([habit], ['cycle'], 'cycle', now), [['Upcoming', [habit]]]);
});
