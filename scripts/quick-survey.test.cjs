const { beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores, useAppStore } = require('@/store/useAppStore');
const { submitSurvey, surveyQuestions, surveySteps, surveyStepAction } = require('@/components/features/surveys/quick-actions');
const { migrateSurveyPreferences } = require('@/store/store-productivity/createSurveyPreferencesSlice');
const surveys = () => stores.productivity.getState().surveys;
const goals = () => stores.productivity.getState().goals;
const wallet = () => stores.world.getState().resourceStore;
const task = title => goals().addGoal({ type: 'task', title, difficulty: 'easy' }).id;
const submit = (kind, values) => submitSurvey({ kind, sessionId: surveys().activeSession.id, ...values });

beforeEach(() => {
	for (const store of [useAppStore, ...Object.values(stores)]) store.setState(store.getInitialState(), true);
	stores.world.getState().dragonStore.spawnDragon('Ember');
});

function selectMode(mode) {
	wallet().setDragon({ ageDays: 200 / 1440 });
	wallet().addResource('energy', 100_000);
	assert.ok(stores.world.getState().optionsStore.setGameMode(mode));
}

test('Skip follows the visible prompt, including reordered questions and unselected answers', () => {
	const empty = { mood: '', reflection: '  ', newTask: '', goalsAdded: 0, completed: [], undoIds: [] };
	const action = (questions, values = {}) => surveyStepAction(questions, { ...empty, ...values });
	assert.equal(action(['advice', 'mood'], { newTask: 'Read' }), 'Skip');
	assert.equal(action(['mood'], { mood: 'Calm' }), 'Next');
	assert.equal(action(['journal'], { mood: 'Calm' }), 'Skip');
	assert.equal(action(['journal'], { reflection: 'Great day' }), 'Next');
	assert.equal(action(['create-task', 'review-goals'], { newTask: '  ' }), 'Skip');
	assert.equal(action(['create-task', 'review-goals'], { newTask: 'Read' }), 'Next');
	assert.equal(action(['create-habit'], { goalsAdded: 1 }), 'Next');
	for (const values of [{ priority: 'a' }, { completed: ['b'] }, { undoIds: ['c'] }, { carry: 'd' }]) {
		assert.equal(action(['review-goals'], values), 'Next');
		assert.equal(action(['mood'], values), 'Skip');
	}
});

test('a check-in needs no mood, note or task', () => {
	assert.equal(submit('check-in'), undefined);
	assert.equal(surveys().checkInCompleted, true);
	assert.equal(surveys().checkOutAvailable, true);
	assert.equal(surveys().activeSession.checkIn.goalsAdded, 0);
	assert.equal(surveys().activeSession.checkIn.priorityGoalId, undefined);
	assert.equal(goals().incompleteTasks.length, 0);
});

test('extra questions honor the saved order, enabled prompts and previous guided setting', () => {
	const preferences = () => stores.productivity.getState().surveyPreferences;
	preferences().setQuestionEnabled('create-habit', true);
	preferences().setQuestionEnabled('journal', false);
	preferences().moveQuestion('mood', -1);
	preferences().setGuidedByDefault(true);
	assert.deepEqual(surveyQuestions('check-in', preferences(), preferences().guidedByDefault),
		['mood', 'advice', 'create-habit', 'create-task', 'review-goals']);
	assert.deepEqual(surveyQuestions('check-in', preferences(), false), ['mood', 'create-task', 'review-goals']);
	assert.deepEqual(surveyQuestions('check-out', preferences(), true), ['mood', 'advice', 'review-goals']);
	assert.deepEqual(surveyQuestions('check-out', preferences(), false), ['mood', 'review-goals']);
	assert.equal(preferences().guidedByDefault, true);
});

test('guided surveys group goal prompts, omit empty steps and allow a blank survey', () => {
	const prefs = stores.productivity.getState().surveyPreferences;
	assert.equal(prefs.layout, 'guided');
	assert.deepEqual(surveySteps('check-in', prefs, false, true), [['mood'], ['create-task', 'review-goals'], ['journal']]);
	assert.deepEqual(surveySteps('check-out', prefs, true, true), [['advice', 'mood'], ['review-goals'], ['journal']]);
	assert.deepEqual(surveySteps('check-out', prefs, false, false), [['mood'], ['journal']]);
	assert.deepEqual(surveySteps('check-in', { ...prefs, emotions: [] }, false, false), [['create-task'], ['journal']]);
	for (const question of prefs.questionOrder) prefs.setQuestionEnabled(question, false);
	assert.deepEqual(surveySteps('check-in', stores.productivity.getState().surveyPreferences, false, false), [[]]);
});

test('survey layout is independent of extra prompts and preserves custom order across migration', () => {
	const prefs = () => stores.productivity.getState().surveyPreferences;
	prefs().setGuidedByDefault(true);
	prefs().setQuestionEnabled('create-habit', true);
	prefs().moveQuestion('journal', -1);
	const steps = [['advice', 'mood'], ['create-habit', 'create-task'], ['journal'], ['review-goals']];
	assert.deepEqual(surveySteps('check-in', prefs(), true, true), steps);
	prefs().setLayout('scroll');
	const saved = migrateSurveyPreferences(JSON.parse(JSON.stringify(prefs())));
	assert.equal(saved.layout, 'scroll');
	assert.equal(saved.guidedByDefault, true);
	assert.deepEqual(surveySteps('check-in', saved, true, true), [steps.flat()]);
	assert.deepEqual(surveySteps('check-out', saved, false, true), [['mood', 'journal', 'review-goals']]);
	delete saved.layout;
	assert.equal(migrateSurveyPreferences(saved).layout, 'guided');
	prefs().reset();
	assert.equal(prefs().layout, 'guided');
});

test('expanded check-in counts editor additions alongside a new priority without duplicating edits', () => {
	const habit = goals().addGoal({ type: 'habit', title: 'Stretch' });
	assert.equal(submit('check-in', { goalsAdded: 1, newTask: 'Prepare notes', reflection: '  Start early  ' }), undefined);
	assert.equal(surveys().activeSession.checkIn.goalsAdded, 2);
	assert.equal(surveys().activeSession.checkIn.reflection, 'Start early');
	assert.equal(submit('check-in', { priorityGoalId: habit.id }), undefined);
	assert.equal(surveys().activeSession.checkIn.goalsAdded, 2);
	assert.equal(surveys().activeSession.checkIn.priorityGoalId, habit.id);
	assert.equal(stores.stats.getState().checkIns, 1);
});

test('check-out validates all changes before undoing pending goals and collecting the rest', () => {
	submit('check-in');
	const pending = task('Accidental completion');
	const selected = task('Ready');
	assert.ok(goals().completeGoal(pending));
	assert.match(submit('check-out', { undoIds: [pending], completedIds: ['gone'] }), /review/i);
	assert.match(submit('check-out', { undoIds: ['gone'], completedIds: [selected] }), /review/i);
	assert.deepEqual(goals().pendingHarvestIds, [pending]);
	assert.equal(goals().getGoal(selected).status, 'incomplete');
	assert.equal(submit('check-out', { undoIds: [pending], completedIds: [selected] }), undefined);
	assert.equal(goals().getGoal(pending).status, 'incomplete');
	assert.deepEqual(goals().archived.map(goal => goal.id), [selected]);
	assert.equal(surveys().archived[0].checkOut.goalsHarvested, 1);
});

test('a new task becomes the priority and editing the plan keeps one check-in', () => {
	const existing = task('Walk');
	assert.equal(submit('check-in', { newTask: '  Read a chapter  ', pillar: 'scholar', mood: 'calm' }), undefined);
	const first = surveys().activeSession.checkIn;
	const created = goals().getGoal(first.priorityGoalId);
	assert.equal(created.title, 'Read a chapter');
	assert.equal(created.archetype, 'scholar');
	assert.equal(first.goalsAdded, 1);
	assert.equal(first.mood, 'calm');
	assert.equal(submit('check-in', { priorityGoalId: existing, reflection: 'After lunch' }), undefined);
	const edited = surveys().activeSession.checkIn;
	assert.equal(edited.priorityGoalId, existing);
	assert.equal(edited.goalsAdded, 1);
	assert.equal(edited.reflection, 'After lunch');
	assert.equal(goals().incompleteTasks.length, 2);
	assert.equal(stores.stats.getState().checkIns, 1);
	assert.equal(surveys().checkInStreak, 1);
});

test('choosing an existing priority keeps the typed task and does not pin either item', () => {
	const priorityGoalId = task('Stretch');
	assert.equal(submit('check-in', { newTask: 'Read', prioritizeNewTask: false, priorityGoalId }), undefined);
	assert.equal(surveys().activeSession.checkIn.priorityGoalId, priorityGoalId);
	assert.equal(surveys().activeSession.checkIn.goalsAdded, 1);
	assert.ok(goals().incompleteTasks.some(goal => goal.title === 'Read'));
	assert.deepEqual(stores.productivity.getState().pomodoro.pinnedGoalIds, []);
});

test('check-out marks only selected tasks, collects pending rewards and saves the total once', () => {
	assert.equal(submit('check-in'), undefined);
	const pending = task('Notes');
	const selected = task('Sketch');
	const later = task('Revise');
	assert.ok(goals().completeGoal(pending));
	assert.equal(submit('check-out', { completedIds: [selected], reflection: 'Drew the map' }), undefined);
	assert.deepEqual(goals().archived.map(goal => goal.id).sort(), [pending, selected].sort());
	assert.deepEqual(goals().pendingHarvestIds, []);
	assert.deepEqual(goals().incompleteTasks.map(goal => goal.id), [later]);
	const saved = surveys().archived[0].checkOut;
	assert.equal(saved.goalsHarvested, 2);
	assert.equal(saved.rewards.xp, '14');
	assert.equal(saved.reflection, 'Drew the map');
	const paid = wallet().resources.darkEnergy;
	assert.match(submit('check-out', { completedIds: [later] }), /\S/);
	assert.equal(goals().getGoal(later).status, 'incomplete');
	assert.ok(wallet().resources.darkEnergy.eq(paid));
	assert.equal(surveys().archived.length, 1);
	assert.equal(stores.stats.getState().checkOuts, 1);
});

test('Hard checks the prerequisite before changing tasks or collecting rewards', () => {
	selectMode('hard');
	useAppStore.getState().setRequireDailyCheckIn(false);
	const pending = task('First');
	const selected = task('Second');
	assert.ok(goals().completeGoal(pending));
	assert.match(submit('check-out', { completedIds: [selected] }), /\S/);
	assert.deepEqual(goals().pendingHarvestIds, [pending]);
	assert.equal(goals().getGoal(selected).status, 'incomplete');
	assert.ok(wallet().resources.darkEnergy.eq(0));
	assert.equal(surveys().checkOutCompleted, false);
});

test('an optional check-in allows a standalone check-out, even with no tasks', () => {
	useAppStore.getState().setRequireDailyCheckIn(false);
	assert.equal(submit('check-out'), undefined);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(surveys().checkOutCompleted, true);
	assert.equal(surveys().archived[0].checkOut.goalsHarvested, 0);
});

test('a changed selection or unfinished checklist leaves all selected goals untouched', () => {
	assert.equal(submit('check-in'), undefined);
	const selected = task('Outline');
	const blocked = goals().addGoal({ type: 'task', title: 'Send', subgoals: [{ id: 'one', title: 'Proofread' }] });
	for (const invalid of [blocked.id, 'removed']) {
		assert.match(submit('check-out', { completedIds: [selected, invalid] }), /\S/);
		assert.equal(goals().getGoal(selected).status, 'incomplete');
		assert.deepEqual(goals().pendingHarvestIds, []);
		assert.equal(surveys().checkOutCompleted, false);
	}
});

test('task capacity and the completion rate limit fail before a partial submission', () => {
	const ids = Array.from({ length: goals().maxTasks }, (_, i) => task('Task ' + i));
	assert.match(submit('check-in', { newTask: 'Over the limit' }), /\S/);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(submit('check-in', { priorityGoalId: ids[0] }), undefined);
	// The check-in ritual already consumed one of the 20 completions in 30 seconds.
	assert.match(submit('check-out', { completedIds: ids }), /\S/);
	assert.equal(goals().incompleteTasks.length, ids.length);
	assert.deepEqual(goals().pendingHarvestIds, []);
	assert.equal(surveys().checkOutCompleted, false);
});

test('Lock-In records completed work and defers the task and both ritual rewards', () => {
	selectMode('lock-in');
	const id = task('Stretch');
	assert.equal(submit('check-in', { priorityGoalId: id }), undefined);
	assert.equal(submit('check-out', { completedIds: [id] }), undefined);
	assert.equal(surveys().activeSession.checkOut.goalsHarvested, 0);
	assert.equal(goals().getGoal(id).status, 'completed');
	assert.equal(goals().pendingHarvestIds.length, 3);
	assert.ok(goals().pendingHarvestIds.includes(id));
	assert.ok(wallet().resources.darkEnergy.eq(0));
});

test('a form left open overnight cannot create a task or submit yesterday’s plan', t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 6, 10, 23, 59).getTime() });
	surveys().reset();
	const sessionId = surveys().activeSession.id;
	t.mock.timers.tick(120_000);
	assert.match(submit('check-in', { sessionId, newTask: 'Old draft' }), /\S/);
	assert.equal(goals().incompleteTasks.length, 0);
	assert.equal(surveys().checkInCompleted, false);
	assert.equal(stores.stats.getState().checkIns, 0);
});

test('survey tooltips preview current rewards without granting them or offering a second payout', () => {
	for (const kind of ['check-in', 'check-out']) {
		const id = 'survey-' + kind;
		const before = wallet().resources;
		const forecast = goals().previewSurveyReward(id);
		assert.ok(forecast);
		assert.equal(wallet().resources, before);
		assert.equal(submit(kind), undefined);
		assert.ok(wallet().resources.darkEnergy.minus(before.darkEnergy).eq(forecast.darkEnergy));
		// A survey can also trigger unrelated achievement payouts.
		const receipt = goals().specialRewardNotifications.at(-1);
		assert.equal(receipt.specialKind, id);
		assert.deepEqual(receipt.reward, forecast);
		assert.ok(wallet().resources.shards.minus(before.shards).gte(forecast.shards));
		assert.equal(goals().previewSurveyReward(id), undefined);
	}
});

test('survey tooltips respect the shared daily shard limit', () => {
	const rewardDate = new Date().toISOString().slice(0, 10);
	stores.productivity.setState({ goals: { ...goals(), shardHarvestDate: rewardDate, shardsHarvestedToday: 10000 } });
	assert.equal(goals().previewSurveyReward('survey-check-in').shards, '0');
});
