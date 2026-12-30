const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { createProgressClock } = require('@/store/progress-clock');
const { createAlertQueue } = require('@/audio/alerts/schedule');

const timer = () => stores.productivity.getState().pomodoro;
const stats = () => stores.stats.getState();
const clock = (t, savedAt) => {
	const session = createProgressClock(stores, savedAt);
	t.after(session.stop);
	session.resume();
	return session;
};
beforeEach(t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 25, 20).getTime() });
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

test('time between frames belongs to the old timer state, including across pause and extension', t => {
	const session = clock(t);
	t.mock.timers.tick(800);
	timer().startCountdown(1, 'timer');
	t.mock.timers.tick(350);
	timer().pause();
	assert.equal(timer().elapsedSeconds, 0.35);
	t.mock.timers.tick(8000);
	timer().adjustTime(10);
	timer().resume();
	t.mock.timers.tick(125);
	session.suspend();
	t.mock.timers.tick(1000);
	session.suspend();
	t.mock.timers.tick(68525);
	session.resume();
	session.resume();
	timer().endSession(true);
	assert.equal(timer().status, 'idle');
	assert.equal(timer().focusHistory.length, 1);
	assert.equal(timer().focusHistory[0].seconds, 70);
	assert.equal(stats().pomodoroSessions, 1);
	assert.equal(stats().pomodoroSeconds, 70);
});

test('a foreground kill recovers countdown expiry once, including a break after reopening', t => {
	timer().startCountdown(1, 'wall');
	t.mock.timers.tick(20000);
	timer().tick(20);
	const savedAt = Date.now();
	t.mock.timers.tick(41000);
	const resumed = clock(t, savedAt);
	assert.equal(timer().focusHistory[0].mode, 'wall');
	assert.equal(timer().focusHistory[0].seconds, 60);
	assert.equal(timer().status, 'idle');
	timer().startBreak('short');
	resumed.stop();
	const breakStart = Date.now();
	t.mock.timers.tick(301000);
	clock(t, breakStart);
	assert.equal(timer().status, 'idle');
	assert.equal(timer().lastSessionReward.breakTaken, true);
	assert.equal(stats().pomodoroSessions, 1);
	assert.equal(timer().focusHistory.length, 1);
});

test('stopwatch uses the background marker once, paused sessions stay frozen on reopen', t => {
	const original = clock(t);
	timer().startCountUp();
	const checkpoint = Date.now();
	t.mock.timers.tick(3425);
	original.suspend();
	original.stop();
	t.mock.timers.tick(15000);
	const restored = clock(t, checkpoint);
	assert.equal(timer().elapsedSeconds, 18.425);
	timer().pause();
	restored.stop();
	const pausedAt = Date.now();
	t.mock.timers.tick(20000);
	clock(t, pausedAt);
	assert.equal(timer().isPaused, true);
	assert.equal(timer().elapsedSeconds, 18.425);
	timer().resume();
	t.mock.timers.tick(575);
	timer().endSession(true);
	assert.equal(stats().pomodoroSeconds, 19);
});

test('Quiet count-up recovers without an explicit background event and discard stays discarded', t => {
	timer().startCountUp('wall');
	const savedAt = Date.now();
	t.mock.timers.tick(25000);
	const resumed = clock(t, savedAt);
	assert.equal(timer().elapsedSeconds, 25);
	assert.equal(timer().timerHidden, true);
	timer().endSession(false);
	resumed.stop();
	clock(t, savedAt);
	assert.equal(timer().status, 'idle');
	assert.equal(stats().pomodoroSessions, 0);
});

test('a minute of fractional updates expires exactly at the deadline', () => {
	timer().startCountdown(1);
	for (let i = 0; i < 6000; i++) timer().tick(0.01);
	assert.equal(timer().status, 'idle');
	assert.equal(stats().pomodoroSeconds, 60);
});

test('a failed replacement cancels the previous reminder, then the queue recovers', async () => {
	const events = [];
	const update = createAlertQueue({
		async authorize() { return true; },
		async schedule({ at }) {
			if (events.length === 1) throw new Error('replacement failed');
			events.push(at);
		},
		failed(error) { events.push(error.message); },
		async cancel() { events.push('cancelled'); },
	});
	const at = Date.now() + 10000;
	await update({ at, isBreak: false });
	await update({ at: at + 1000, isBreak: false });
	await update({ at: at + 2000, isBreak: true });
	assert.deepEqual(events, [at, 'replacement failed', 'cancelled', at + 2000]);
});
