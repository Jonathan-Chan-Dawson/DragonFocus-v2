const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { focusPayout, fleetOutput } = require('@/data/calculations/focus-economy');
const { calculateProgressionPreview } = require('@/data/calculations/progression-preview');
const { AMPLIFIERS } = require('@/data/production-data');
const { decimal } = require('@/utils/decimal');
const world = stores.world.getState;
const timer = () => stores.productivity.getState().pomodoro;
const heart = () => stores.productionSpecial.getState().crimsonHeart;
const shop = stores.production.getState;
const tick = seconds => stores.online.getState().tickWorld(seconds);
const energy = () => world().resourceStore.totalAllTime.energy;

function fresh() {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	assert.ok(world().dragonStore.spawnDragon());
}
beforeEach(fresh);

test('focus payout counts saved fractions once and only boosts minutes past both thresholds', () => {
	const pay = (prior, minutes) => focusPayout(prior * 60, minutes * 60, 0).energy.toNumber();
	assert.equal(pay(0, 5), 50);
	assert.equal(pay(0, 25), 20050);
	assert.equal(pay(0, 26), 46050);
	assert.equal(pay(25, 10), 10000);
	assert.equal(pay(25, 11), 36000);
	assert.equal(focusPayout(59, 1, 50).darkEnergy, 1);
	assert.equal(focusPayout(59, 1, 50).energy.toNumber(), 0);
});

test('a scheduled break keeps charge through startup and never earns saved time', () => {
	heart().setCharge(100);
	timer().startBreak('short');
	tick(5);
	assert.equal(heart().charge, 100);
	tick(5);
	assert.equal(heart().charge, 98.75);
	tick(290);
	assert.equal(heart().charge, 50);
	tick(10);
	assert.equal(heart().charge, 0);
	assert.equal(stores.stats.getState().pomodoroSeconds, 0);
});

test('bonus ticks cannot finish a timer, even next to a fractional deadline', () => {
	shop().setLevel('true-dragon-clicks', 5);
	timer().startCountdown(1);
	tick(59.9999);
	const remaining = timer().secondsRemaining;
	world().dragonStore.clickDragon();
	assert.equal(timer().secondsRemaining, remaining);
	assert.equal(stores.stats.getState().pomodoroSeconds, 0);
	tick(1);
	assert.equal(stores.stats.getState().pomodoroSeconds, 60);
});

test('capacity never cuts starter purchases, and production agrees with the preview', () => {
	assert.ok(fleetOutput(decimal(0.5), 0).eq(0.5));
	assert.ok(fleetOutput(decimal(1), 3000).eq(1));
	assert.ok(fleetOutput(decimal(50), 0).gt(fleetOutput(decimal(5), 0)));
	shop().setLevel('solar-panel', 100);
	timer().startCountdown(25);
	tick(210);
	const before = energy();
	const preview = calculateProgressionPreview(100);
	tick(30);
	assert.ok(Math.abs(energy().minus(before).toNumber() - preview.energyPerTick.toNumber() * 3000) < 0.001);
});

test('discarded, paused and Lock-In sessions cannot collect the focus payout', () => {
	timer().startCountdown(25);
	tick(600);
	timer().pause();
	tick(900);
	assert.equal(timer().elapsedSeconds, 600);
	timer().endSession(false);
	assert.equal(energy().toNumber(), 0);
	shop().updateUnlockState({ milestone: 2 });
	world().optionsStore.setGameMode('lock-in');
	assert.equal(world().optionsStore.gameMode, 'lock-in');
	timer().startCountdown(25);
	tick(1500);
	assert.equal(energy().toNumber(), 0);
});

function simulate(minutes, purchases) {
	fresh();
	const ids = ['wind-turbine', 'solar-panel', ...AMPLIFIERS.slice(0, 8).map(a => a.id)];
	for (let i = 0; i < 100 / minutes; i++) {
		assert.ok(timer().startCountdown(minutes));
		tick(minutes * 60);
		tick(1);
		for (let j = 0; j < purchases; j++) {
			const choices = ids.filter(id => shop().canPurchase(id));
			if (!choices.length) break;
			const cheapest = choices.reduce((a, b) => shop().getCost(a).lte(shop().getCost(b)) ? a : b);
			assert.ok(shop().purchase(cheapest));
		}
	}
	assert.equal(stores.stats.getState().pomodoroSeconds, 6000);
	return energy().toNumber();
}

test('100 minutes of real work compete with timer splitting and repeated shopping', () => {
	for (const purchases of [10, 1500]) {
		const quick = simulate(5, purchases);
		const normal = simulate(25, purchases);
		assert.ok(normal > quick, JSON.stringify({ quick, normal }));
		assert.ok(normal < 1e8);
	}
	assert.ok(simulate(100, 0) > 1e6);
});
