const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { advanceHistory, recordedHistory, districtLevel, districtIds } = require('@/features/earth/history');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const session = (seconds, pillars, date = '2026-05-04') => ({ seconds, pillars, date, mode: 'timer' });

test('the same minute shared by two tasks lights both places without doubling time', () => {
	const record = session(60, ['scholar', 'fellowship']);
	const world = recordedHistory([record, session(57, []), session(300, [], '2026-05-01')]);
	assert.equal(world.byPillar.scholar, 30);
	assert.equal(world.byPillar.fellowship, 30);
	assert.equal(world.seconds, 417);
	assert.equal(districtIds.length, 5);
	assert.equal(districtLevel(0), 0);
	assert.equal(districtLevel(60), 1);
	assert.equal(districtLevel(900), 2);
	assert.equal(districtLevel(360000), 6);
});

test('legacy focus reconstructs views oldest first and never invents a pillar', () => {
	const past = [session(300, ['athlete']), session(3400, undefined, '2026-04-03')];
	const current = advanceHistory(undefined, session(36000, ['personal']), past);
	assert.deepEqual(current.moments.map(m => m.hours), [1, 10]);
	assert.equal(current.moments[0].date, '2026-05-04');
	assert.equal(current.moments[0].sessions, 2);
	assert.equal(current.moments[0].byPillar.personal, 0);
	assert.equal(current.moments[1].byPillar.personal, 36000);
	assert.equal(current.seconds, 39700);
	assert.equal(current.sessions, 3);
	assert.equal(Object.values(current.byPillar).reduce((s, t) => s + t), 36300);
});

test('snapshots survive session log rollover without copying private text or restarting milestones', () => {
	const first = { ...session(3600, ['scholar']), title: 'Private task', goalIds: ['secret'] };
	let current = recordedHistory([first]);
	const before = JSON.stringify(current.moments[0]);
	for (let i = 0; i < 1200; i++) current = advanceHistory(current, session(300, ['athlete']), []);
	assert.equal(current.sessions, 1201);
	assert.deepEqual(current.moments.map(m => m.hours), [1, 10, 50, 100]);
	assert.equal(JSON.stringify(current.moments[0]), before);
	assert.doesNotMatch(JSON.stringify(current), /Private task|secret/);
	assert.equal(advanceHistory(current, { ...first, mode: 'break' }, []), current);
});

test('a saved hour lights the right district after reload and full productivity reset clears it', () => {
	const store = stores.productivity;
	const timer = () => store.getState().pomodoro;
	assert.ok(timer().startCountdown(60, 'timer', [], 'scholar'));
	timer().tick(3600);
	const saved = JSON.parse(JSON.stringify(store.getState()));
	store.setState(store.persist.getOptions().merge(saved, store.getInitialState()), true);
	assert.equal(timer().earthHistory.moments[0].byPillar.scholar, 3600);
	assert.equal(timer().completedSessionCount, 1);
	store.getState().resetProductivity();
	assert.equal(timer().earthHistory, undefined);
	assert.equal(timer().focusHistory.length, 0);
});
