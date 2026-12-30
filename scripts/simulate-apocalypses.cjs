// Compare the same M5 run at different levels of goal development.
// These are isolated fixture states, not elapsed times or projections of play.
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { previewArmageddon, APOCALYPSE_GOAL_REQUIREMENTS } = require('@/store/store-prestige/createArmageddonSlice');
const { decimal } = require('@/utils/decimal');
const { strict: assert } = require('node:assert');
const results = [];
for (const xp of [250, 500, 1000, 2500, 10000, 500000]) {
	for (const count of [1, 3, 5]) {
		for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
		const shop = stores.production.getState;
		const prestige = stores.prestige.getState;
		const wallet = stores.world.getState().resourceStore;
		wallet.addResources({ energy: '1e8', darkEnergy: 1000 });
		shop().updateUnlockState({ milestone: 5 });
		for (const path of ['personal','athlete','fellowship','scholar','entrepreneur']) {
			for (let i = 0; i < 5; i++) shop().goalMultiplierStore.recordXp(path, xp / 5);
		}
		for (const type of Object.keys(APOCALYPSE_GOAL_REQUIREMENTS).slice(0, count)) prestige().recordApocalypse(type);
		const result = previewArmageddon(prestige());
		assert.ok(result.actual.gt(0) && result.actual.lte(8e9));
		assert.ok(Number.isFinite(result.combinedMultiplier.log10()));
		const old = decimal(1.002).pow(xp * count * 2 / 3).times(2 * Math.cbrt(1e8)).min(8e9);
		results.push({ xp, pairs: count, prior: Math.round(old.toNumber()), current: Math.round(result.actual.toNumber()), capped: result.capped });
	}
}
console.table(results);
