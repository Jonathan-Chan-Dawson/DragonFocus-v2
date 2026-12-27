const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { FOCUS_HISTORY_LIMIT, localDay } = require('@/store/store-productivity/focus-history');
const { productivity, stats } = stores;
const timer = () => productivity.getState().pomodoro;
const goals = () => productivity.getState().goals;
const reload = (save = JSON.parse(JSON.stringify(productivity.getState()))) => {
	productivity.setState(productivity.persist.getOptions().merge(save, productivity.getInitialState()), true);
};

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

test('a timer snapshots the chosen goal and counts only newly checked steps across reloads', () => {
	const goal = goals().addGoal({
		type: 'task', title: 'Private presentation',
		subgoals: ['before', 'new', 'undone'].map(id => ({ id, title: 'Private ' + id })),
	});
	goals().toggleSubgoal(goal.id, 'before');
	timer().pinGoal('another');
	timer().startCountdown(1, 'timer', [goal.id, goal.id]);
	const id = timer().activeFocus.id;
	timer().tick(30);
	reload();
	goals().toggleSubgoal(goal.id, 'new');
	goals().toggleSubgoal(goal.id, 'undone');
	goals().toggleSubgoal(goal.id, 'undone');
	timer().tick(45);
	assert.equal(goals().getGoal(goal.id).status, 'incomplete');
	assert.deepEqual(timer().pinnedGoalIds, ['another']);
	goals().removeGoal(goal.id);
	reload();
	timer().endSession(true);
	timer().tick(10);
	const [record] = timer().focusHistory;
	assert.equal(timer().focusHistory.length, 1);
	assert.equal(record.id, id);
	assert.equal(record.mode, 'timer');
	assert.equal(record.seconds, 60);
	assert.equal(record.completedSteps, 1);
	assert.deepEqual(record.goalIds, [goal.id]);
	assert.equal(JSON.stringify(record).includes('Private'), false);
	assert.equal(stats.getState().pomodoroSeconds, 60);
});

test('stale pins are skipped but deleting a task during focus preserves the original link', () => {
	const task = goals().addGoal({ type: 'task', title: 'Start here' });
	const stale = goals().addGoal({ type: 'task', title: 'Already done' });
	timer().pinGoal(task.id);
	timer().pinGoal(stale.id);
	timer().pinGoal('missing');
	assert.ok(goals().completeGoal(stale.id));
	timer().startCountUp();
	assert.deepEqual(timer().activeFocus.goalIds, [task.id]);
	goals().removeGoal(task.id);
	timer().tick(30);
	timer().endSession(true);
	assert.deepEqual(timer().focusHistory[0].goalIds, [task.id]);
});

test('offline expiry uses the adjusted deadline, even after a pause and midnight', t => {
	const start = new Date(2026, 11, 25, 23, 55);
	t.mock.timers.enable({ apis: ['Date'], now: start.getTime() });
	timer().startCountdown(1);
	t.mock.timers.tick(10_000);
	timer().tick(10);
	timer().pause();
	t.mock.timers.tick(60_000);
	timer().resume();
	timer().adjustTime(60);
	stores.offline.getState().markBackgrounded();
	reload();
	t.mock.timers.tick(10 * 60_000);
	stores.online.getState().giveOfflineProgress();
	stores.online.getState().giveOfflineProgress();
	assert.equal(timer().focusHistory.length, 1);
	const [record] = timer().focusHistory;
	assert.equal(record.seconds, 120);
	assert.equal(record.completedAt, new Date(2026, 11, 25, 23, 58).toISOString());
	assert.equal(record.date, '2026-12-25');
	assert.equal(timer().dailyFocusDate, '2026-12-26');
	assert.equal(timer().dailyFocusedSeconds, 0);
	assert.equal(stats.getState().pomodoroSessions, 1);
});

test('unassigned work stays visible, breaks, zero time and discards add nothing', () => {
	timer().startCountUp();
	timer().endSession(true);
	timer().startCountdown(1);
	timer().tick(20);
	timer().endSession(false);
	timer().startCountUp('wall');
	timer().tick(22);
	timer().endSession(true);
	timer().startBreak('short');
	timer().tick(600);
	timer().startBreak('long');
	timer().endSession(true);
	assert.equal(timer().focusHistory.length, 1);
	assert.deepEqual(timer().focusHistory[0].goalIds, []);
	assert.equal(timer().focusHistory[0].seconds, 22);
	assert.equal(timer().focusHistory[0].mode, 'wall');
	assert.equal(timer().dailyFocusDate, localDay(new Date()));
});

test('an older save keeps totals and a running timer without inventing past sessions', () => {
	timer().startCountdown(1);
	const save = JSON.parse(JSON.stringify(productivity.getState()));
	delete save.pomodoro.activeFocus;
	delete save.pomodoro.focusHistory;
	save.pomodoro.completedSessionCount = 78;
	save.pomodoro.dailyFocusedSeconds = 130;
	reload(save);
	assert.deepEqual(timer().focusHistory, []);
	timer().tick(60);
	assert.equal(timer().focusHistory.length, 1);
	assert.equal(timer().completedSessionCount, 79);
	reload();
	assert.equal(timer().priorFocus.seconds, 130);
	assert.equal(timer().dailyFocusedSeconds, 190);
});

test('saved calendar days stay put when the local time zone changes', t => {
	const previous = process.env.TZ;
	t.after(() => {
		if (previous === undefined) delete process.env.TZ;
		else process.env.TZ = previous;
	});
	process.env.TZ = 'America/Sao_Paulo';
	t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-03-27T01:00:00Z') });
	timer().startCountUp();
	timer().tick(50);
	timer().endSession(true);
	assert.equal(timer().dailyFocusDate, '2026-03-26');
	process.env.TZ = 'Asia/Tokyo';
	reload();
	timer().startCountUp();
	timer().tick(12);
	timer().endSession(true);
	assert.deepEqual(timer().focusHistory.map(item => item.date), ['2026-03-27', '2026-03-26']);
	assert.equal(timer().dailyFocusedSeconds, 12);
	process.env.TZ = 'America/Sao_Paulo';
	timer().startCountUp();
	timer().tick(5);
	timer().endSession(true);
	assert.equal(timer().dailyFocusedSeconds, 55);
});

test('history is bounded while lifetime work survives both prestige resets', () => {
	stores.world.getState().resourceStore.setDragon({ ageDays: 200 / 1440 });
	const older = { id: 'old', completedAt: new Date().toISOString(), date: localDay(new Date()), seconds: 1, mode: 'timer', goalIds: [] };
	const focusHistory = Array.from({ length: FOCUS_HISTORY_LIMIT }, (_, i) => ({ ...older, id: String(i) }));
	productivity.setState({ pomodoro: { ...timer(), focusHistory, completedSessionCount: FOCUS_HISTORY_LIMIT } });
	stats.setState({ pomodoroSessions: FOCUS_HISTORY_LIMIT, pomodoroSeconds: FOCUS_HISTORY_LIMIT });
	timer().startCountdown(1);
	timer().tick(60);
	for (let run = 0; run < 2; run++) {
		stores.world.getState().resourceStore.addResources({ energy: '1e15', darkEnergy: 12_500 });
		assert.ok(stores.prestige.getState().commitArmageddon());
	}
	stores.world.getState().resourceStore.addResource('energy', '1e12');
	assert.ok(stores.prestige.getState().commitTranscension());
	assert.equal(timer().focusHistory.length, FOCUS_HISTORY_LIMIT);
	assert.equal(timer().focusHistory[0].seconds, 60);
	assert.equal(timer().focusHistory.at(-1).id, String(FOCUS_HISTORY_LIMIT - 2));
	assert.equal(timer().completedSessionCount, FOCUS_HISTORY_LIMIT + 1);
	assert.equal(stats.getState().pomodoroSeconds, FOCUS_HISTORY_LIMIT + 60);
	productivity.getState().resetProductivity();
	assert.deepEqual(timer().focusHistory, []);
});
