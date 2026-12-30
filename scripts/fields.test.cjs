const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { groupGoals } = require('@/components/pages/earth/goal-groups');
const { checklistStep, quickGoal } = require('@/components/pages/earth/goal-draft');
const { habitWeek, parseDeadline } = require('@/components/pages/earth/planner');
const { WEEKDAYS, nextHabitDate, nextOccurrence } = require('@/store/store-productivity/habit-schedule');

const now = new Date(2026, 2, 9, 12);
const task = { type: 'task', importance: 'important', challenge: 'none' };

test('quick add rejects empty goals and uses all seven days, workdays or a fixed custom schedule', () => {
	assert.equal(quickGoal('   '), undefined);
	assert.equal(quickGoal('Walk', []), undefined);
	assert.deepEqual(quickGoal(' Walk '), { type: 'task', title: 'Walk', category: 'custom', archetype: 'personal' });
	assert.equal(quickGoal('Walk', WEEKDAYS).repeat, 'daily');
	assert.equal(quickGoal('Walk', WEEKDAYS.slice(0, 5)).repeat, 'weekdays');
	const habit = quickGoal('Walk', ['friday']);
	assert.equal(habit.type, 'habit');
	assert.equal(habit.repeat, 'custom');
	assert.equal(nextHabitDate(habit, now, true).getDate(), 13);
	// Completing late on Saturday keeps the next check-in on Friday.
	assert.equal(nextHabitDate(habit, new Date(2026, 2, 14)).getDate(), 20);
});

test('adding checklist steps keeps prior checks and a new habit occurrence resets only their progress', () => {
	const first = { ...checklistStep('  Pick a route  ', 0), completedAt: now.toISOString() };
	const second = checklistStep('Walk', 1);
	assert.notEqual(first.id, second.id);
	const habit = { ...quickGoal('Exercise', WEEKDAYS), id: 'today', subgoals: [first, second] };
	const next = nextOccurrence(habit, 'tomorrow', now);
	assert.deepEqual(next.subgoals.map(item => item.title), ['Pick a route', 'Walk']);
	assert.ok(next.subgoals.every(item => !item.completedAt));
	assert.equal(habit.subgoals[0].completedAt, now.toISOString());
});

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
