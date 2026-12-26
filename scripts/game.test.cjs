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

test('all twelve growth stages have artwork and the first hatch takes 25 active minutes', () => {
	const { WORLD_CONSTANTS } = require('@/constants/world.constants');
	const { dragonArt } = require('@/constants/dragon-art');
	const { dragonStageForAge } = require('@/store/store-online-progress/createPopulationOnlineSlice');
	const windows = new Set();
	for (const stage of WORLD_CONSTANTS.dragonStages) {
		assert.equal(dragonStageForAge(stage.minimumAgeDays), stage.id);
		assert.ok(dragonArt[stage.id]);
		windows.add(JSON.stringify(dragonArt[stage.id]));
	}
	assert.equal(windows.size, 12);
	assert.equal(dragonStageForAge(24 / 1440), 'egg');
	assert.equal(dragonStageForAge(25 / 1440), 'hatchling');
});

test('focus grants opening Energy only once and only for saved full minutes', () => {
	const world = appStoreSlices.world.getState;
	world().reset();
	state().resetProductivity();
	world().dragonStore.spawnDragon('Cinder');
	const energy = () => world().resourceStore.totalAllTime.energy.toNumber();
	timer().startCountdown(5);
	timer().tick(125);
	timer().endSession(false);
	assert.equal(energy(), 0);
	timer().startCountdown(5);
	timer().tick(119);
	timer().endSession(true);
	assert.equal(energy(), 10);
	timer().startCountdown(5);
	assert.equal(timer().tick(300).gains.energy, '40');
	assert.equal(energy(), 50);
	assert.ok(world().resourceStore.spendResource('energy', 25));
	timer().startCountdown(1);
	timer().tick(60);
	assert.equal(energy(), 50);
	assert.equal(world().resourceStore.resources.energy.toNumber(), 25);
});

// Exercise each economy scenario against fresh stores and restore other tests' data.
function economyScenario(t) {
	const { production, world } = appStoreSlices;
	const before = [production.getState(), world.getState()];
	t.after(() => {
		production.setState(before[0], true);
		world.setState(before[1], true);
	});
	production.getState().reset();
	world.getState().resourceStore.reset();
	return { shop: production.getState, wallet: () => world.getState().resourceStore };
}

test('compact prices use clean boundaries, including tiny shortfalls and Void values', () => {
	const { formatDecimal } = require('@/utils/decimal');
	const { formatGameNumber } = require('@/utils/number-abbreviation');
	for (const [amount, expected] of [[350000, '350K'], [500000, '500K'], [1000000, '1M'], [999999, '1M'], [0.0001, '1e-4'], ['5e146', '5e146']]) {
		assert.equal(formatDecimal(amount, 2, 'short'), expected);
		assert.equal(formatGameNumber(amount), expected);
	}
	assert.equal(formatDecimal(1000000, 2, 'long'), '1 Million');
	assert.equal(formatDecimal(1000000, 2, 'expanded-short'), '1,000 K');
});

test('first prices are exact and a missing shard never partially charges Energy', t => {
	const { shop, wallet } = economyScenario(t);
	const { PRODUCERS, AMPLIFIERS } = require('@/data/production-data');
	for (const item of [...PRODUCERS, ...AMPLIFIERS]) {
		assert.ok(shop().getCosts(item.id).energy.eq(item.costs[0].base), item.id);
	}
	shop().updateUnlockState({ pomodoroMinutes: 300 });
	wallet().setResource('energy', 350000);
	wallet().setResource('shards', 49);
	assert.equal(shop().purchase('time-machine'), false);
	assert.equal(wallet().resources.energy.toNumber(), 350000);
	wallet().setResource('shards', 50);
	assert.equal(shop().purchase('time-machine'), true);
	assert.ok(wallet().resources.energy.eq(0));
	assert.ok(wallet().resources.shards.eq(0));
	assert.equal(shop().getCosts('time-machine').shards, undefined);
});

test('linear upgrades charge level one and bulk purchases match individual levels', t => {
	const { shop } = economyScenario(t);
	assert.ok(shop().getCosts('true-dragon-clicks').darkEnergy.eq(10));
	assert.ok(shop().getCosts('true-dragon-clicks', 5).darkEnergy.eq(150));
	assert.ok(shop().getCosts('un-worldly-clicks', 5).darkEnergy.eq(225));
	const total = shop().getCost('solar-panel', 25);
	let single = 0;
	for (let index = 0; index < 25; index++) {
		shop().setLevel('solar-panel', index);
		single += shop().getCost('solar-panel').toNumber();
	}
	assert.ok(Math.abs(total.toNumber() - single) < 1e-8);
});

test('free repairs cannot generate Energy and sales never add lifetime earnings', t => {
	const { shop, wallet } = economyScenario(t);
	wallet().setResource('energy', 10);
	assert.equal(shop().purchase('solar-panel'), true);
	shop().setLevel('producer-discount', 4);
	assert.equal(shop().producerStore.applyArmageddonDestruction(1), 1);
	assert.equal(shop().producerStore.repair('solar-panel'), true);
	assert.equal(shop().sell('solar-panel'), true);
	assert.ok(wallet().resources.energy.eq(0));
	wallet().setResource('energy', 10);
	assert.equal(shop().purchase('solar-panel'), true);
	assert.equal(shop().sell('solar-panel'), true);
	assert.ok(wallet().resources.energy.eq(5));
	assert.ok(wallet().totalAllTime.energy.eq(0));
});

test('discounted amplifier respec refunds the amount paid after Hermes changes', t => {
	const { shop, wallet } = economyScenario(t);
	shop().updateUnlockState({ milestone: 12 });
	shop().setLevel('hermes', 100);
	shop().setLevel('amplifier-discount-glitch', 1);
	const cost = shop().getCost('amplifier', 5);
	assert.ok(cost.gt(0));
	wallet().setResource('energy', cost);
	assert.equal(shop().purchase('amplifier', 5), true);
	shop().setLevel('hermes', 0);
	shop().setLevel('amplifier-discount-glitch', 0);
	shop().setEffect('titan-pantheon', true);
	shop().setEffect('amplifier-respec', true);
	assert.equal(shop().respecStore.performRespec('amplifiers'), true);
	assert.ok(wallet().resources.energy.eq(cost));
	assert.equal(shop().respecStore.performRespec('amplifiers'), false);
});

test('the entire amplifier ladder has rising power and can unlock the Void in sequence', t => {
	const { shop, wallet } = economyScenario(t);
	const { AMPLIFIERS, AMPLIFIER_UNLOCK_LEVEL } = require('@/data/production-data');
	const { decimal } = require('@/utils/decimal');
	shop().updateUnlockState({ milestone: 50 });
	let previous = decimal(0);
	for (const item of AMPLIFIERS) {
		assert.ok(decimal(item.amplification).gt(previous), item.id);
		assert.ok(shop().isItemUnlocked(item.id), item.id);
		const price = shop().getCost(item.id, AMPLIFIER_UNLOCK_LEVEL);
		wallet().setResource('energy', price);
		assert.equal(shop().purchase(item.id, AMPLIFIER_UNLOCK_LEVEL), true, item.id);
		assert.ok(wallet().resources.energy.eq(0));
		previous = decimal(item.amplification);
	}
	assert.ok(appStoreSlices.online.getState().calculateAmplification().gte('5e83'));
});

test('older saves retain levels and unlocks but use current prices and amplifier power', t => {
	const { shop } = economyScenario(t);
	const store = appStoreSlices.production;
	const id = 'useless-infinity-amplifier';
	const saved = JSON.parse(JSON.stringify(shop()));
	delete saved.energyDiscounts;
	saved.levels[id] = 5;
	saved.amplifierStore.unlockedIds.push(id);
	saved.amplifierStore.amplifiers.find(item => item.id === id).amplification = '0.001';
	saved.producerStore.producers.find(item => item.id === 'time-machine').costs[0].base = '200000';
	const restored = store.persist.getOptions().merge(saved, store.getInitialState());
	assert.equal(restored.levels[id], 5);
	assert.ok(restored.amplifierStore.unlockedIds.includes(id));
	assert.equal(restored.amplifierStore.amplifiers.find(item => item.id === id).amplification, '5e23');
	assert.equal(restored.producerStore.producers.find(item => item.id === 'time-machine').costs[0].base, '350000');
	assert.deepEqual(restored.energyDiscounts, {});
});

test('a single bulk quote can contain free repairs and a paid expansion', t => {
	const { shop, wallet } = economyScenario(t);
	shop().setLevel('solar-panel', 10);
	shop().setLevel('producer-discount', 4);
	assert.equal(shop().producerStore.applyArmageddonDestruction(1), 1);
	assert.ok(shop().getCost('solar-panel').eq(0));
	const cost = shop().getCost('solar-panel', 2);
	assert.ok(cost.gt(10));
	wallet().setResource('energy', cost);
	assert.equal(shop().purchase('solar-panel', 2), true);
	assert.ok(wallet().resources.energy.eq(0));
	assert.equal(shop().sell('solar-panel', 2), true);
	assert.ok(wallet().resources.energy.eq(cost.times(0.5)));
});
