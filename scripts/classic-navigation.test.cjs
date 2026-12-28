const { beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices, useAppStore } = require('@/store/useAppStore');
const { visibleDestinations } = require('@/features/navigation/discovery');
const { createTask } = require('@/features/goals/create-task');
const { EARTH_TABS, earthSection } = require('@/components/pages/earth/earth-tabs');
const { LAIR_TABS, UPGRADE_TABS, PRODUCTION_TABS, PRESTIGE_TABS, SPECIAL_PRODUCTION_TABS } = require('@/components/pages/lair/lair-tabs');
const { ARCHIVE_TABS, RECORD_TABS } = require('@/components/pages/archives/archive-tabs');
const { PAGE_UNLOCK_NOTICE_BY_ID } = require('@/data/world-data/page-unlocks');
const { mergePersistedNestedState } = require('@/store/nested-slice');
const state = () => appStoreSlices.productivity.getState();

beforeEach(() => {
	for (const store of [useAppStore, ...Object.values(appStoreSlices)]) store.setState(store.getInitialState(), true);
});

test('old Earth links map to the three stable destinations', () => {
	assert.deepEqual(EARTH_TABS.map(tab => tab.id), ['command', 'active', 'focus']);
	for (const old of [undefined, 'today', 'surveys', 'command', 'unknown']) assert.equal(earthSection(old), 'command');
	assert.equal(earthSection('finished'), 'active');
	assert.equal(earthSection('hoard'), 'focus');
});

test('only one next lock is visible, including tied and out-of-order unlocks', () => {
	assert.deepEqual(visibleDestinations(LAIR_TABS, 0).map(tab => tab.id), ['nexus', 'production']);
	for (const tabs of [LAIR_TABS, PRODUCTION_TABS, UPGRADE_TABS, PRESTIGE_TABS, SPECIAL_PRODUCTION_TABS, ARCHIVE_TABS, RECORD_TABS]) {
		for (const stage of [0, 0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 8, 9, 10]) {
			const shown = visibleDestinations(tabs, stage);
			assert.deepEqual(shown.filter(tab => tab.unlockMilestone <= stage), tabs.filter(tab => tab.unlockMilestone <= stage));
			const next = tabs.filter(tab => tab.unlockMilestone > stage).sort((a, b) => a.unlockMilestone - b.unlockMilestone)[0];
			assert.deepEqual(shown.filter(tab => tab.unlockMilestone > stage), next ? [next] : []);
		}
	}
});

test('all navigation notices agree with the unlock of the page they announce', () => {
	for (const tab of [...LAIR_TABS, ...PRODUCTION_TABS, ...UPGRADE_TABS, ...PRESTIGE_TABS, ...SPECIAL_PRODUCTION_TABS, ...ARCHIVE_TABS, ...RECORD_TABS]) {
		if (tab.noticeId) assert.equal(PAGE_UNLOCK_NOTICE_BY_ID[tab.noticeId].milestone, tab.unlockMilestone, tab.id);
	}
});

test('adding a thought for later keeps current work pinned and the timer intact', () => {
	const work = createTask({ title: '  Read on the train  ', pin: true, archetype: 'scholar' });
	assert.equal(work.title, 'Read on the train');
	state().pomodoro.setPreferredMinutes(15);
	assert.equal(state().pomodoro.startCountdown(state().pomodoro.preferredMinutes), true);
	createTask({ title: 'Return book' });
	assert.equal(createTask({ title: ' ', pin: true }), undefined);
	assert.equal(state().goals.incompleteTasks.length, 2);
	assert.deepEqual(state().pomodoro.pinnedGoalIds, [work.id]);
	assert.equal(state().pomodoro.secondsRemaining, 900);
	state().pomodoro.tick(900);
	assert.equal(state().pomodoro.preferredMinutes, 15);
	assert.equal(state().goals.incompleteTasks.length, 2);
});

test('a pre-refinement timer save keeps its elapsed work and gets the default duration', () => {
	const old = { pomodoro: { status: 'count-up', elapsedSeconds: 216, pinnedGoalIds: ['saved'] } };
	const merged = mergePersistedNestedState(old, state(), ['pomodoro']);
	assert.equal(merged.pomodoro.preferredMinutes, 25);
	assert.equal(merged.pomodoro.elapsedSeconds, 216);
	assert.deepEqual(merged.pomodoro.pinnedGoalIds, ['saved']);
});
