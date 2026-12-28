const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { ARCHIVE_TABS, archiveRoute } = require('@/components/pages/archives/archive-tabs');
const { journalEntries } = require('@/components/pages/archives/journal-entries');
const { GOVERNMENT_LOGS, declassifiedLogs } = require('@/data/world-data/government-logs');

test('four Archive tabs keep prior links and gate each Records destination', () => {
	assert.deepEqual(ARCHIVE_TABS.map(item => item.label), ['Journal', 'Records', 'Secrets', 'Market']);
	assert.equal(archiveRoute().tab, 'journal');
	assert.deepEqual(archiveRoute('logs'), archiveRoute('journal'));
	assert.equal(archiveRoute('journal').unlockMilestone, 1);
	assert.deepEqual(archiveRoute('secret'), archiveRoute('secrets'));
	assert.equal(archiveRoute('market').unlockMilestone, 3);
	for (const [id, milestone] of [['achievements', 1], ['statistics', 1], ['pact', 2], ['graveyard', 3]]) {
		const route = archiveRoute(id);
		assert.equal(route.tab, 'records');
		assert.equal(route.record.id, id);
		assert.equal(route.record.unlockMilestone, milestone);
	}
});

test('journal shows a completed check-in immediately, excluding drafts and duplicate check-outs', () => {
	const first = { id: 'one', date: '2026-06-01', checkOut: { reflection: 'Done' } };
	const activeSession = { id: 'two', date: first.date, checkIn: { reflection: 'One more' }, checkOut: { goalsHarvested: 2 } };
	const state = { activeSession, archived: [first], checkInCompleted: false, checkOutCompleted: false };
	assert.deepEqual(journalEntries(state), [first]);
	const entries = journalEntries({ ...state, checkInCompleted: true });
	assert.deepEqual(entries.map(item => item.id), ['two', 'one']);
	assert.equal(entries[0].checkIn.reflection, 'One more');
	assert.equal(entries[0].checkOut, undefined);
	assert.equal(activeSession.checkOut.goalsHarvested, 2);
	const archived = [activeSession, first];
	assert.deepEqual(journalEntries({ ...state, archived, checkInCompleted: true, checkOutCompleted: true }), archived);
});

test('report attachments follow the same clearance as their files and fit a reading card', () => {
	assert.deepEqual(declassifiedLogs(100, false).map(file => file.id), ['nexus-directive']);
	for (const [index, file] of GOVERNMENT_LOGS.entries()) {
		assert.deepEqual(declassifiedLogs(file.milestone, true), GOVERNMENT_LOGS.slice(0, index + 1));
		assert.ok(!declassifiedLogs(file.milestone - 0.01, true).includes(file));
		const [label, copy] = file.attachment;
		assert.ok(label && copy && copy.length <= 150, file.id);
	}
});
