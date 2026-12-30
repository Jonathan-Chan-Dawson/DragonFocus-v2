const { test } = require('node:test');
const { Buffer } = require('node:buffer');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const storage = require('@react-native-async-storage/async-storage');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { flushSaves, TIMER_KEY, takeTimerSavedAt } = require('@/store/persistence');
const { createProgressClock } = require('@/store/progress-clock');
const timer = () => stores.productivity.getState().pomodoro;
const tick = seconds => stores.online.getState().tickWorld(seconds);
const setTimer = patch => stores.productivity.setState({ pomodoro: { ...timer(), ...patch } });

test('ten seconds at 10 Hz with isolated save data', async t => {
	let now = Date.now();
	t.mock.method(Date, 'now', () => now);
	const disk = new Map();
	let calls, bytes, keys, batches;
	const write = storage.multiSet.bind(storage);
	t.mock.method(storage, 'multiSet', entries => { batches++; write(entries); });
	t.mock.method(storage, 'setItem', (key, json) => {
		disk.set(key, json);
		calls++;
		bytes += Buffer.byteLength(json);
		keys[key] = (keys[key] ?? 0) + 1;
	});
	for (const scenario of ['idle', 'start', 'production', 'history', 'late', 'maximum']) {
		calls = bytes = 0;
		keys = {};
		for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
		stores.world.getState().dragonStore.spawnDragon();
		if (scenario === 'late' || scenario === 'maximum') {
			if (scenario === 'maximum') {
				const { MILESTONES, worldMilestone } = require('@/data/world-data/milestones');
				const max = MILESTONES.at(-1);
				const resources = stores.world.getState().resourceStore;
				resources.addResource('energy', max.energy);
				assert.equal(worldMilestone(stores.world.getState()), max.id);
			}
			stores.world.getState().resourceStore.setResource('energy', '1e444');
			for (const item of require('@/data/production-data').PRODUCERS) stores.production.getState().setLevel(item.id, 200);
		} else if (scenario === 'production') stores.production.getState().setLevel('solar-panel', 50);
		if (scenario === 'history') setTimer({ focusHistory: Array.from({ length: 1024 }, (_, i) => ({
			id: 'focus-1700000000000-' + i, date: '2025-01-01', completedAt: '2025-01-01T12:00:00.000Z',
			seconds: 1500, mode: 'pomodoro', goalIds: ['read-one-chapter'], pillars: ['scholar'], completedSteps: 1,
		})) });
		tick(0.1);
		if (scenario !== 'idle') timer().startCountdown(25);
		if (['production', 'late', 'maximum'].includes(scenario)) tick(10);
		await flushSaves();
		calls = bytes = batches = 0;
		keys = {};
		for (let i = 0; i < 100; i++) {
			now += 100;
			tick(0.1);
		}
		await flushSaves();
		t.diagnostic(JSON.stringify({ scenario, batches, calls, bytes, keys }));
		assert.ok(batches <= 11);
		assert.ok(calls <= (scenario === 'idle' ? 50 : 75));
		assert.ok(bytes < 100_000);
		assert.equal(keys['dragonfocus:online-progress'], undefined);
		assert.equal(keys['dragonfocus:productivity'], undefined);
		if (scenario !== 'idle') {
			const saved = JSON.parse(disk.get(TIMER_KEY));
			assert.equal(saved.timer.elapsedSeconds, timer().elapsedSeconds);
			assert.equal(saved.timer.focusHistory, undefined);
		}
		assert.ok(disk.has('dragonfocus:world'));
	}
});

function memoryDisk(t) {
	const disk = new Map();
	t.mock.method(storage, 'getItem', key => disk.get(key) ?? null);
	t.mock.method(storage, 'setItem', (key, json) => disk.set(key, json));
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	return disk;
}

test('restore a real serialized checkpoint after a kill, then reopen without paying twice', async t => {
	const disk = memoryDisk(t);
	let now = Date.now();
	t.mock.method(Date, 'now', () => now);
	const reload = async () => {
		for (const store of Object.values(stores)) if (store.persist) await store.persist.rehydrate();
		const clock = createProgressClock(stores, takeTimerSavedAt());
		assert.equal(takeTimerSavedAt(), undefined);
		clock.resume();
		clock.stop();
		await flushSaves();
	};
	stores.world.getState().dragonStore.spawnDragon();
	const goal = stores.productivity.getState().goals.addGoal({ type: 'task', title: 'Finish' });
	timer().startCountdown(1, 'timer', [goal.id]);
	await Promise.resolve();
	now += 15000;
	tick(15);
	timer().pause();
	await Promise.resolve();
	assert.equal(JSON.parse(disk.get(TIMER_KEY)).timer.isPaused, true);
	now += 90000;
	await reload();
	assert.equal(timer().secondsRemaining, 45);
	timer().resume();
	await Promise.resolve();
	const stale = disk.get(TIMER_KEY);
	now += 50000;
	await reload();
	assert.equal(timer().status, 'idle');
	assert.equal(timer().focusHistory.length, 1);
	assert.deepEqual(timer().focusHistory[0].goalIds, [goal.id]);
	disk.set(TIMER_KEY, stale);
	await reload();
	assert.equal(timer().focusHistory.length, 1);
	assert.equal(stores.stats.getState().pomodoroSessions, 1);
	assert.equal(stores.stats.getState().pomodoroSeconds, 60);
	assert.equal(stores.online.getState().giveOfflineProgress(), 0);
});

test('legacy single-key saves load even with a stray timer and malformed overlays are ignored', async t => {
	const disk = memoryDisk(t);
	timer().startCountUp();
	timer().tick(20);
	await flushSaves();
	const key = 'dragonfocus:productivity';
	const legacy = JSON.stringify({ state: stores.productivity.getState(), version: 0 });
	timer().tick(11);
	await flushSaves();
	disk.set(key, legacy);
	await stores.productivity.persist.rehydrate();
	assert.equal(timer().elapsedSeconds, 20);
	timer().pause();
	await flushSaves();
	disk.set(TIMER_KEY, '{broken');
	await stores.productivity.persist.rehydrate();
	assert.equal(timer().elapsedSeconds, 20);
	assert.equal(timer().isPaused, true);
});

test('a failed write retries without reverting a newer edit', async t => {
	const disk = memoryDisk(t);
	t.mock.method(console, 'warn', () => {});
	t.mock.method(storage, 'multiSet', async () => { throw Error('device busy'); }, { times: 1 });
	timer().startCountdown(5);
	await flushSaves();
	timer().pause();
	await flushSaves();
	assert.ok(disk.has('dragonfocus:productivity'));
	assert.equal(JSON.parse(disk.get(TIMER_KEY)).timer.isPaused, true);
});

test('a slow native batch finishes before a pause is committed, even when an earlier tick is pending', async t => {
	const disk = memoryDisk(t);
	await flushSaves();
	const write = storage.multiSet.bind(storage);
	let finish;
	t.mock.method(storage, 'multiSet', entries => new Promise(resolve => {
		finish = () => { write(entries); resolve(); };
	}), { times: 1 });
	timer().startCountdown(5);
	const first = flushSaves();
	tick(0.375);
	timer().pause();
	const pause = flushSaves();
	finish();
	await Promise.all([first, pause]);
	const saved = JSON.parse(disk.get(TIMER_KEY));
	assert.equal(saved.timer.isPaused, true);
	assert.equal(saved.timer.elapsedSeconds, 0.375);
});

test('one year of offline progress restores at maximum milestone without a second grant', async t => {
	const disk = memoryDisk(t);
	const { MILESTONES, worldMilestone } = require('@/data/world-data/milestones');
	const max = MILESTONES.at(-1);
	stores.world.getState().dragonStore.spawnDragon();
	const resources = stores.world.getState().resourceStore;
	resources.addResource('energy', max.energy);
	assert.equal(worldMilestone(stores.world.getState()), max.id);
	const year = 365 * 86400;
	stores.offline.getState().recordUsage('off-app', year);
	await flushSaves();
	assert.equal(stores.online.getState().giveOfflineProgress(), year);
	await flushSaves();
	const count = stores.productionSpecial.getState().spells.spellInventory.length;
	assert.ok(count > 0);
	for (const store of Object.values(stores)) if (store.persist) await store.persist.rehydrate();
	assert.equal(stores.online.getState().giveOfflineProgress(), 0);
	assert.equal(stores.productionSpecial.getState().spells.spellInventory.length, count);
	assert.equal(JSON.parse(disk.get('dragonfocus:offline')).state.offAppSeconds, 0);
});

test('reset cannot leave a pending clock overlay that reappears on the next launch', async t => {
	const disk = memoryDisk(t);
	t.mock.method(storage, 'multiRemove', async keys => keys.forEach(key => disk.delete(key)));
	timer().startCountUp();
	await flushSaves();
	tick(0.1);
	await require('@/store/useAppStore').useAppStore.getState().resetEverything();
	await flushSaves();
	assert.equal(disk.has(TIMER_KEY), false);
	assert.equal(disk.has('dragonfocus:productivity'), false);
	timer().startCountdown(5);
	await flushSaves();
	assert.ok(disk.has('dragonfocus:productivity'));
	assert.equal(JSON.parse(disk.get(TIMER_KEY)).timer.secondsRemaining, 300);
});
