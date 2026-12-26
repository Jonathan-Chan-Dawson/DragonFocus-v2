const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { expeditionId, journey } = require('@/components/pages/earth/expeditions/journey');

const { productivity } = stores;
const goals = () => productivity.getState().goals;
const timer = () => productivity.getState().pomodoro;
const trip = () => journey(goals(), timer());

beforeEach(t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 4, 12).getTime() });
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
});

function focus(t, ...ids) {
	assert.ok(timer().startCountdown(1, 'pomodoro', ids));
	t.mock.timers.tick(60_000);
	timer().tick(60);
	return timer().focusHistory[0];
}

test('only distinct saved sessions on the chosen goal reveal chapters, in order', t => {
	const task = goals().addGoal({ type: 'task', title: 'Plan trip' });
	const other = goals().addGoal({ type: 'task', title: 'Pack' });
	focus(t, task.id);
	timer().pinGoal(other.id);
	timer().setExpedition(expeditionId(task));
	focus(t, other.id);
	focus(t);
	timer().startCountUp('stopwatch', [task.id]);
	timer().tick(20);
	timer().endSession(false);
	timer().startBreak('short');
	timer().tick(300);
	assert.equal(trip().sessions.length, 0);
	const first = focus(t, task.id, other.id, task.id);
	const second = focus(t, task.id);
	const save = JSON.parse(JSON.stringify(productivity.getState()));
	save.pomodoro.focusHistory.push(first);
	productivity.setState(productivity.persist.getOptions().merge(save, productivity.getInitialState()), true);
	assert.equal(trip().complete, false);
	assert.deepEqual(trip().sessions.map(entry => entry.id), [first.id, second.id]);
	const third = focus(t, task.id);
	focus(t, task.id);
	assert.ok(trip().complete);
	assert.deepEqual(trip().sessions.map(entry => entry.id), [first.id, second.id, third.id]);
	assert.deepEqual(timer().pinnedGoalIds, [other.id]);
	assert.equal(goals().getGoal(task.id).status, 'incomplete');
	timer().setExpedition(task.id);
	assert.equal(trip().sessions.length, 0);
});

test('a recurring habit keeps the journey through completion, undo and its next occurrence', t => {
	const habit = goals().addGoal({ type: 'habit', title: 'Stretch' });
	timer().setExpedition(expeditionId(habit));
	focus(t, habit.id);
	assert.ok(goals().completeGoal(habit.id));
	assert.equal(trip().active, undefined);
	assert.ok(trip().scheduled.scheduledFor);
	assert.ok(goals().restoreGoal(habit.id));
	assert.equal(trip().active.id, habit.id);
	assert.ok(goals().completeGoal(habit.id));
	t.mock.timers.tick(86_400_000);
	goals().processMidnight();
	const next = trip().active;
	assert.notEqual(next.id, habit.id);
	assert.equal(expeditionId(next), habit.id);
	focus(t, next.id);
	assert.equal(trip().sessions.length, 2);
});

test('removing the goal preserves recorded work, leaving clears only the selection, full reset clears both', t => {
	const task = goals().addGoal({ type: 'task', title: 'Private project' });
	timer().setExpedition(task.id);
	focus(t, task.id);
	goals().removeGoal(task.id);
	assert.equal(trip().goal, undefined);
	assert.equal(trip().sessions.length, 1);
	timer().setExpedition();
	assert.equal(trip(), undefined);
	assert.equal(timer().focusHistory.length, 1);
	const another = goals().addGoal({ type: 'task', title: 'Try again' });
	timer().setExpedition(another.id);
	productivity.getState().resetProductivity();
	assert.equal(trip(), undefined);
	assert.equal(timer().focusHistory.length, 0);
});
