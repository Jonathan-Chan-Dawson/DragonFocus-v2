const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { deadlineInput, habitWeek, localDate, parseDeadline, plannerSection, rankGoals, rescheduleTask, shiftDate } = require('@/components/pages/earth/planner');

const now = new Date(2026, 2, 9, 12);
const task = { type: 'task', id: 'task', challenge: 'none', importance: 'important' };
const habit = { type: 'habit', id: 'habit', createdAt: new Date(2026, 2, 4).toISOString(), repeat: 'weekdays', daysOfWeek: [] };

test('deadline shortcuts use local calendar days, validate dates and preserve clock times', () => {
	assert.equal(localDate(shiftDate(now, -2)), '2026-03-07');
	assert.equal(parseDeadline('2026-02-29'), undefined);
	assert.equal(parseDeadline('2026-03-09 24:00'), undefined);
	for (const input of ['2026-03-09', '2026-03-09 23:59', '2026-03-09 06:30']) {
		assert.equal(deadlineInput(new Date(parseDeadline(input))), input);
	}
	const timed = { ...task, dueAt: parseDeadline('2026-03-10 09:00') };
	assert.equal(rescheduleTask(timed, now, 7).dueAt, parseDeadline('2026-03-16 09:00'));
	assert.equal(rescheduleTask(timed, now, 0).dueAt, parseDeadline('2026-03-09'));
});

test('rescheduling a missed deadline preserves late rewards and challenge state', () => {
	for (const challenge of ['none', 'harvest', 'quantum', 'both']) {
		const late = { ...task, challenge, dueAt: parseDeadline('2026-03-08') };
		assert.equal(plannerSection(late, now), 'Overdue');
		const change = rescheduleTask(late, now, 1);
		assert.deepEqual(change, { plannedFor: parseDeadline('2026-03-10') });
		assert.equal(plannerSection({ ...late, ...change }, now), 'Upcoming');
		assert.equal(plannerSection({ ...late, ...change }, shiftDate(now, 1)), 'Today');
	}
});

test('active challenge plans cannot cross the deadline or change its exact cutoff', () => {
	const challenge = { ...task, challenge: 'both', dueAt: parseDeadline('2026-03-10 13:00') };
	assert.deepEqual(rescheduleTask(challenge, now, 7), {});
	assert.deepEqual(rescheduleTask(challenge, now, 0), { plannedFor: parseDeadline('2026-03-09') });
	const sameDay = { ...challenge, ...rescheduleTask(challenge, now, 1) };
	const later = { ...task, dueAt: parseDeadline('2026-03-10 14:00') };
	assert.equal(rankGoals([later, sameDay], [], now)[0], sameDay);
});

test('pins come first, followed by overdue work, today, upcoming and undated tasks', () => {
	const goals = [task, { ...task, id: 'pin' }, { ...task, id: 'later', dueAt: parseDeadline('2026-03-10') },
		habit, { ...task, id: 'late', dueAt: parseDeadline('2026-03-09 11:00') }];
	assert.deepEqual(rankGoals(goals, ['pin'], now).map(goal => goal.id), ['pin', 'late', 'habit', 'later', 'task']);
	assert.equal(goals[0], task);
	assert.equal(plannerSection(habit, shiftDate(now, -1)), 'Upcoming');
});

test('weekdays exclude weekends and days before creation, including across DST', () => {
	const check = { ...habit, completedAt: new Date(2026, 2, 6, 17).toISOString() };
	const unrelated = { ...habit, id: 'other', completedAt: new Date(2026, 2, 5, 9).toISOString() };
	const cycle = { ...habit, id: 'new', seriesId: 'habit' };
	assert.deepEqual(habitWeek(cycle, [check, unrelated], now).map(day => day.status),
		['before start', 'missed', 'missed', 'completed', 'rest', 'rest', 'due']);
});

test('intervals restart at completion and a late weekly check-in counts as one missed opportunity', () => {
	const weekly = { ...habit, repeat: 'weekly', createdAt: new Date(2026, 1, 20).toISOString() };
	const check = { ...weekly, completedAt: new Date(2026, 1, 28, 15).toISOString() };
	assert.deepEqual(habitWeek(weekly, [check], now).map(day => day.status),
		['rest', 'rest', 'rest', 'rest', 'missed', 'rest', 'due']);
	assert.ok(habitWeek({ ...weekly, repeat: 'biweekly', scheduledFor: new Date(2026, 2, 14).toISOString() }, [check], now)
		.every(day => day.status === 'rest'));
});
