const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { focusWeek, nextStep, focusTime, lights } = require('@/components/pages/earth/living/week');

test('a focus day counts sessions once even when several goals are linked', () => {
	const now = new Date(2026, 0, 3, 12);
	const days = focusWeek(now, 0, [
		{ date: '2026-01-03', seconds: 1200, goalIds: ['a', 'b'] },
		{ date: '2026-01-03', seconds: 300, goalIds: [] },
		{ date: '2025-12-27', seconds: 1800, goalIds: ['old'] },
	], [
		{ type: 'task', completedAt: now.toISOString() },
		{ type: 'habit', completedAt: now.toISOString() },
		{ type: 'special-habit', completedAt: now.toISOString() },
		{ type: 'task' },
	]);
	assert.equal(days[0].key, '2025-12-28');
	assert.equal(focusWeek(now, 1, [], [])[6].key, '2025-12-27');
	assert.equal(days[6].finished.length, 2);
	assert.equal(days[6].sessions.length, 2);
	assert.equal(focusTime(days[6].seconds), '25 min');
	assert.equal(days.filter(day => day.seconds > 0).length, 1);
});

test('next step stays actionable without auto-finishing a task', () => {
	const goal = { subgoals: [{ title: 'Outline', completedAt: 'done' }, { title: 'Diagram' }] };
	assert.equal(nextStep(goal), 'Next · Diagram');
	goal.subgoals[1].completedAt = 'done';
	assert.match(nextStep(goal), /Ready to finish/);
	assert.equal(nextStep({ subgoals: [] }), undefined);
	assert.equal(focusTime(3600), '1h');
	assert.equal(focusTime(3660), '1h 1m');
	assert.equal(focusTime(13), '13 sec');
});

test('each new landmark has a distinct threshold and stays inside the painting', () => {
	assert.equal(lights[0].at, 1);
	assert.ok(lights.every(({ x, y, at }, i) => x > 0 && x < 100 && y > 0 && y < 100 && (!i || at > lights[i - 1].at)));
});

test('a saved daily total contributes to the chart without fabricating a session', () => {
	const days = focusWeek(new Date(2026, 0, 3, 12), 0, [{ date: '2026-01-03', seconds: 11 }], [], { date: '2026-01-03', seconds: 11 });
	assert.equal(days[6].seconds, 22);
	assert.equal(days[6].priorSeconds, 11);
	assert.equal(days[6].sessions.length, 1);
});
