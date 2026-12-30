const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { armageddonGate, transcensionGate } = require('@/store/store-prestige/progression');
const { previewArmageddon } = require('@/store/store-prestige/createArmageddonSlice');
const { calculateTranscensionRewards } = require('@/store/store-prestige/createTrascensionSlice');
const wallet = () => stores.world.getState().resourceStore;
const prestige = stores.prestige.getState;
const shop = stores.production.getState;
const armageddon = () => armageddonGate(wallet(), previewArmageddon(prestige()).actual);
const transcension = () => transcensionGate(wallet(), prestige());

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

function blocked(action) {
	const before = Object.values(stores).map(store => store.getState());
	assert.equal(action(), false);
	Object.values(stores).forEach((store, i) => assert.equal(store.getState(), before[i]));
}

function run(energy, darkEnergy) {
	wallet().addResources({ energy, darkEnergy });
	assert.equal(armageddon().ready, true);
	assert.equal(prestige().commitArmageddon(), true);
}

test('Armageddon needs earned M5 Energy, 1,000 Dark Energy this run and a positive payout', () => {
	wallet().addResources({ energy: 99_999_999, darkEnergy: 1_000 });
	wallet().addConvertedResource('energy', 1);
	assert.deepEqual(armageddon().targets.map(target => target.met), [false, true]);
	blocked(prestige().commitArmageddon);
	wallet().addResource('energy', 1);
	wallet().setResource('population', 0);
	assert.ok(armageddon().targets.every(target => target.met));
	assert.equal(armageddon().ready, false);
	blocked(prestige().commitArmageddon);
	wallet().setResource('population', 12);
	assert.equal(prestige().commitArmageddon(), true);
	assert.ok(wallet().resources.plasma.eq(12));
	assert.ok(wallet().resources.population.eq(6));
});

test('spending does not delay Armageddon, and preview matches Plasma, casualties and reset losses', () => {
	wallet().addResources({ energy: '1e8', darkEnergy: 999, fury: 20 });
	assert.equal(shop().purchase('solar-panel'), true);
	shop().setLevel('bigger-clicks', 3);
	assert.deepEqual(armageddon().targets.map(target => target.met), [true, false]);
	blocked(prestige().commitArmageddon);
	wallet().addResource('darkEnergy', 1);
	assert.equal(wallet().spendResource('darkEnergy', 100), true);
	const preview = previewArmageddon(prestige());
	assert.ok(Math.abs(preview.actual.toNumber() - 2 * Math.cbrt(1e8)) < 1e-8);
	assert.ok(preview.casualties.eq(4e9));
	assert.equal(prestige().commitArmageddon(), true);
	assert.ok(wallet().resources.plasma.eq(preview.actual));
	assert.ok(wallet().populationDead.eq(preview.casualties));
	assert.ok(wallet().resources.population.eq(4e9));
	assert.ok(wallet().resources.energy.eq(0) && wallet().dragon.fury.eq(0));
	assert.ok(wallet().resources.darkEnergy.eq(900));
	assert.ok(wallet().totalThisTranscension.darkEnergy.eq(1_000));
	assert.equal(stores.world.getState().destructionStore.lastDestroyed, 1);
	assert.equal(shop().levels['bigger-clicks'], 3);
	assert.deepEqual(armageddon().targets.map(target => target.percent), [0, 0]);
	blocked(prestige().commitArmageddon);
	wallet().addResource('energy', '1e15');
	blocked(prestige().commitArmageddon);
	assert.equal(stores.stats.getState().armageddons, 1);
});

test('M8 discovery requires lifetime Energy even after two runs and a full rebuild', () => {
	run('1e8', 12_500);
	run('1e8', 12_500);
	wallet().addResource('energy', 999_999_799_999_999);
	assert.ok(wallet().totalAllTime.energy.lt(1e15));
	assert.equal(transcension().discovered, false);
	assert.deepEqual(transcension().targets.map(target => target.met), [false, true, true, true]);
	blocked(prestige().commitTranscension);
	wallet().addResource('energy', 1);
	assert.ok(wallet().totalAllTime.energy.eq(1e15));
	assert.equal(transcension().discovered, true);
	assert.equal(prestige().commitTranscension(), true);
});

test('surplus Energy before the second Armageddon never counts as the final rebuild', () => {
	run('1e15', 25_000);
	wallet().addResources({ energy: '1e12', darkEnergy: 1_000 });
	assert.deepEqual(transcension().targets.map(target => target.percent), [50, 100]);
	blocked(prestige().commitTranscension);
	assert.equal(prestige().commitArmageddon(), true);
	assert.deepEqual(transcension().targets.map(target => target.percent), [100, 100, 0]);
	wallet().addResource('energy', 999_999_999_999);
	blocked(prestige().commitTranscension);
	wallet().addResource('energy', 1);
	assert.equal(transcension().ready, true);
	run('1e8', 1_000);
	assert.equal(transcension().ready, false);
	blocked(prestige().commitTranscension);
});

test('two eras pay only new Anomalies and each era’s earned Dark Energy once', () => {
	wallet().addResources({ quarks: 10, darkPlasma: 20 });
	shop().setLevel('bigger-clicks', 2);
	for (let era = 1; era <= 2; era++) {
		run('1e15', 12_500);
		run('1e8', 12_499);
		wallet().addResource('energy', '1e12');
		assert.deepEqual(transcension().targets.map(target => target.met), [true, false, true]);
		blocked(prestige().commitTranscension);
		wallet().addResource('darkEnergy', 1);
		assert.equal(wallet().spendResource('darkEnergy', 5_000), true);
		const lifetime = wallet().totalAllTime;
		const preview = calculateTranscensionRewards(lifetime.plasma, lifetime.quarks, wallet().totalThisTranscension.darkEnergy, prestige().anomaliesFromPlasma);
		const previous = wallet().resources.anomaly;
		stores.productionSpecial.getState().crimsonHeart.setCharge(20);
		assert.equal(prestige().commitTranscension(), true);
		assert.ok(wallet().resources.anomaly.eq(previous.plus(preview.anomalies)));
		assert.ok(Math.abs(wallet().resources.anomaly.toNumber() - Math.cbrt(lifetime.plasma.toNumber() / 1000) * 1.1) < 1e-8);
		assert.ok(wallet().resources.darkPlasma.eq(20 + era * 25_000));
		assert.ok(wallet().resources.quarks.eq(10));
		assert.ok(wallet().resources.population.eq(8e9) && wallet().populationDead.eq(0));
		for (const id of ['energy', 'darkEnergy', 'plasma']) {
			assert.ok(wallet().resources[id].eq(0));
			assert.ok(wallet().totalThisTranscension[id].eq(0));
			assert.ok(wallet().totalAllTime[id].eq(lifetime[id]));
		}
		assert.equal(shop().levels['bigger-clicks'], 2);
		assert.equal(stores.productionSpecial.getState().crimsonHeart.charge, 0);
		assert.equal(prestige().armageddonCount, 0);
		assert.equal(prestige().transcensionCount, era);
		assert.equal(stores.stats.getState().armageddons, era * 2);
		assert.equal(stores.stats.getState().transcensions, era);
		blocked(prestige().commitTranscension);
	}
});

test('an older save with prior Transcensions keeps discovery but must still earn the new era', () => {
	const store = stores.prestige;
	store.setState(store.persist.getOptions().merge({ transcensionCount: 1 }, store.getInitialState()), true);
	assert.equal(transcension().discovered, true);
	blocked(prestige().commitTranscension);
	run('1e8', 12_500);
	run('1e8', 12_500);
	blocked(prestige().commitTranscension);
	wallet().addResource('energy', '1e12');
	assert.ok(wallet().totalAllTime.energy.lt(1e15));
	assert.equal(prestige().commitTranscension(), true);
	assert.equal(prestige().transcensionCount, 2);
});

test('an unselected Apocalypse boosts Plasma and keeps its goal pair but loses paid levels on Transcension', () => {
	run('1e15', 12500);
	run('1e8', 12500);
	wallet().addResources({ energy: '1e12', darkPlasma: 25 });
	shop().updateUnlockState({ milestone: 8 });
	const goals = () => shop().goalMultiplierStore;
	for (const path of ['personal', 'scholar']) {
		for (let i = 0; i < 5; i++) goals().recordXp(path, 100);
	}
	assert.ok(goals().purchaseUpgrade('personal'));
	const base = previewArmageddon(prestige()).actual;
	assert.ok(prestige().unlockApocalypse('freeze'));
	const paired = previewArmageddon(prestige()).actual;
	assert.ok(paired.gt(base));
	prestige().setSelectedApocalypse('sacrifice');
	assert.ok(previewArmageddon(prestige()).actual.eq(paired));
	assert.ok(prestige().upgradeApocalypse('freeze'));
	assert.ok(previewArmageddon(prestige()).actual.eq(paired.times(2)));
	assert.ok(prestige().commitTranscension());
	assert.ok(prestige().completedApocalypses.includes('freeze'));
	assert.equal(prestige().apocalypseLevels.freeze, 0);
	assert.equal(goals().xp.personal, 500);
	assert.equal(goals().upgradeLevels.personal, 0);
	assert.ok(wallet().resources.darkEnergy.eq(0));
	assert.ok(wallet().resources.plasma.eq(0));
	assert.ok(wallet().resources.darkPlasma.eq(25000));
});

test('Roulette rolls only on confirmation and only the drawn type converts people', t => {
	const random = t.mock.method(Math, 'random', () => 0.99);
	for (const type of ['reincarnation', 'invasion', 'roulette']) prestige().recordApocalypse(type);
	prestige().setSelectedApocalypse('roulette');
	random.mock.resetCalls();
	assert.equal(prestige().commitArmageddon(), false);
	wallet().addResources({energy: '1e9', darkEnergy: 1000});
	const preview = previewArmageddon(prestige());
	assert.deepEqual(preview.outcomes.map(item => item.type), ['sacrifice', 'reincarnation', 'invasion']);
	assert.ok(preview.casualties.lt(wallet().resources.population));
	assert.equal(random.mock.callCount(), 0);
	assert.ok(prestige().commitArmageddon());
	assert.equal(prestige().lastApocalypse.type, 'invasion');
	assert.ok(stores.world.getState().populationStore.zombies.eq(0));
	assert.ok(stores.world.getState().populationStore.cyborgs.eq(preview.outcomes[2].converted));
	assert.ok(preview.outcomes[2].converted.gt(0));
	assert.ok(wallet().resources.plasma.eq(preview.actual));
	assert.equal(prestige().commitArmageddon(), false);
	assert.equal(prestige().armageddonCount, 1);
});

test('Roulette alone draws Sacrifice, never Shadow or itself, and conversions respect population', () => {
	const { possibleOutcomes, apocalypseOutcome } = require('@/store/store-prestige/apocalypse');
	const { decimal } = require('@/utils/decimal');
	assert.deepEqual(possibleOutcomes('roulette', ['shadow','roulette']), ['sacrifice']);
	for (const [type, count] of [['invasion', 10], ['reincarnation', 31]]) {
		for (const double of [false, true]) {
			const outcome = apocalypseOutcome(type, double, 1, decimal(5000), decimal(1000));
			assert.ok(outcome.converted.eq(count * (double ? 2 : 1)));
			assert.ok(apocalypseOutcome(type, double, 1, decimal(1), decimal(1)).casualties.eq(0));
		}
	}
});
