const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { TUTORIAL_CHAPTERS } = require('@/components/pages/tutorial/tutorial-chapters');
const { GOVERNMENT_LOGS } = require('@/data/world-data/government-logs');
const { MILESTONES } = require('@/data/world-data/milestones');
const { PRODUCTION_ITEMS } = require('@/data/production-data');
const { shopBoosts } = require('@/data/production-data/special-production');
const { SPELL_SNACKBOXES, snackboxChances, rollWeightedSpellSize } = require('@/data/world-data/spell-snackboxes');
const { getSpellLuckMultiplier } = require('@/data/world-data/spells');

test('guide has unique routes, short lessons and a working first purchase', () => {
	assert.equal(new Set(TUTORIAL_CHAPTERS.map(chapter => chapter.id)).size, TUTORIAL_CHAPTERS.length);
	assert.equal(TUTORIAL_CHAPTERS[0].id, 'start');
	for (const chapter of TUTORIAL_CHAPTERS) {
		assert.ok(chapter.steps.length > 0 && chapter.steps.length <= 3, chapter.id);
		for (const [label, body] of chapter.steps) {
			assert.ok(label && body && body.length <= 150, chapter.id);
		}
	}
	const { appStoreSlices: stores } = require('@/store/useAppStore');
	const world = stores.world.getState;
	assert.ok(world().dragonStore.spawnDragon());
	assert.ok(stores.productivity.getState().pomodoro.startCountdown(5, 'pomodoro'));
	stores.online.getState().tickWorld(300);
	stores.online.getState().tickWorld(1);
	assert.ok(world().resourceStore.totalAllTime.energy.eq(50));
	assert.ok(stores.production.getState().purchase('solar-panel'));
	assert.ok(world().resourceStore.resources.energy.eq(40));
});

test('all reports follow the guide’s archive schedule and fit a short reading card', () => {
	const ids = MILESTONES.map(m => m.id).filter(id => id <= 15 || id % 10 === 0);
	assert.deepEqual(GOVERNMENT_LOGS.map(log => log.milestone), ids);
	assert.equal(new Set(GOVERNMENT_LOGS.map(log => log.id)).size, ids.length);
	for (const log of GOVERNMENT_LOGS) {
		assert.ok(log.title && log.body && log.body.length <= 150, log.id);
		assert.ok((log.unlock?.length ?? 0) <= 90, log.id);
	}
});

test('catalogue descriptions are present and shop boosts match their unlocks', () => {
	for (const item of PRODUCTION_ITEMS) {
		assert.ok(item.description?.trim(), item.id);
		assert.doesNotMatch(item.description, /undefined|NaN|legacy purchase|production store/i, item.id);
	}
	const visible = level => shopBoosts(level).map(item => item.id);
	assert.ok(visible(0).includes('energy-boost'));
	assert.ok(!visible(0).includes('chaos-boost'));
	assert.ok(visible(1).includes('chaos-boost'));
	assert.ok(!visible(1).includes('chaos-gambit'));
	assert.ok(visible(2).includes('chaos-gambit'));
});

test('disclosed chances match the luck-adjusted size picker', () => {
	for (const box of SPELL_SNACKBOXES) {
		for (const level of [0, 1, 1.5, 3, 10]) {
			const chance = snackboxChances(box, level);
			const weights = level ? box.hecateWeights : box.standardWeights;
			const count = new Map();
			for (let i = 0; i < 10000; i++) {
				const draw = ((i + 0.5) / 10000) ** (1 / getSpellLuckMultiplier(level));
				const size = rollWeightedSpellSize(weights, draw);
				count.set(size, (count.get(size) ?? 0) + 1);
			}
			assert.ok(Math.abs(chance.reduce((sum, row) => sum + row.percent, 0) - 100) < 1e-8);
			for (const row of chance) {
				assert.ok(Math.abs(row.percent - (count.get(row.size) ?? 0) / 100) <= 0.011, row.name);
			}
		}
	}
});

test('Market shows the spells and extra resources granted by each bundle', () => {
	const { bundleRewards, FIXED_MARKET_BUNDLES } = require('@/data/world-data/black-market');
	const { appStoreSlices: stores } = require('@/store/useAppStore');
	const { DRAGON_PACT_BENEFITS } = require('@/data/premium-data/premium-catalog');
	const world = stores.world.getState;
	const special = stores.productionSpecial.getState;
	for (const premium of [false, true]) {
		stores.premium.setState({ isPremium: premium });
		for (const bundle of FIXED_MARKET_BUNDLES) {
			const rewards = bundleRewards(bundle, premium ? DRAGON_PACT_BENEFITS.marketRewardMultiplier : 1);
			assert.equal(rewards.spells, Math.ceil(bundle.spellCount * (premium ? 1.1 : 1)));
			world().resourceStore.setResource('shards', bundle.shardCost);
			const before = special().spells.spellInventory.length;
			const amount = bundle.resource && world().resourceStore.resources[bundle.resource];
			let updates = 0;
			const unsubscribe = stores.productionSpecial.subscribe((state, previous) => {
				if (state.spells.spellInventory !== previous.spells.spellInventory) updates++;
			});
			try {
				assert.ok(special().blackMarket.purchaseFixedBundle(bundle.id));
			} finally {
				unsubscribe();
			}
			assert.equal(updates, rewards.spells ? 1 : 0);
			assert.equal(special().spells.spellInventory.length - before, rewards.spells);
			assert.ok(world().resourceStore.resources.shards.eq(0));
			if (amount) assert.ok(world().resourceStore.resources[bundle.resource].minus(amount).eq_tolerance(rewards.resource, 1e-10));
		}
	}
});
