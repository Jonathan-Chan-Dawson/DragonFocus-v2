const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { calculateProgressionPreview } = require('@/data/calculations/progression-preview');
const { milestoneForEnergy } = require('@/data/world-data/milestones');
const { decimal } = require('@/utils/decimal');
const world = stores.world.getState;
const shop = stores.production.getState;
const special = stores.productionSpecial.getState;
const timer = () => stores.productivity.getState().pomodoro;

beforeEach(() => {
	world().reset();
	shop().reset();
	special().resetProductionSpecial();
	timer().reset();
	world().dragonStore.spawnDragon();
	shop().setLevel('solar-panel', 10);
	shop().setLevel('true-dragon-clicks', 2);
	special().crimsonHeart.setCharge(20);
});

test("each Earth tap reports the population it adds before and after Gaia's Gift", () => {
	const population = () => world().resourceStore.resources.population;
	const tap = expected => {
		const before = population();
		const gain = world().dragonStore.clickWorld();
		assert.equal(gain, String(expected));
		assert.ok(population().eq(before.plus(gain)));
	};
	tap(1_000_000);
	tap(1_000_000);
	shop().setLevel('gaias-gift', 3);
	tap(10_000_000);
});

test('True Dragon Clicks pays a fraction of one active tick without consuming time', () => {
	shop().setLevel('amplifier', 5);
	shop().setLevel('less-angry-clicks', 9);
	timer().startCountdown(1);
	timer().tick(10);
	stores.productionSpecial.setState({
		incinerator: { ...special().incinerator, fuelSeconds: 15 },
	});
	const before = special();
	const expected = calculateProgressionPreview(20).energyPerTick.times(0.4).plus(2);
	assert.ok(expected.gt(2));
	const reward = world().dragonStore.clickDragon();
	assert.ok(decimal(reward.energy).eq(expected));
	assert.ok(world().resourceStore.totalAllTime.energy.eq(expected));
	assert.ok(Math.abs(world().resourceStore.resources.fury.toNumber() - 0.01) < 1e-12);
	assert.equal(timer().secondsRemaining, 50);
	assert.equal(timer().elapsedSeconds, 10);
	assert.equal(world().resourceStore.dragon.ageDays, 0);
	assert.equal(special(), before);
});

test('Less Angry Clicks starts at 3 Dark Energy and doubles base tap Energy at level 9', () => {
	assert.ok(shop().getCosts('less-angry-clicks', 1).darkEnergy.eq(3));
	special().crimsonHeart.setCharge(0);
	shop().setLevel('bigger-clicks', 4);
	shop().setLevel('double-clicks', 1);
	for (const [level, energy] of [[0, 10], [1, 11], [8, 18], [9, 20]]) {
		shop().setLevel('less-angry-clicks', level);
		const tap = world().dragonStore.clickDragon();
		assert.ok(decimal(tap.energy).eq(energy));
	}
});

test('a dormant Heart, blocked activity or Fury from the tap suppresses only the bonus', () => {
	const tap = () => world().dragonStore.clickDragon().energy;
	special().crimsonHeart.setCharge(0);
	assert.equal(tap(), '1');
	special().crimsonHeart.setCharge(20);
	world().optionsStore.setActivity('blocked-app');
	assert.equal(tap(), '1');
	world().optionsStore.setActivity('idle');
	world().resourceStore.setResource('fury', world().resourceStore.dragon.furyThreshold.minus(0.05));
	assert.equal(tap(), '1');
});

test('shop recognizes milestone income from a tap before the next tick', () => {
	world().resourceStore.addResource('energy', 999);
	world().dragonStore.clickDragon();
	assert.equal(shop().isItemUnlocked('amplifier'), true);
});

test('one production interval immediately updates milestone, population and age gates', () => {
	world().resourceStore.addResource('energy', 999);
	world().resourceStore.setDragon({ ageDays: 1 - 0.5 / 86400 });
	stores.online.getState().tickWorld(1);
	const { totalAllTime, resources, dragon } = world().resourceStore;
	assert.ok(totalAllTime.energy.gte(1000));
	assert.equal(shop().unlockState.milestone, milestoneForEnergy(totalAllTime.energy));
	assert.equal(shop().unlockState.population, resources.population.toString());
	assert.equal(shop().unlockState.dragonAge, dragon.ageDays);
	assert.equal(shop().isItemUnlocked('energy-donation-center'), true);
	assert.equal(shop().isItemUnlocked('amplifier'), true);
});
