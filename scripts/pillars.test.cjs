const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { reviewPillars } = require('@/components/pages/earth/living/pillars');
const { focusWeek } = require('@/components/pages/earth/living/week');
const { productivity } = stores;
const timer = () => productivity.getState().pomodoro;
const goals = () => productivity.getState().goals;
const review = () => reviewPillars(focusWeek(new Date(), 0, timer().focusHistory, []), []);
beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

test('split session time once, preserve original pillars after deletion and reload', () => {
	const read = goals().addGoal({ title: 'Read', type: 'task', category: 'education' });
	const walk = goals().addGoal({ title: 'Walk', type: 'task', category: 'fitness' });
	timer().startCountdown(5, 'pomodoro', [read.id, walk.id, read.id], 'personal');
	timer().tick(50);
	goals().removeGoal(read.id);
	goals().removeGoal(walk.id);
	const save = JSON.parse(JSON.stringify(productivity.getState()));
	productivity.setState(productivity.persist.getOptions().merge(save, productivity.getInitialState()), true);
	timer().tick(250);
	const { rows, unassigned, shared } = review();
	assert.equal(shared, true);
	assert.equal(unassigned, 0);
	assert.deepEqual(rows.map(row => row.seconds), [0, 150, 150, 0, 0]);
});

test('open focus can go to a chosen pillar without forcing a task or counting breaks', () => {
	timer().startCountUp('stopwatch', [], 'fellowship');
	timer().tick(75);
	timer().endSession(true);
	timer().startCountdown(1, 'timer', [], 'athlete');
	timer().tick(60);
	timer().startBreak('short');
	timer().tick(300);
	timer().startCountdown(1, 'timer', []);
	timer().tick(60);
	const { rows, unassigned } = review();
	assert.equal(unassigned, 60);
	assert.deepEqual(rows.map(row => row.seconds), [0, 0, 60, 0, 75]);
});

test('legacy goal links, prior totals and deleted items preserve the exact weekly total', () => {
	const date = '2026-08-18';
	const sessions = [{ date, goalIds: ['a', 'missing'], seconds: 61 }, { date, goalIds: [], seconds: 12 }];
	const goals = [{ type: 'habit', id: 'a', archetype: 'personal', completedAt: date + 'T10:00:00' }];
	const days = focusWeek(new Date(date + 'T12:00:00'), 0, sessions, goals, { date, seconds: 20 });
	const { rows, unassigned } = reviewPillars(days, goals);
	assert.equal(rows[0].seconds, 30.5);
	assert.equal(rows[0].completed, 1);
	assert.equal(unassigned + rows.reduce((sum, row) => sum + row.seconds, 0), 93);
});
