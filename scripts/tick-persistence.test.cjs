const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const storage = require('@react-native-async-storage/async-storage');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const tick = () => stores.online.getState().tickWorld(0.1);

test('idle ticks skip inactive stores and persist up-to-date dragon stats', async t => {
	const { flushSaves } = require('@/store/persistence');
	stores.world.getState().dragonStore.spawnDragon();
	tick();
	await flushSaves();
	const writes = new Map();
	t.mock.method(storage, 'setItem', (key, json) => {
		if (!writes.has(key)) writes.set(key, []);
		writes.get(key).push(JSON.parse(json).state);
	});
	for (let i = 0; i < 10; i++) tick();
	await flushSaves();
	assert.equal(writes.has('dragonfocus:production-special'), false);
	assert.equal(writes.has('dragonfocus:prestige'), false);
	const saves = writes.get('dragonfocus:world');
	assert.ok(saves.length <= 2);
	const last = saves.at(-1);
	const live = stores.world.getState();
	assert.equal(last.resourceStore.dragon.ageDays, live.resourceStore.dragon.ageDays);
	assert.equal(last.dragonStore.bestDragonAge, live.resourceStore.dragon.ageDays);
	assert.equal(last.resourceStore.resources.fury, last.resourceStore.dragon.fury);
});

test('compact saves retain progress and old saves use the installed catalogues', () => {
	const shop = stores.production;
	const special = stores.productionSpecial;
	shop.getState().setLevel('solar-panel', 4);
	special.setState(({ monuments }) => ({
		monuments: { ...monuments, fuelSeconds: { ...monuments.fuelSeconds, eros: 20 } },
	}));
	special.getState().monuments.tickMonuments(5);
	const compact = store => JSON.parse(JSON.stringify(store.persist.getOptions().partialize(store.getState())));
	const production = compact(shop);
	const effects = compact(special);
	assert.equal('producers' in production.producerStore, false);
	assert.equal('amplifiers' in production.amplifierStore, false);
	assert.equal('armageddonMonuments' in effects.monuments, false);
	assert.equal('transcensionMonuments' in effects.monuments, false);

	for (const legacy of [false, true]) {
		if (legacy) {
			production.producerStore.producers = [];
			production.amplifierStore.amplifiers = [];
			effects.monuments.armageddonMonuments = [];
			effects.monuments.transcensionMonuments = [];
		}
		const restored = shop.persist.getOptions().merge(production, shop.getInitialState());
		const { monuments } = special.persist.getOptions().merge(effects, special.getInitialState());
		assert.equal(restored.levels['solar-panel'], 4);
		assert.equal(restored.producerStore.producers, shop.getInitialState().producerStore.producers);
		assert.equal(restored.amplifierStore.amplifiers, shop.getInitialState().amplifierStore.amplifiers);
		assert.equal(monuments.fuelSeconds.eros, 15);
		assert.equal(monuments.armageddonMonuments, special.getInitialState().monuments.armageddonMonuments);
		assert.equal(monuments.transcensionMonuments, special.getInitialState().monuments.transcensionMonuments);
		assert.equal(typeof monuments.tickMonuments, 'function');
	}
});

test('unlock counts follow replaced goal lists without reading old history every tick', () => {
	tick();
	let reads = 0;
	const archived = [{ get type() { reads++; return 'habit'; } }];
	const changeLists = lists => stores.productivity.setState(({ goals }) => ({ goals: { ...goals, ...lists } }));
	const unlocks = () => stores.production.getState().unlockState;
	changeLists({ archived, completed: [{ type: 'task' }] });
	tick();
	const firstReads = reads;
	assert.equal(unlocks().completedHabits, 1);
	assert.equal(unlocks().completedTasks, 1);
	tick();
	assert.equal(reads, firstReads);
	changeLists({ archived: [...archived, { type: 'task' }, { type: 'habit' }], completed: [] });
	tick();
	assert.equal(unlocks().completedHabits, 2);
	assert.equal(unlocks().completedTasks, 1);
});
