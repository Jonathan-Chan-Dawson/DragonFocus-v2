const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { fleetContributions, nextQuantityBonus } = require('@/store/store-online-progress/createEnergyOnlineSlice');
const { decimal } = require('@/utils/decimal');
const { resourceTickSeconds } = require('@/constants/world.constants').WORLD_CONSTANTS;

const snapshots = [stores.production, stores.world, stores.stats].map(store => [store, store.getState()]);
afterEach(() => snapshots.forEach(([store, state]) => store.setState(state, true)));
const { setLevel } = stores.production.getState();
const engine = stores.online.getState();
const close = (actual, expected) => assert.ok(Math.abs(actual / expected - 1) < 1e-12, `${actual} vs ${expected}`);

test('empty fleets and owned producers with zero output have no share', () => {
	assert.deepEqual(fleetContributions('idle'), { producers: {}, amplifiers: {} });
	const wallet = stores.world.getState().resourceStore;
	wallet.setResource('fury', wallet.dragon.furyThreshold);
	setLevel('energy-donation-center', 1);
	const center = fleetContributions('idle').producers['energy-donation-center'];
	assert.ok(center.amount.eq(0));
	assert.equal(center.percent, 0);
});

test('Pomodoro doubles Wind output and shifts the raw Energy shares', () => {
	setLevel('solar-panel', 5);
	setLevel('wind-turbine', 1);
	const idle = fleetContributions('idle').producers;
	const focus = fleetContributions('pomodoro').producers;
	close(idle['solar-panel'].percent, 50);
	close(focus['wind-turbine'].amount.toNumber(), 0.1);
	close(focus['wind-turbine'].percent, 200 / 3);
	close(focus['solar-panel'].percent, 100 / 3);
	assert.ok(focus['solar-panel'].amount.plus(focus['wind-turbine'].amount).eq(engine.calculateProducerEnergy(resourceTickSeconds, 1, 'pomodoro')));
	close(engine.calculateProducerEnergy(10, 3, 'pomodoro').toNumber(), 4.5);
});

test('amplifier shares include gilds, efficiency and the starting ×1', () => {
	setLevel('amplifier', 10);
	setLevel('large-amplifier', 5);
	setLevel('amplifier-efficiency', 1);
	setLevel('chaos-crucible-forge', 1);
	stores.production.getState().forgingStore.setGildedTargets('amplifier', ['amplifier']);
	const { amplifiers } = fleetContributions('idle');
	close(amplifiers.amplifier.amount.toNumber(), 2.25);
	close(amplifiers.amplifier.percent, 225 / 9.25);
	close(amplifiers['large-amplifier'].percent, 600 / 9.25);
	assert.ok(decimal(1).plus(amplifiers.amplifier.amount).plus(amplifiers['large-amplifier'].amount).eq(engine.calculateAmplification()));
});

test('shop quantity bonuses match engine output per unit, including overlapping levels', () => {
	assert.deepEqual(nextQuantityBonus('amplifier', 0), { level: 100, multiplier: 3 });
	assert.deepEqual(nextQuantityBonus('producer', 25), { level: 50, multiplier: 2 });
	for (const [kind, level, multiplier] of [
		['producer', 25, 2], ['producer', 100, 2], ['producer', 500, 10],
		['amplifier', 100, 3], ['amplifier', 125, 3], ['amplifier', 500, 150], ['amplifier', 1000, 150],
	]) {
		assert.deepEqual(nextQuantityBonus(kind, level - 1), { level, multiplier });
		const perUnit = owned => {
			setLevel(kind === 'producer' ? 'solar-panel' : 'amplifier', owned);
			const total = kind === 'producer' ? engine.calculateProducerEnergy(100, 1, 'idle') : engine.calculateAmplification().minus(1);
			return total.div(owned);
		};
		close(perUnit(level).div(perUnit(level - 1)).toNumber(), multiplier);
	}
});

test('Void upgrades raise the bounded ratio coefficient and Fuser upgrades scale the member exponent', () => {
	stores.world.getState().resourceStore.setResource('energy', 100);
	stores.stats.getState().recordResources({ ...stores.world.getState().resourceStore.resources, energy: decimal(900) });
	setLevel('void-cortex', 1);
	setLevel('deity-powered-fuser', 1);
	setLevel('zeus', 3);
	setLevel('hera', 1);
	const before = fleetContributions('idle').producers;
	close(before['void-cortex'].amount.toNumber(), 3e6);
	close(before['deity-powered-fuser'].amount.toNumber(), 4e7);
	setLevel('void-cortex-special-upgrade', 2);
	setLevel('deity-powered-fuser-special-upgrade', 2);
	const after = fleetContributions('idle').producers;
	close(after['void-cortex'].amount.toNumber(), 9e6);
	close(after['deity-powered-fuser'].amount.toNumber(), 64e7);
	close(engine.calculateProducerEnergy(resourceTickSeconds, 1, 'idle').toNumber(), 649e6);
});

test('share ratios stay finite for output beyond native number range', () => {
	setLevel('solar-panel', 30000);
	setLevel('lunar-panel', 30000);
	const { producers } = fleetContributions('idle');
	assert.ok(producers['solar-panel'].amount.gt('1e308'));
	close(producers['solar-panel'].percent, 50);
});
