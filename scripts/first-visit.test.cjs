const { beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores, useAppStore } = require('@/store/useAppStore');
const { beginJourney } = require('@/features/first-visit');
const { createTapBurst } = require('@/features/tap-burst');
const { submitSurvey } = require('@/components/features/surveys/quick-actions');
const world = stores.world.getState;
const data = stores.productivity.getState;
const surveys = () => data().surveys;
const submit = (kind, fields = {}) => submitSurvey({ kind, sessionId: surveys().activeSession.id, ...fields });

beforeEach(() => {
	for (const store of [useAppStore, ...Object.values(stores)]) store.setState(store.getInitialState(), true);
});

test('an Easy player reaches the egg directly without a false check-in or changing returning preferences', () => {
	assert.ok(beginJourney());
	assert.equal(world().resourceStore.dragon.name, 'Unnamed Dragon');
	assert.ok(world().dragonStore.dragonSpawned);
	assert.equal(useAppStore.getState().requireDailyCheckIn, false);
	assert.equal(data().surveyPreferences.layout, 'scroll');
	assert.equal(data().surveyPreferences.questionOrder[0], 'review-goals');
	assert.equal(surveys().checkInStreak, 0);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(world().dragonStore.clickDragon().energy, '1');
	useAppStore.getState().setRequireDailyCheckIn(true);
	data().surveyPreferences.setLayout('guided');
	assert.equal(beginJourney(), false);
	assert.equal(useAppStore.getState().requireDailyCheckIn, true);
	assert.equal(data().surveyPreferences.layout, 'guided');
	assert.equal(world().resourceStore.dragon.name, 'Unnamed Dragon');
});

test('unnamed first dragon, immediate timer, and a standalone checkout', () => {
	beginJourney();
	assert.equal(world().resourceStore.dragon.name, 'Unnamed Dragon');
	assert.ok(data().pomodoro.startCountdown(5, 'pomodoro'));
	stores.online.getState().tickWorld(300);
	stores.online.getState().tickWorld(1);
	assert.ok(world().resourceStore.totalAllTime.energy.eq(50));
	assert.ok(stores.production.getState().purchase('solar-panel'));
	assert.ok(world().resourceStore.resources.energy.eq(40));
	assert.equal(submit('check-out'), undefined);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(surveys().checkOutCompleted, true);
	assert.match(submit('check-out'), /already/);
});

test('resuming a draft never grants rewards or creates a duplicate task, and midnight expires it', t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 4, 14, 23, 59) });
	beginJourney();
	surveys().resetDaily();
	const id = surveys().activeSession.id;
	surveys().saveDraft(id, 'check-in', { newTask: 'Review notes', reflection: 'Section 1' });
	const config = stores.productivity.persist.getOptions();
	const reload = config.merge(JSON.parse(JSON.stringify(data())), stores.productivity.getInitialState());
	stores.productivity.setState(reload, true);
	assert.equal(surveys().drafts['check-in'].newTask, 'Review notes');
	assert.equal(data().goals.incompleteTasks.length, 0);
	assert.equal(surveys().checkInStreak, 0);
	assert.equal(submit('check-in', { newTask: 'Review notes' }), undefined);
	assert.equal(surveys().drafts['check-in'], undefined);
	const task = data().goals.incompleteTasks[0];
	assert.equal(surveys().activeSession.checkIn.priorityGoalId, task.id);
	surveys().saveDraft(id, 'check-out', { reflection: 'more' });
	t.mock.timers.tick(61000);
	surveys().resetDaily();
	surveys().saveDraft(id, 'check-in', { newTask: 'late' });
	assert.deepEqual(surveys().drafts, {});
	assert.equal(data().goals.incompleteTasks.length, 1);
	assert.equal(surveys().archived.length, 1);
});

test('checkout offers one existing task tomorrow only, without changing the deadline or creating a goal', t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 12, 21) });
	beginJourney();
	surveys().resetDaily();
	const goal = data().goals.addGoal({ type: 'task', title: 'Outline', difficulty: 'easy' });
	assert.match(submit('check-out', { carry: goal.id, completedIds: [goal.id] }), /changed/);
	assert.equal(data().goals.incompleteTasks.length, 1);
	assert.equal(submit('check-out', { carry: goal.id }), undefined);
	t.mock.timers.tick(6 * 3600000);
	surveys().resetDaily();
	assert.equal(surveys().activeSession.suggestedGoalId, goal.id);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(data().goals.incompleteTasks[0].dueAt, goal.dueAt);
	assert.equal(data().goals.incompleteTasks.length, 1);
	t.mock.timers.tick(24 * 3600000);
	surveys().resetDaily();
	assert.equal(surveys().activeSession.suggestedGoalId, undefined);
});

test('1,000 taps in a simulated second keep all Energy, limit updates and stop after inactivity', t => {
	t.mock.timers.enable({ apis: ['Date','setTimeout'], now: 100 });
	beginJourney();
	let updates = 0, pulses = 0, latest;
	const burst = createTapBurst(value => { updates++; latest = value; }, () => pulses++);
	for (let i = 0; i < 1000; i++) {
		const result = world().dragonStore.clickDragon();
		burst.add(result.energy, result.fury);
		t.mock.timers.tick(1);
	}
	assert.ok(latest.gain.eq(1000));
	assert.ok(world().resourceStore.resources.energy.eq(1000));
	assert.ok(Math.abs(latest.fury.toNumber()-100) < 1e-7);
	assert.ok(updates <= 11);
	assert.ok(pulses <= 4);
	t.mock.timers.tick(1200);
	assert.equal(latest, undefined);
	burst.add('7');
	assert.ok(latest.gain.eq(7));
	burst.dispose();
	const count = updates;
	t.mock.timers.tick(2000);
	assert.equal(updates, count);
});

test('rapid Earth taps show one combined gain matching the real population change', t => {
	t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 500 });
	beginJourney();
	const before = world().resourceStore.resources.population;
	let latest, updates = 0;
	const burst = createTapBurst(value => { latest = value; updates++; }, () => {});
	for (let i = 0; i < 1000; i++) burst.add(world().dragonStore.clickWorld());
	t.mock.timers.tick(100);
	assert.equal(updates, 2);
	assert.ok(latest.gain.gt(0));
	assert.ok(latest.gain.eq(world().resourceStore.resources.population.minus(before)));
	burst.dispose();
});

test('age ticks hatch the egg independently of Energy and unlock naming at Great Wyrm', () => {
	beginJourney();
	const { setDragon, addResource, addResources } = world().resourceStore;
	addResource('energy', 50);
	addResources({ energy: '1e444' });
	world().dragonStore.clickDragon();
	assert.equal(world().resourceStore.dragon.stage, 'egg');
	setDragon({ ageDays: 1499 / 86400 });
	stores.online.getState().tickWorld(1);
	assert.equal(world().resourceStore.dragon.stage, 'hatchling');
	setDragon({ ageDays: 364 });
	assert.equal(world().dragonStore.renameDragon('Cinder'), false);
	setDragon({ ageDays: 365 });
	assert.equal(world().dragonStore.renameDragon('Cinder'), true);
	assert.equal(world().resourceStore.dragon.name, 'Cinder');
});

test('double age reaches the same hatch point in half the time and age labels stay readable', () => {
	const { formatDragonAge } = require('@/data/world-data/dragon-growth');
	beginJourney();
	stores.production.setState({ isEffectActive: id => id === 'fates-timer' });
	world().resourceStore.setDragon({ ageDays: 1498 / 86400 });
	stores.online.getState().tickWorld(1);
	assert.equal(world().resourceStore.dragon.stage, 'hatchling');
	assert.equal(formatDragonAge(world().resourceStore.dragon.ageDays), '25m');
	assert.equal(formatDragonAge(1.5), '1d 12h');
	assert.equal(formatDragonAge(365), '365d');
});

test('loading a legacy dragon keeps earned forms and names and advances by age alone', () => {
	const { merge } = stores.world.persist.getOptions();
	const current = stores.world.getInitialState();
	const restore = (stage, energy, ageDays = 0) => merge({ resourceStore: { dragon: { stage, ageDays, name: 'Nova' }, totalAllTime: { energy } } }, current).resourceStore.dragon;
	assert.equal(restore('great-wyrm', '5').stage, 'great-wyrm');
	assert.equal(restore('great-wyrm', '5').name, 'Nova');
	assert.equal(restore('egg', '1e444').stage, 'egg');
	assert.equal(restore('egg', '0', 730).stage, 'absolute-chaos-overlord');
});
