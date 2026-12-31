const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const db = require('@react-native-async-storage/async-storage');
const { appStoreSlices: stores, useAppStore } = require('@/store/useAppStore');
const { snapshot, encodeBackup, readBackup, restoreBackup, undoPreview } = require('@/services/backup');
const { flushSaves, resumeSaving, hasSaveError } = require('@/store/persistence');
const { afterRecovery, recoveryKeys } = require('@/store/save-journal');
const { clearAppStorage } = require('@/services/storage');
const data = new Map();
beforeEach(async () => {
	resumeSaving();
	data.clear();
	db.getItem = key => data.get(key) ?? null;
	db.setItem = (key, value) => { data.set(key, value); };
	db.removeItem = key => { data.delete(key); };
	db.multiRemove = keys => keys.forEach(db.removeItem);
	for (const s of [useAppStore, ...Object.values(stores)]) s.setState(s.getInitialState(), true);
	useAppStore.setState({ hasEntered: true });
	stores.world.getState().dragonStore.spawnDragon('Ember');
	await flushSaves();
});
test('portable save keeps late progression and large histories, excluding account and cheats', () => {
	stores.world.getState().resourceStore.addResources({ energy: '1e444' });
	stores.production.getState().setLevel('solar-panel', 123);
	stores.productivity.setState(s => ({ pomodoro: { ...s.pomodoro, focusHistory: Array.from({length:1024}, (_, i) => ({ id: String(i), seconds: 1800, goalIds: [], date: '2026-01-01' })) } }));
	const { rows, energy } = readBackup(encodeBackup());
	assert.equal(Number(energy.split('e')[1]),444);
	assert.equal(JSON.parse(rows.productivity).state.pomodoro.focusHistory.length,1024);
	assert.equal(JSON.parse(rows.production).state.levels['solar-panel'],123);
	assert.ok(!rows.premium && !rows.development);
});
test('wrong format, damaged data, missing sections and method overrides fail before writes', () => {
	const rows = snapshot();
	for (const file of ['null', '{}', encodeBackup().slice(3), encodeBackup().replace('dragon-focus/1','dragon-focus/2'), encodeBackup({...rows, world:undefined}), encodeBackup({...rows, app:rows.app.replace('"version":5','"version":5,"resetEverything":true')}), encodeBackup({...rows, productivity:'{}'})]) {
		assert.throws(() => readBackup(file), /damaged/);
	}
});
test('a paused session cannot be imported over or exported', async () => {
	const old = readBackup(encodeBackup());
	stores.productivity.setState(s => ({pomodoro:{...s.pomodoro,status:'countdown-active',isPaused:true}}));
	assert.throws(() => snapshot(),/Finish/);
	await assert.rejects(restoreBackup(old),/Finish/);
});
test('restore keeps local mute, drops stale clocks and allows undo, reset removes copies', async () => {
	stores.offline.getState().markBackgrounded(new Date(0));
	const backup = readBackup(encodeBackup());
	useAppStore.setState({audioMuted:true});
	stores.production.getState().setLevel('solar-panel', 25);
	await restoreBackup(backup);
	assert.equal(JSON.parse(data.get('dragonfocus:app')).state.audioMuted,true);
	assert.equal(JSON.parse(data.get('dragonfocus:offline')).state.lastBackgroundAt,undefined);
	assert.ok(!data.has('dragonfocus:live-timer'));
	const old = await undoPreview();
	assert.equal(JSON.parse(old.rows.production).state.levels['solar-panel'],25);
	resumeSaving();
	await restoreBackup(old);
	assert.equal(JSON.parse(data.get('dragonfocus:production')).state.levels['solar-panel'],25);
	await clearAppStorage();
	assert.ok(recoveryKeys.every(key => !data.has(key)));
});
test('interrupted writes recover the prior snapshot before the next hydration', async t => {
	const incoming = readBackup(encodeBackup());
	stores.production.getState().setLevel('solar-panel', 42);
	await flushSaves();
	const original = db.multiSet;
	t.mock.method(db,'multiSet', async entries=>{
		if (entries[0][0].includes('undo')) return original.call(db,entries);
		entries.slice(0,4).forEach(entry=>db.setItem(...entry));
		throw Error('power loss');
	});
	await assert.rejects(restoreBackup(incoming),/failed/);
	assert.ok(data.has('dragonfocus:restore-pending'));
	t.mock.restoreAll();
	assert.equal(await afterRecovery(()=>JSON.parse(data.get('dragonfocus:production')).state.levels['solar-panel']),42);
	assert.ok(!data.has('dragonfocus:restore-pending'));
});
test('failed storage is visible and clears after retry', async t => {
	t.mock.method(db,'multiSet',async()=>{throw Error('full');});
	t.mock.method(console,'warn',()=>{});
	useAppStore.setState({audioMuted:true});
	await flushSaves();
	assert.ok(hasSaveError());
	t.mock.restoreAll();
	db.multiSet = async entries=>entries.forEach(entry=>db.setItem(...entry));
	await flushSaves();
	assert.equal(hasSaveError(),false);
});

test('restore keeps habit, priority, survey answers and current milestone without claiming again', async () => {
	const { submitSurvey } = require('@/components/features/surveys/quick-actions');
	const work = stores.productivity.getState;
	work().goals.addGoal({type:'habit',title:'Stretch'});
	submitSurvey({kind:'check-in',sessionId:work().surveys.activeSession.id,newTask:'Prepare notes',reflection:'Start early'});
	stores.world.getState().resourceStore.addResources({energy:1000});
	stores.world.getState().claimMilestone(1);
	const backup = readBackup(encodeBackup());
	await restoreBackup(backup);
	// Writes stay suspended until the simulated restart is hydrated.
	for (const store of [stores.world,stores.productivity]) {
		store.setState(store.getInitialState(),true);
		await store.persist.rehydrate();
	}
	resumeSaving();
	assert.equal(work().goals.incompleteHabits[0].title,'Stretch');
	assert.equal(work().goals.incompleteTasks[0].title,'Prepare notes');
	assert.equal(work().surveys.activeSession.checkIn.reflection,'Start early');
	assert.equal(stores.world.getState().claimMilestone(1),false);
});
