const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { useDevelopmentStore } = require('@/store/store-development/_useDevelopmentStore');
const { setTestSpeed, useTestClock } = require('@/store/store-development/test-clock');
const { createProgressClock } = require('@/store/progress-clock');
const { projectBalance } = require('@/store/store-development/balance-preview');
const { moodIcon, quickMoods } = require('@/constants/mood-icons');
const { migrateSurveyPreferences } = require('@/store/store-productivity/createSurveyPreferencesSlice');
const { guideSearch } = require('@/components/pages/tutorial/guide-search');

test('custom feelings keep icons through migration and quick picks through edits', () => {
	const prefs = () => stores.productivity.getState().surveyPreferences;
	assert.ok(prefs().addEmotion('  At   peace ', 'moon'));
	assert.equal(prefs().addEmotion('at peace', 'fire'), false);
	prefs().togglePinnedMood('At peace');
	prefs().setMoodIcon('At peace', 'waves');
	const loaded = migrateSurveyPreferences(prefs());
	assert.equal(moodIcon('At peace', loaded.moodIcons), 'waves');
	assert.equal(quickMoods(loaded.emotions, loaded.pinnedMoods)[0], 'At peace');
	prefs().removeEmotion('At peace');
	assert.deepEqual(prefs().pinnedMoods, []);
	assert.equal(moodIcon('At peace', prefs().moodIcons), 'waves');
	assert.deepEqual(migrateSurveyPreferences({ ...loaded, moodIcons: undefined, pinnedMoods: undefined }).pinnedMoods, []);
});

test('guide finds upgrade names, evolved forms and lessons', () => {
	assert.ok(guideSearch('pantheon resonance').items.some(item => item.id === 'deity-powered-fuser-special-upgrade'));
	assert.ok(guideSearch('ouroboros').items.some(item => item.id === 'deity-powered-fuser'));
	assert.ok(guideSearch('type II').lessons.some(row => row.chapter.id === 'upgrades'));
});

test('five-year projection accounts for breaks separately and leaves production unchanged', () => {
	const before = stores.production.getState();
	const run = projectBalance(1825, 4, 25, 27, 5, 1e8);
	assert.equal(run.played, 1825 * 115 * 60);
	assert.equal(run.focused, 1825 * 100 * 60);
	assert.equal(run.level, 5);
	assert.ok(run.energy.gt(0));
	assert.equal(stores.production.getState(), before);
});

test('accelerated foreground timer stops at expiry and excludes paused time, idle and background', t => {
	t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 25, 20).getTime() });
	const dev = useDevelopmentStore.getState().temporaryCheats;
	dev.setEnabled(true);
	setTestSpeed(60);
	assert.equal(useTestClock.getState().speed, 1);
	globalThis.__DEV__ = true;
	const clock = createProgressClock(stores);
	t.after(() => { clock.stop(); dev.setEnabled(false); globalThis.__DEV__ = false; });
	const timer = () => stores.productivity.getState().pomodoro;
	clock.resume();
	setTestSpeed(60);
	timer().startCountdown(1, 'pomodoro');
	t.mock.timers.tick(500);
	timer().pause();
	assert.equal(timer().elapsedSeconds, 30);
	t.mock.timers.tick(1000);
	timer().resume();
	t.mock.timers.tick(1000);
	clock.advance();
	assert.equal(stores.stats.getState().pomodoroSeconds, 60);
	assert.equal(useTestClock.getState().played, 150);
	assert.equal(useTestClock.getState().focused, 60);
	assert.equal(useTestClock.getState().real, 2.5);
	clock.suspend();
	assert.equal(useTestClock.getState().speed, 1);
});
