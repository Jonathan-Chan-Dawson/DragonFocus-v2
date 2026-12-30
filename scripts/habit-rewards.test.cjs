const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

process.env.TZ = 'America/New_York';
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { activeStreakCount } = require('@/store/store-online-progress/online-progress.formulas');
const { effectiveHecateLevel } = require('@/store/store-production-special/createSpellsSlice');
const goals = () => stores.productivity.getState().goals;
const hour = 3_600_000;

beforeEach(t => {
	t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-03-06T23:55:00Z') });
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	stores.productivity.getState().resetProductivity();
});

test('an active series contributes once through completion, undo, harvest and rest days', t => {
	stores.production.getState().setLevel('hecate', 1);
	stores.production.getState().setLevel('dionysus', 1);
	const habit = goals().addGoal({ type: 'habit', title: 'Read', repeat: 'weekdays' });
	goals().updateGoal(habit.id, { streakState: 'active', streak: 4 });
	assert.equal(activeStreakCount(), 4);
	assert.ok(goals().completeGoal(habit.id));
	assert.equal(activeStreakCount(), 5);
	assert.equal(effectiveHecateLevel(), 1.1);
	assert.ok(goals().restoreGoal(habit.id));
	assert.equal(activeStreakCount(), 4);
	assert.ok(goals().completeGoal(habit.id));
	assert.ok(goals().harvestGoal(habit.id, 'easy'));
	t.mock.timers.tick(24 * hour);
	goals().processMidnight();
	assert.equal(goals().incompleteHabits.length, 0);
	assert.equal(activeStreakCount(), 5);
	t.mock.timers.tick(48 * hour);
	goals().processMidnight();
	assert.equal(goals().scheduledHabits.length, 0);
	assert.equal(activeStreakCount(), 5);
	assert.ok(goals().completeGoal(goals().incompleteHabits[0].id));
	assert.equal(activeStreakCount(), 6);
});

test('missed habits freeze at local midnight and stay cracked until resolved', t => {
	const habit = goals().addGoal({ type: 'habit', title: 'Swim' });
	goals().updateGoal(habit.id, { streakState: 'active', streak: 2 });
	goals().processMidnight();
	t.mock.timers.tick(5 * 60_000);
	goals().processMidnight();
	assert.equal(activeStreakCount(), 2);
	t.mock.timers.tick(5 * hour);
	goals().processMidnight();
	assert.equal(goals().getGoal(habit.id).streakState, 'frozen');
	assert.equal(activeStreakCount(), 0);
	for (const hours of [24, 23]) {
		t.mock.timers.tick(hours * hour);
		goals().processMidnight();
		assert.equal(goals().getGoal(habit.id).streakState, 'cracked');
	}
});

test('manual and automatic harvests share one UTC shard allowance across local midnight', t => {
	goals().processMidnight();
	goals().setAutoHarvest(true);
	const habit = goals().addGoal({ type: 'habit', title: 'Walk' });
	goals().updateGoal(habit.id, { streakState: 'active', streak: 60 });
	assert.ok(goals().completeGoal(habit.id));
	t.mock.timers.tick(5 * 60_000);
	stores.productivity.getState().surveys.completeCheckIn();
	assert.equal(goals().shardsHarvestedToday, 1);
	goals().processMidnight();
	assert.equal(goals().harvestRewardNotifications[0].reward.shards, '49');
	assert.equal(goals().shardsHarvestedToday, 50);
	t.mock.timers.tick(5 * hour);
	goals().processMidnight();
	assert.equal(goals().shardsHarvestedToday, 50);
	assert.equal(goals().harvestRewardNotifications.length, 1);
	t.mock.timers.tick(19 * hour);
	goals().processMidnight();
	assert.equal(goals().shardsHarvestedToday, 0);
});

test('offline auto-harvest uses the replayed UTC date even if the device clock is a day ahead', t => {
	goals().processMidnight();
	goals().setAutoHarvest(true);
	const habit = goals().addGoal({ type: 'habit', title: 'Stretch' });
	goals().updateGoal(habit.id, { streakState: 'active', streak: 7 });
	assert.ok(goals().completeGoal(habit.id));
	t.mock.timers.tick(48 * hour);
	const boundary = new Date('2026-03-07T00:00:00Z');
	goals().processMidnight(boundary);
	assert.equal(goals().archived[0].archivedAt, boundary.toISOString());
	assert.equal(goals().shardHarvestDate, '2026-03-07');
	assert.equal(goals().shardsHarvestedToday, 7);
	goals().processMidnight();
	assert.equal(goals().shardHarvestDate, '2026-03-08');
	assert.equal(goals().shardsHarvestedToday, 0);
	assert.equal(goals().harvestRewardNotifications.length, 1);
});
