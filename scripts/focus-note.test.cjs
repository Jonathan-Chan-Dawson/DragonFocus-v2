const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { noteTargets, saveNextNote, NOTE_LIMIT } = require('@/features/focus/next-note');
const { productivity } = stores;
const timer = () => productivity.getState().pomodoro;
const goals = () => productivity.getState().goals;
const targets = () => noteTargets(timer().focusHistory[0], goals().incompleteTasks);
const task = title => goals().addGoal({ type: 'task', title });

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

test('a next-time note stays with the saved task across breaks, reloads and pin changes', () => {
	const later = task('Draft');
	const first = task('Outline');
	const other = task('Another');
	timer().startCountdown(1, 'pomodoro', [first.id, later.id]);
	timer().tick(60);
	timer().pinGoal(other.id);
	assert.deepEqual(targets().map(item => item.id), [first.id, later.id]);
	saveNextNote(goals(), first.id, '  Revisit chapter two  ');
	timer().startBreak('short');
	const save = JSON.parse(JSON.stringify(productivity.getState()));
	productivity.setState(productivity.persist.getOptions().merge(save, productivity.getInitialState()), true);
	timer().tick(300);
	assert.equal(timer().lastSessionReward.breakTaken, true);
	assert.equal(targets()[0].nextFocusNote, 'Revisit chapter two');
	assert.equal(goals().getGoal(other.id).nextFocusNote, undefined);
	assert.equal(JSON.stringify(timer()).includes('Revisit chapter two'), false);
	assert.equal(timer().earthHistory.sessions, 1);
	timer().startCountUp();
	timer().tick(10);
	timer().endSession(false);
	assert.equal(timer().earthHistory.sessions, 1);
	assert.equal(timer().lastSessionReward, undefined);
	assert.equal(goals().getGoal(first.id).nextFocusNote, 'Revisit chapter two');
});

test('only unfinished linked tasks receive notes, which can be revised or cleared', () => {
	const done = task('Finished');
	const removed = task('Removed');
	const open = task('In progress');
	const habit = goals().addGoal({ type: 'habit', title: 'Make tea' });
	timer().startCountUp('stopwatch', [done.id, removed.id, habit.id, open.id]);
	timer().tick(60);
	timer().endSession(true);
	goals().removeGoal(removed.id);
	goals().completeGoal(done.id);
	assert.deepEqual(targets(), [open]);
	saveNextNote(goals(), habit.id, 'Ignore me');
	assert.equal(goals().getGoal(habit.id).nextFocusNote, undefined);
	saveNextNote(goals(), open.id, 'x'.repeat(NOTE_LIMIT + 5));
	assert.equal(targets()[0].nextFocusNote.length, NOTE_LIMIT);
	saveNextNote(goals(), open.id, 'Changed');
	assert.equal(targets()[0].nextFocusNote, 'Changed');
	saveNextNote(goals(), open.id, '  ');
	assert.equal(targets()[0].nextFocusNote, undefined);
	timer().startCountUp('wall', []);
	timer().tick(60);
	timer().endSession(true);
	assert.deepEqual(targets(), []);
	productivity.getState().resetProductivity();
	assert.equal(timer().earthHistory, undefined);
});
