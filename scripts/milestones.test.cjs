const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { decimal } = require('@/utils/decimal');
const { MILESTONES, milestoneForEnergy, milestoneProgress } = require('@/data/world-data/milestones');
const { appStoreSlices: stores } = require('@/store/useAppStore');

test('every Energy threshold advances once, including the range beyond native numbers', () => {
	assert.equal(MILESTONES.at(-1).id, 100);
	for (let i = 1; i < MILESTONES.length; i++) {
		const previous = MILESTONES[i - 1];
		const next = MILESTONES[i];
		assert.ok(decimal(next.energy).gt(previous.energy));
		assert.equal(milestoneForEnergy(decimal(next.energy).times(0.9999)), previous.id);
		assert.equal(milestoneForEnergy(next.energy), next.id);
		assert.equal(milestoneProgress(previous.energy, next), 0);
		assert.equal(milestoneProgress(next.energy, next), 100);
	}
	for (const [id, energy] of [[5,'1e8'], [8,'1e15'], [10,'1e21'], [20,'1e41'], [35,'1e86'], [50,'1e146'], [51,'1e150'], [100,'1e444']]) {
		assert.equal(milestoneForEnergy(energy), id);
	}
});

test('opening meter is linear, late meter tracks orders of magnitude', () => {
	assert.equal(milestoneProgress(25, MILESTONES[1]), 50);
	assert.equal(milestoneProgress('1e441', MILESTONES.at(-1)), 50);
});

test('an old claim still counts and new deep milestones pay only once across reloads', () => {
	const store = stores.world;
	const world = store.getState;
	const { merge, partialize } = store.persist.getOptions();
	world().resourceStore.setDragon({ ageDays: 200 / 1440 });
	world().resourceStore.addResource('energy', '1e444');
	const save = partialize(world());
	store.setState(merge({ ...save, claimedMilestones: [0, 1, 50] }, store.getInitialState()), true);
	const before = world().resourceStore.resources.shards;
	assert.equal(world().claimMilestone(1), false);
	assert.equal(world().claimMilestone(50), false);
	assert.equal(world().claimMilestone(100), true);
	store.setState(merge(partialize(world()), store.getInitialState()), true);
	assert.equal(world().claimMilestone(100), false);
	assert.ok(world().resourceStore.resources.shards.eq(before.plus(1000)));
});
