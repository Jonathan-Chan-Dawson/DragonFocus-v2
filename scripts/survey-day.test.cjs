const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

// Local midnight, the UTC reward reset and daylight saving are distinct.
process.env.TZ = 'America/New_York';
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { productivity } = stores;
const survey = () => productivity.getState().surveys;
const tick = () => productivity.getState().goals.processMidnight();
const reload = (save = JSON.parse(JSON.stringify(productivity.getState()))) =>
	productivity.setState(productivity.persist.getOptions().merge(save, productivity.getInitialState()), true);

beforeEach(t => {
	t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-03-07T23:55:00Z') });
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	survey().reset();
});

test('UTC rewards roll over separately from a local survey day, including on foreground', t => {
	tick();
	survey().completeCheckIn({ reflection: 'Start here', priorityGoalId: 'read' });
	const session = survey().activeSession;
	t.mock.timers.tick(10 * 60_000);
	tick();
	assert.equal(productivity.getState().goals.lastMidnightDate, '2026-03-08');
	assert.equal(survey().activeSession, session);
	assert.equal(session.date, '2026-03-07');
	stores.offline.getState().markBackgrounded();
	reload();
	t.mock.timers.tick(5 * 3600_000);
	stores.online.getState().giveOfflineProgress();
	assert.equal(survey().activeSession.date, '2026-03-08');
	assert.equal(survey().checkInCompleted, false);
	assert.equal(survey().checkOutAvailable, false);
	assert.equal(survey().activeSession.checkIn, undefined);
	assert.equal(survey().archived[0].checkIn.reflection, 'Start here');
	assert.equal(survey().archived[0].checkIn.priorityGoalId, 'read');
	tick();
	assert.equal(survey().archived.length, 1);
});

test('edits keep or explicitly clear a priority and each cycle keeps its own record', () => {
	survey().completeCheckIn({ priorityGoalId: 'read', goalsAdded: 2 });
	survey().completeCheckIn({ reflection: 'Guided edit' });
	assert.equal(survey().activeSession.checkIn.priorityGoalId, 'read');
	survey().completeCheckIn({ priorityGoalId: undefined });
	assert.equal(survey().activeSession.checkIn.priorityGoalId, undefined);
	survey().completeCheckIn({ priorityGoalId: 'swim' });
	assert.equal(stores.stats.getState().checkIns, 1);
	assert.equal(survey().completeCheckOut(), true);
	assert.equal(survey().completeCheckOut(), false);
	survey().completeCheckIn();
	assert.equal(survey().activeSession.checkIn.priorityGoalId, undefined);
	assert.equal(survey().activeSession.checkIn.goalsAdded, 0);
	reload();
	assert.equal(survey().completeCheckOut(), true);
	assert.equal(survey().archived.length, 2);
	assert.equal(survey().archived[1].checkIn.priorityGoalId, 'swim');
	assert.equal(stores.stats.getState().checkIns, 2);
	assert.equal(stores.stats.getState().checkOuts, 2);
	assert.equal(survey().checkInStreak, 1);
	assert.equal(survey().checkOutStreak, 1);
});

test('an open second cycle preserves the first checkout streak across the 23-hour day', t => {
	assert.equal(survey().completeCheckOut({}, true), true);
	survey().completeCheckIn();
	assert.equal(survey().completeCheckOut(), true);
	survey().completeCheckIn();
	t.mock.timers.tick(6 * 3600_000);
	survey().completeCheckIn();
	assert.equal(survey().completeCheckOut(), true);
	t.mock.timers.tick(23 * 3600_000);
	survey().completeCheckIn();
	assert.equal(survey().completeCheckOut(), true);
	assert.equal(survey().activeSession.date, '2026-03-09');
	assert.equal(survey().checkInStreak, 3);
	assert.equal(survey().checkOutStreak, 3);
	assert.equal(survey().archived.length, 5);
});

test('submitting before a clock tick enforces today’s check-in and breaks only missed streaks', t => {
	survey().completeCheckIn();
	survey().completeCheckOut();
	t.mock.timers.tick(24 * 3600_000);
	assert.equal(survey().completeCheckOut(), false);
	survey().completeCheckIn();
	t.mock.timers.tick(24 * 3600_000);
	tick();
	assert.equal(survey().checkInStreak, 2);
	assert.equal(survey().checkOutStreak, 0);
	survey().completeCheckIn();
	survey().completeCheckOut();
	t.mock.timers.tick(48 * 3600_000);
	tick();
	assert.equal(survey().checkInStreak, 0);
	assert.equal(survey().checkOutStreak, 0);
	assert.equal(survey().archived.length, 3);
});

test('a UTC-keyed legacy check-in still belongs to the local evening it was submitted', t => {
	t.mock.timers.tick(10 * 60_000);
	survey().completeCheckIn({ reflection: 'Still Saturday' });
	const save = JSON.parse(JSON.stringify(productivity.getState()));
	delete save.surveys.activeSession.dateBasis;
	save.surveys.activeSession.date = '2026-03-08';
	reload(save);
	tick();
	assert.equal(survey().activeSession.date, '2026-03-07');
	assert.equal(survey().completeCheckOut(), true);
	assert.equal(survey().archived[0].checkIn.reflection, 'Still Saturday');
});
