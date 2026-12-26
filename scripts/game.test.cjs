// Exercise the actual Zustand stores without a device or access to a player's save.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const ts = require('typescript');
const src = path.resolve('src');
registerHooks({
	resolve(id, context, next) {
		if (id === '@react-native-async-storage/async-storage') return { shortCircuit: true, url: 'mock:storage' };
		if (id.startsWith('@/') || (id.startsWith('.') && context.parentURL?.endsWith('.ts'))) {
			const base = id.startsWith('@/') ? path.join(src, id.slice(2)) : path.resolve(path.dirname(fileURLToPath(context.parentURL)), id);
			const file = [base + '.ts', path.join(base, 'index.ts')].find(name => fs.existsSync(name));
			if (file) return { shortCircuit: true, url: pathToFileURL(file).href };
		}
		return next(id, context);
	},
	load(url, context, next) {
		if (url === 'mock:storage') return { shortCircuit: true, format: 'commonjs', source: 'module.exports = { getItem: () => null, setItem() {}, removeItem() {} };' };
		if (!url.endsWith('.ts')) return next(url, context);
		const source = ts.transpileModule(fs.readFileSync(fileURLToPath(url), 'utf8'), {
			compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
		}).outputText;
		return { shortCircuit: true, format: 'commonjs', source };
	},
});

const { appStoreSlices, useAppStore } = require('@/store/useAppStore');
const state = appStoreSlices.productivity.getState;
const timer = () => state().pomodoro;

test('every store finishes loading on first launch', () => {
	const failed = Object.entries({ ...appStoreSlices, app: useAppStore }).filter(([, store]) => !store.persist.hasHydrated());
	assert.deepEqual(failed.map(([name]) => name), []);
});

test('new saves show scenery and can disable it independently', () => {
	assert.equal(useAppStore.getState().showScenery, true);
	useAppStore.getState().setShowScenery(false);
	assert.equal(useAppStore.getState().noSpritesMode, false);
	assert.equal(useAppStore.getState().showScenery, false);
});

test('a task can be pinned, completed and harvested exactly once', () => {
	const task = state().goals.addGoal({ type: 'task', title: 'Read one chapter', estimatedMinutes: 25 });
	timer().pinGoal(task.id);
	timer().pinGoal(task.id);
	assert.deepEqual(timer().pinnedGoalIds, [task.id]);
	assert.equal(state().goals.completeGoal(task.id), true);
	assert.ok(state().goals.harvestGoal(task.id, appStoreSlices.world.getState().optionsStore.gameMode));
	assert.equal(state().goals.harvestGoal(task.id, appStoreSlices.world.getState().optionsStore.gameMode), undefined);
});

test('pause and overshoot never award extra time', () => {
	timer().reset();
	assert.equal(timer().startCountdown(1), true);
	assert.equal(timer().startCountUp(), false);
	timer().tick(12);
	timer().pause();
	timer().tick(90);
	assert.equal(timer().secondsRemaining, 48);
	timer().resume();
	assert.equal(timer().tick(80).seconds, 60);
	assert.equal(timer().dailyFocusedSeconds, 60);
	assert.equal(state().goals.lastWarning, undefined);
	assert.equal(timer().endSession(true), undefined);
	assert.equal(timer().completedSessionCount, 1);
});

test('invalid durations, breaks and cancelled sessions earn no credit', () => {
	timer().reset();
	for (const minutes of [0, NaN, Infinity, 0.0001]) assert.equal(timer().startCountdown(minutes), false);
	timer().startCountUp();
	timer().endSession(true);
	timer().startBreak('short');
	timer().tick(999);
	timer().startCountdown(1);
	timer().tick(NaN);
	timer().adjustTime(-600);
	assert.equal(timer().secondsRemaining, 1);
	timer().endSession(false);
	assert.equal(timer().completedSessionCount, 0);
	assert.equal(timer().dailyFocusedSeconds, 0);
});

test('survey retakes and double check-out do not multiply streaks', () => {
	const survey = () => state().surveys;
	assert.equal(survey().completeCheckOut(), false);
	survey().completeCheckIn();
	survey().completeCheckIn();
	assert.equal(survey().checkInStreak, 1);
	assert.equal(survey().completeCheckOut(), true);
	assert.equal(survey().completeCheckOut(), false);
	assert.equal(survey().archived.length, 1);
});

test('daily tools are free while the world and offline upgrades stay gated', () => {
	const { EARTH_TABS } = require('@/components/pages/earth/earth-tabs');
	const { milestoneForEnergy } = require('@/data/world-data/milestones');
	const open = energy => EARTH_TABS.filter(item => item.unlockMilestone <= milestoneForEnergy(energy)).map(item => item.id);
	assert.deepEqual(open(0), ['today', 'surveys', 'active', 'finished', 'focus']);
	assert.equal(open(49).includes('command'), false);
	assert.ok(open(50).includes('command'));
	assert.equal(open(499).includes('hoard'), false);
	assert.ok(open(500).includes('hoard'));
});

test('a saved timer keeps actions after restoring nested data', () => {
	const store = appStoreSlices.productivity;
	timer().startCountdown(5);
	timer().tick(21);
	timer().pause();
	const restored = store.persist.getOptions().merge(JSON.parse(JSON.stringify(state())), store.getInitialState());
	assert.equal(restored.pomodoro.secondsRemaining, 279);
	assert.equal(restored.pomodoro.isPaused, true);
	assert.equal(typeof restored.pomodoro.resume, 'function');
	timer().reset();
});

test('a first dragon can earn 50 lifetime Energy and reach production', () => {
	const world = appStoreSlices.world.getState;
	const { milestoneForEnergy } = require('@/data/world-data/milestones');
	assert.equal(world().dragonStore.clickDragon(), undefined);
	assert.equal(world().dragonStore.spawnDragon(), true);
	assert.equal(world().dragonStore.spawnDragon(), false);
	for (let i = 0; i < 50; i++) world().dragonStore.clickDragon();
	assert.equal(world().resourceStore.totalAllTime.energy.toNumber(), 50);
	assert.equal(milestoneForEnergy(world().resourceStore.totalAllTime.energy), 0.25);
});

test('a short interrupted focus interval does not flash a ritual warning', () => {
	timer().reset();
	timer().startCountdown(5);
	timer().tick(11);
	timer().endSession(true);
	assert.equal(state().goals.lastWarning, undefined);
	assert.equal(timer().dailyFocusedSeconds, 11);
});
