const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { worldMilestone, milestoneLabel, discoveryProgress, MILESTONES } = require('@/data/world-data/milestones');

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

test('a newborn dragon unlocks milestones immediately and can only claim each reward once', () => {
	wallet().addResources({ energy: '1e15', darkEnergy: '1e6' });
	assert.equal(level(), 8);
	assert.equal(discoveryProgress(wallet(), MILESTONES.find(row => row.id === 8)), 100);
	assert.equal(world().claimMilestone(8), true);
	load(save());
	assert.equal(level(), 8);
	assert.equal(world().claimMilestone(8), false);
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

test('older saves retain claims and unlock milestones earned by lifetime Energy', () => {
	wallet().addResource('energy', '1e8');
	const before = save();
	before.resourceStore.legacyMilestone = 0;
	before.claimedMilestones = [0, 1, 2, 3, 4, 5];
	load(before);
	assert.equal(level(), 5);
	assert.equal(world().claimMilestone(5), false);
	wallet().addResource('energy', '1e15');
	load(save());
	assert.equal(world().claimMilestone(8), true);
	assert.equal(level(), 8);
});

test('early milestone labels show decimal levels, not fractions of a four-part total', () => {
	assert.deepEqual([0, 0.25, 0.5, 0.75, 1, 100].map(milestoneLabel), ['0', '0.25', '0.5', '0.75', '1', '100']);
});
