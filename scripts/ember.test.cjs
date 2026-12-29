const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { nightShiftTapes, roostMemories, tapeDate, tapeLength } = require('@/components/pages/lair/companion/memories');

const watch = (n, fields = {}) => Object.freeze({
	id: String(n), date: '2026-01-0' + n, mode: 'timer', seconds: 300, goalIds: [], ...fields,
});

test('Roost recalls different real moments, preserving calendar days, durations and optional fields', () => {
	const history = Object.freeze([
		watch(6, { completedSteps: 3 }), watch(5, { mode: 'wall' }), watch(4, { pillars: ['scholar'] }),
		watch(3, { pillars: ['scholar'] }), watch(2), watch(1),
	]);
	const memories = roostMemories(history);
	assert.deepEqual(memories.map(item => item.record.id), ['6', '5', '4', '3']);
	assert.match(memories[0].line, /3 steps/);
	assert.match(memories[1].line, /wall/);
	assert.match(memories[2].line, /Scholar/);
	assert.equal(tapeLength(90), '1 min 30 sec');
	assert.equal(tapeLength(30), '30 sec');
	assert.equal(tapeLength(14.210999999999997), '14 sec');
	assert.equal(tapeLength(60.4), '1 min');
	assert.equal(tapeLength(0.25), '1 sec');
	assert.equal(tapeDate('2026-01-01'), 'Jan 1, 2026');
});

test('no invented watches, repeated lines or break records', () => {
	const empty = [watch(2, { seconds: 0 }), watch(1, { mode: 'break' })];
	assert.deepEqual(roostMemories(empty), []);
	assert.deepEqual(nightShiftTapes(empty, 20).reels, []);
	const repeated = Array.from({ length: 1024 }, (_, n) => watch(1, { id: String(n), mode: 'pomodoro' }));
	const memories = roostMemories(repeated);
	assert.equal(new Set(memories.map(item => item.line)).size, memories.length);
	assert.ok(memories.length <= 6);
	assert.deepEqual(roostMemories(repeated), memories);
});

test('Night Shift requires both focus and clearance and pairs the latest tape with the latest watch', () => {
	const history = Object.freeze([6, 5, 4, 3, 2, 1].map(n => watch(n)));
	for (const [milestone, count] of [[0.5, 0], [0.75, 3], [1, 3], [4, 4], [14, 5], [20, 6]]) {
		const { reels } = nightShiftTapes(history, milestone);
		assert.equal(reels.length, count);
		if (count) assert.equal(reels.at(-1).record, history[0]);
	}
	const one = nightShiftTapes(history.slice(0, 1), 14);
	assert.equal(one.reels.length, 1);
	assert.match(one.next, /focus session/);
	assert.match(nightShiftTapes(history, 1).next, /Milestone 4/);
	assert.equal(nightShiftTapes(history, 20).next, undefined);
});
