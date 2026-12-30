const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { PRODUCERS, DEITIES, TITANS } = require('@/data/production-data');
const { decimal } = require('@/utils/decimal');
const { metamorphosisFactor } = require('@/data/calculations/producer-bonuses');
const { fleetContributions } = require('@/store/store-online-progress/createEnergyOnlineSlice');
const { producerActivity } = require('@/components/pages/lair/producer-activity');
const { resourceTickSeconds } = require('@/constants/world.constants').WORLD_CONSTANTS;
const { production, productivity } = stores;
const { setLevel } = production.getState();
const fleet = () => fleetContributions('idle').producers;
const output = () => stores.online.getState().calculateProducerEnergy(resourceTickSeconds, 1, 'idle');
const close = (a, b) => assert.ok(Math.abs(a.div(b).toNumber() - 1) < 1e-10, a + ' vs ' + b);
const initial = Object.values(stores).map(store => [store, store.getState()]);
afterEach(() => initial.forEach(([store, state]) => store.setState(state, true)));

function transform(...ids) {
	const producerStore = production.getState().producerStore;
	const progress = Object.fromEntries(ids.map(id => [id, { durability: 100, quantumGrowths: 0, evolutions: 0, metamorphosed: true }]));
	production.setState({ producerStore: { ...producerStore, progress } });
}

test('all thirteen global rates scale with units owned, including after selling down to zero', () => {
	const rates = [1, 1, 0.2, 0.5, 0.1, 0.5, 0.1, 0.002, 0.01, 0.0004, 0.0001, 1, 1];
	assert.equal(PRODUCERS.length, rates.length);
	PRODUCERS.forEach((item, i) => {
		close(metamorphosisFactor(item, decimal(10), 100), 1 + 10 * rates[i]);
		close(metamorphosisFactor(item, decimal(10), 0), 1);
	});
});

test('Type II doubles the statistic at 10 and 20, leaving flat output and global effects alone', () => {
	productivity.setState({ surveys: { ...productivity.getState().surveys, checkInStreak: 30 } });
	setLevel('solar-panel', 1);
	for (const [level, expected] of [[9, 301], [10, 661], [19, 1201], [20, 2521]]) {
		setLevel('solar-panel-special-upgrade', level);
		close(output(), decimal(expected).times(resourceTickSeconds).div(100));
	}
	assert.match(producerActivity(PRODUCERS[0], 10), /\+660 base Energy/);
	setLevel('solar-panel', 1000);
	setLevel('lunar-panel', 10);
	setLevel('wind-turbine', 1);
	productivity.setState({ surveys: { ...productivity.getState().surveys, checkInStreak: 30, checkOutStreak: 5 } });
	const wind = fleet()['wind-turbine'].amount;
	transform('solar-panel', 'lunar-panel');
	const rows = fleet();
	close(rows['solar-panel'].globalBonus, 301);
	close(rows['wind-turbine'].amount, wind.times(301 * 1.5));
	close(Object.values(rows).reduce((sum, row) => sum.plus(row.amount), decimal(0)), output());
	setLevel('solar-panel', 0);
	close(fleet()['wind-turbine'].amount, wind.times(1.5));
});

test('patrons double only their linked producer once regardless of god level', () => {
	setLevel('hydro-dam', 1);
	for (const [id, god] of [['solar-panel', 'apollo'], ['lunar-panel', 'artemis'], ['lightning-rod', 'zeus']]) {
		setLevel(id, 1);
		const before = fleet();
		for (const n of [1, 5]) {
			setLevel(god, n);
			close(fleet()[id].amount, before[id].amount.times(2));
			close(fleet()['hydro-dam'].amount, before['hydro-dam'].amount);
		}
	}
});

test('Resonance costs 50M Dark Energy and rises 20% like other Type II upgrades, including bulk purchases', () => {
	const id = 'deity-powered-fuser-special-upgrade';
	const { getCosts } = production.getState();
	close(getCosts(id).darkEnergy, 5e7);
	close(getCosts(id, 3).darkEnergy, 182e6);
	setLevel(id, 2);
	close(getCosts(id).darkEnergy, 72e6);
	close(getCosts('solar-panel-special-upgrade', 2).darkEnergy, 11);
});

test('full Pantheon stacks ×2 outside the Resonance exponent and applies its global bonus once', () => {
	for (const god of [...DEITIES, ...TITANS]) setLevel(god.id, 2);
	const id = 'deity-powered-fuser';
	setLevel(id, 100);
	setLevel('solar-panel', 1);
	const start = fleet()[id].amount;
	for (const level of [1, 9, 10, 20, 100]) {
		setLevel(id + '-special-upgrade', level);
		close(fleet()[id].amount.div(start), decimal(2).pow(27 * level + Math.floor(level / 10)));
	}
	const solar = fleet()['solar-panel'].amount;
	transform(id);
	close(fleet()['solar-panel'].amount.div(solar), 134217729);
	close(fleet()[id].globalBonus, 134217729);
	production.getState().resetForArmageddon();
	assert.equal(production.getState().levels[id + '-special-upgrade'], 100);
	production.getState().resetForTranscension();
	assert.equal(production.getState().levels[id + '-special-upgrade'], 0);
	assert.equal(production.getState().producerStore.progress[id].metamorphosed, true);
	setLevel('solar-panel', 1);
	close(fleet()['solar-panel'].amount, solar);
	setLevel(id, 1);
	close(fleet()[id].globalBonus, 1 + 134217728 / 100);
});
