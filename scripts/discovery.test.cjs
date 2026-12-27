const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { worldMilestone, discoveryProgress, MILESTONES } = require('@/data/world-data/milestones');

const world = stores.world.getState;
const wallet = () => world().resourceStore;
const options = stores.world.persist.getOptions();
const level = () => worldMilestone(world());
const save = () => JSON.parse(JSON.stringify(options.partialize(world())));
const load = data => stores.world.setState(options.merge(data, stores.world.getInitialState()), true);

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	world().dragonStore.spawnDragon('Cinder');
});

test('fast shopping banks every unit while advanced discoveries follow dragon growth', () => {
	wallet().addResources({ energy: '1e15', darkEnergy: '1e6' });
	assert.equal(level(), 1);
	assert.equal(world().claimMilestone(2), false);
	assert.equal(stores.prestige.getState().commitArmageddon(), false);
	assert.equal(world().optionsStore.setGameMode('hard-plus'), false);
	load(save());
	assert.equal(level(), 1);
	for (const [milestone, minutes] of [[2,25], [3,50], [4,75], [5,100], [6,125], [7,150], [8,200]]) {
		wallet().setDragon({ ageDays: (minutes * 60 - 1) / 86400 });
		const target = MILESTONES.find(row => row.id === milestone);
		assert.equal(level(), milestone - 1);
		assert.ok(discoveryProgress(wallet(), target) < 100);
		stores.online.getState().tickWorld(1);
		assert.equal(level(), milestone);
		assert.equal(stores.production.getState().unlockState.milestone, milestone);
		assert.ok(world().claimMilestone(milestone));
		assert.equal(world().claimMilestone(milestone), false);
	}
	assert.ok(wallet().totalAllTime.energy.gte('1e15'));
});

test('age alone gives no milestones and an early panel is still affordable', () => {
	stores.online.getState().tickWorld(14400);
	assert.equal(level(), 0);
	wallet().addResource('energy', 50);
	assert.equal(level(), 0.25);
	stores.online.getState().tickWorld(1);
	assert.ok(stores.production.getState().purchase('solar-panel'));
	assert.equal(level(), 0.25);
});

test('pre-pacing saves retain previous access but cannot inflate their floor by reloading', () => {
	wallet().addResource('energy', '1e8');
	const before = save();
	delete before.resourceStore.legacyMilestone;
	before.claimedMilestones = [0, 1, 2, 3, 4, 5];
	load(before);
	assert.equal(level(), 5);
	assert.equal(world().claimMilestone(5), false);
	wallet().addResource('energy', '1e15');
	load(save());
	assert.equal(level(), 5);
	assert.equal(world().claimMilestone(8), false);
	wallet().setDragon({ ageDays: 200 / 1440 });
	assert.equal(level(), 8);
});
