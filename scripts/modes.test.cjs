const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const world = stores.world.getState;
const options = () => world().optionsStore;
const wallet = () => world().resourceStore;
const production = stores.production.getState;
const special = stores.productionSpecial.getState;
const goals = () => stores.productivity.getState().goals;
const surveys = () => stores.productivity.getState().surveys;
const focus = () => stores.productivity.getState().pomodoro;
const online = stores.online.getState;
const dayMs = 86_400_000;

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	world().dragonStore.spawnDragon('Ember');
});

function reload(store, edit = () => {}) {
	const { partialize, merge } = store.persist.getOptions();
	const saved = JSON.parse(JSON.stringify(partialize(store.getState())));
	edit(saved);
	store.setState(merge(saved, store.getInitialState()), true);
}

function select(mode) {
	wallet().setDragon({ ageDays: 200 / 1440 });
	wallet().addResource('energy', 100_000);
	assert.ok(options().setGameMode(mode));
}

function finishTask() {
	const goal = goals().addGoal({ type: 'task', title: 'Read', difficulty: 'easy', archetype: 'personal' });
	assert.ok(goals().completeGoal(goal.id));
	return goal.id;
}

test('milestones gate modes and a timer cannot unlock Normal early', () => {
	assert.equal(options().gameMode, 'easy');
	assert.equal(options().startGameModeTimer(1), false);
	assert.equal(options().setGameMode('medium'), false);
	assert.equal(options().setGameMode('invalid'), false);
	wallet().addResource('energy', 1000);
	assert.ok(options().setGameMode('medium'));
	assert.ok(options().setGameMode('invincible'));
	assert.equal(options().setGameMode('hard'), false);
	assert.equal(options().setGameMode('lock-in'), false);
	wallet().addResource('energy', 9000);
	assert.equal(options().setGameMode('hard'), false);
	wallet().setDragon({ ageDays: 25 / 1440 });
	assert.ok(options().setGameMode('hard'));
	assert.ok(options().setGameMode('lock-in'));
	assert.equal(options().setGameMode('hard-plus'), false);
	wallet().addResource('energy', 90_000);
	assert.equal(options().setGameMode('hard-plus'), false);
	wallet().setDragon({ ageDays: 50 / 1440 });
	assert.ok(options().setGameMode('hard-plus'));
});

for (const [mode, scale] of Object.entries({ easy: 1, medium: 2, hard: 4, 'hard-plus': 6, invincible: 0.5 })) {
	test(mode + ' scales Heart, XP, Dark Energy, Fury gain and cap; calming never gets a difficulty bonus', () => {
		select(mode);
		const paused = mode === 'invincible';
		assert.equal(special().crimsonHeart.getTargetCharge('pomodoro'), 100 * scale);
		assert.equal(special().crimsonHeart.getDischargeRate('idle'), 5);
		online().tickWorld(3600);
		assert.ok(wallet().dragon.maxFury.eq(300 * (paused ? 1 : scale)));
		assert.ok(Math.abs(wallet().dragon.fury.toNumber() - (paused ? 0 : scale)) < 1e-10);
		world().dragonStore.clickDragon();
		assert.ok(Math.abs(wallet().dragon.fury.toNumber() - (paused ? 0 : 1.1 * scale)) < 1e-10);
		wallet().setResource('fury', 50);
		const id = finishTask();
		const preview = goals().previewGoalReward(id, mode);
		const reward = goals().harvestGoal(id, 'hard-plus');
		assert.deepEqual(preview, reward);
		assert.equal(+reward.xp, 7 * scale);
		assert.equal(+reward.darkEnergy, 7 * scale);
		assert.equal(production().goalMultiplierStore.xp.personal, 7 * scale);
		assert.equal(+reward.furyReduction, paused ? 0 : 7);
		assert.ok(wallet().dragon.fury.eq(paused ? 50 : 43));
	});
}

for (const mode of ['hard', 'hard-plus']) {
	test(mode + ' rejects a skipped check-in and paid calming without spending', () => {
		select(mode);
		assert.equal(surveys().completeCheckOut({}, true), false);
		surveys().completeCheckIn();
		assert.ok(surveys().completeCheckOut());
		surveys().resetDaily();
		assert.equal(surveys().completeCheckOut({}, true), false);
		for (const effect of ['primordial-converter', 'eros-monument', 'typhon-siphon']) production().setEffect(effect, true);
		wallet().addResources({ quarks: 10, plasma: 10, fury: 100 });
		const before = wallet().resources;
		assert.equal(world().dragonStore.buyAngerShields(), false);
		assert.equal(world().dragonStore.siphonFury(), false);
		assert.equal(special().convertor.convertPlasmaToFury(), false);
		assert.equal(wallet().resources, before);
	});
}

test('Hard+ survives a Lock-In, a save reload, and a legacy timer with a stale target', () => {
	select('hard-plus');
	assert.ok(options().setGameMode('lock-in'));
	assert.equal(options().lockInMinimalist, true);
	options().setLockInMinimalist(false);
	assert.ok(options().startGameModeTimer(1));
	reload(stores.world, saved => { saved.optionsStore.gameModeReturnMode = 'medium'; });
	assert.equal(options().lockInMinimalist, false);
	assert.equal(options().gameModeReturnMode, 'hard-plus');
	for (const mode of ['easy', 'medium', 'invincible', 'hard']) assert.equal(options().setGameMode(mode), false);
	assert.ok(options().processGameModeTimer(new Date(options().gameModeEndsAt)));
	assert.equal(options().gameMode, 'hard-plus');
	assert.ok(options().setGameMode('lock-in'));
	assert.ok(options().setGameMode('hard-plus'));
	assert.equal(options().setGameMode('medium'), false);
});

test('standard timer can stop or be cancelled by switching, and expiry selects Normal', () => {
	select('hard');
	for (const days of [NaN, Infinity, -1, 0]) assert.equal(options().startGameModeTimer(days), false);
	assert.ok(options().startGameModeTimer(0.5));
	assert.ok(options().stopGameModeTimer());
	assert.equal(options().gameMode, 'hard');
	assert.ok(options().startGameModeTimer(0.5));
	assert.ok(options().setGameMode('invincible'));
	assert.equal(options().gameModeEndsAt, undefined);
	assert.ok(options().startGameModeTimer(1));
	assert.ok(options().processGameModeTimer(new Date(options().gameModeEndsAt)));
	assert.equal(options().gameMode, 'medium');
	assert.equal(options().killDragonToExitMode(), false);
});

test('nuclear deadline survives reload and cannot be restarted, cancelled or switched', () => {
	select('lock-in');
	const start = Date.now();
	assert.ok(options().startGameModeTimer(20, true));
	const end = Date.parse(options().gameModeEndsAt);
	assert.ok(end >= start + 7 * dayMs && end <= Date.now() + 7 * dayMs);
	reload(stores.world);
	assert.equal(options().setGameMode('easy'), false);
	assert.equal(options().startGameModeTimer(2), false);
	assert.equal(options().startGameModeTimer(2, true), false);
	assert.equal(options().stopGameModeTimer(), false);
	options().reset();
	assert.equal(options().processGameModeTimer(new Date(end - 1)), false);
	assert.equal(options().processGameModeTimer(new Date(NaN)), false);
	assert.ok(options().processGameModeTimer(new Date(end)));
	assert.equal(options().gameMode, 'medium');
	assert.equal(options().gameModeTimerNuclear, false);
	assert.ok(options().setGameMode('easy'));
});

test('manual death applies all losses once and clears both commitments before revival', () => {
	select('hard-plus');
	options().setGameMode('lock-in');
	options().startGameModeTimer(2, true);
	wallet().addResource('chaosEnergy', 100);
	const population = wallet().resources.population;
	assert.ok(options().killDragonToExitMode());
	assert.equal(options().killDragonToExitMode(), false);
	assert.equal(stores.stats.getState().dragonGraveyard.length, 1);
	assert.ok(wallet().resources.population.eq(population.div(2)));
	assert.ok(wallet().resources.chaosEnergy.eq(10));
	assert.equal(wallet().dragon.deathReason, 'manual');
	assert.equal(options().gameModeEndsAt, undefined);
	assert.equal(options().gameMode, 'easy');
	reload(stores.world);
	assert.ok(world().dragonStore.reviveDragon());
	assert.ok(options().setGameMode('medium'));
});

test('natural death also releases a nuclear Hard+ timer', () => {
	select('hard-plus');
	options().startGameModeTimer(2, true);
	wallet().setResource('fury', 1801);
	online().tickWorld();
	assert.equal(wallet().dragon.isAlive, false);
	assert.equal(options().gameMode, 'easy');
	assert.equal(options().gameModeEndsAt, undefined);
	assert.equal(options().gameModeTimerNuclear, false);
});

test('Lock-In pauses simulation and taps, including high Fury and focus shards, but focus still counts', () => {
	select('hard-plus');
	online().tickWorld();
	wallet().setResource('fury', 900);
	options().setGameMode('lock-in');
	production().setLevel('shard-boost', 1);
	production().setLevel('solar-panel', 10);
	surveys().completeCheckIn({ mood: 'excited' });
	const before = wallet().resources;
	assert.ok(focus().startCountdown(10));
	online().tickWorld(600);
	assert.equal(wallet().dragon.isAlive, true);
	assert.ok(wallet().dragon.fury.eq(900));
	assert.equal(world().dragonStore.clickWorld(), undefined);
	assert.equal(world().dragonStore.clickDragon(), undefined);
	assert.deepEqual(wallet().resources, before);
	assert.equal(focus().completedSessionCount, 1);
	assert.equal(goals().pendingHarvestIds.length, 2);
});

test('Lock-In defers daily rituals and goals through midnight and reload, then pays 4× once', () => {
	select('lock-in');
	goals().setAutoHarvest(true);
	goals().processMidnight();
	const id = finishTask();
	surveys().completeCheckIn();
	surveys().completeCheckIn();
	assert.equal(goals().previewGoalReward(id, 'easy'), undefined);
	assert.equal(goals().harvestGoal(id, 'easy'), undefined);
	assert.deepEqual(goals().harvestAllPending('medium'), []);
	goals().processMidnight(new Date(Date.now() + dayMs));
	assert.equal(goals().specialRewardNotifications.length, 0);
	assert.equal(goals().harvestRewardNotifications.length, 0);
	assert.ok(wallet().resources.darkEnergy.eq(0));
	reload(stores.productivity);
	assert.equal(goals().pendingHarvestIds.length, 2);
	assert.ok(options().setGameMode('easy'));
	assert.equal(goals().previewGoalReward(id, 'easy').xp, '28');
	const rewards = goals().harvestAllPending('easy');
	assert.deepEqual(rewards.map(r => r.darkEnergy), ['28', '40']);
	assert.equal(rewards[0].furyReduction, '7');
	assert.deepEqual(goals().harvestAllPending('easy'), []);
});

test('offline replay splits at the deadline, including when the save is reopened', t => {
	select('lock-in');
	const end = Date.now();
	t.mock.method(Date, 'now', () => end - 120_000);
	assert.ok(options().startGameModeTimer(60 / 86400, true));
	stores.offline.getState().markBackgrounded(new Date(Date.now()));
	t.mock.restoreAll();
	t.mock.method(Date, 'now', () => end);
	reload(stores.world);
	assert.equal(online().giveOfflineProgress(), 120);
	assert.equal(options().gameMode, 'medium');
	assert.ok(wallet().dragon.fury.eq(60 / 3600));
	assert.equal(online().giveOfflineProgress(), 0);
});

test('deferred work consumes no task slots and warnings reveal no reward details', () => {
	goals().addGoal({ type: 'task', title: '' });
	assert.ok(goals().lastWarning);
	select('lock-in');
	assert.equal(goals().lastWarning, undefined);
	for (let count = 0; count < 4; count++) finishTask();
	assert.equal(goals().lastWarning, undefined);
	assert.equal(goals().completed.at(-1).rewardBlocked, true);
	for (const type of ['task', 'habit']) {
		const limit = type === 'task' ? goals().maxTasks : goals().maxHabits;
		for (let i = 0; i < limit; i++) assert.ok(goals().addGoal({ type, title: 'Read ' + i }));
		assert.equal(goals().addGoal({ type, title: 'Another' }), undefined);
		assert.doesNotMatch(goals().lastWarning, /harvest|reward/i);
	}
	assert.ok(goals().completeGoal(goals().incompleteTasks[0].id));
	options().setGameMode('easy');
	assert.ok(goals().addGoal({ type: 'task', title: 'Next' }));
});

test('prestige cannot bypass Lock-In or reset a live Hard+ or nuclear commitment', () => {
	const prestige = stores.prestige.getState;
	select('hard-plus');
	wallet().addResources({ energy: '1e15', darkEnergy: 25_000 });
	options().setGameMode('lock-in');
	assert.equal(prestige().commitArmageddon(), false);
	options().setGameMode('hard-plus');
	assert.ok(prestige().commitArmageddon());
	assert.equal(options().setGameMode('easy'), false);
	wallet().addResources({ energy: '1e8', darkEnergy: 1_000 });
	assert.ok(prestige().commitArmageddon());
	wallet().addResource('energy', '1e12');
	options().setGameMode('lock-in');
	assert.equal(prestige().commitTranscension(), false);
	options().setGameMode('hard-plus');
	assert.ok(options().startGameModeTimer(2, true));
	const deadline = options().gameModeEndsAt;
	assert.ok(prestige().commitTranscension());
	assert.equal(options().gameModeEndsAt, deadline);
	assert.equal(options().stopGameModeTimer(), false);
	assert.equal(options().setGameMode('lock-in'), false);
	assert.equal(options().gameMode, 'hard-plus');
});
