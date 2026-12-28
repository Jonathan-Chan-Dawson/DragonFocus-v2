const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { LAIR_TABS, PRODUCTION_TABS, UPGRADE_TABS, PRESTIGE_TABS, SPECIAL_PRODUCTION_TABS, lairDestination } = require('@/components/pages/lair/lair-tabs');
const { nexusLine } = require('@/components/pages/lair/companion/voice');

test('Lair bookmarks preserve the old unlock levels and cannot select views from other sections', () => {
	assert.deepEqual(LAIR_TABS.map(tab => tab.id), ['nexus', 'production', 'upgrades', 'prestige']);
	assert.deepEqual(lairDestination('heart'), lairDestination('upgrades', 'heart'));
	assert.deepEqual(lairDestination('special'), lairDestination('production', 'special'));
	assert.equal(lairDestination('heart').view.unlockMilestone, 0.25);
	assert.equal(lairDestination('upgrades', 'amplifier').view.unlockMilestone, 1);
	assert.equal(lairDestination('special').view.unlockMilestone, 5);
	assert.equal(lairDestination('production', 'heart').view.id, 'producers');
	assert.equal(lairDestination('invalid').tab, 'nexus');
});

test('every unlock notice is reachable from its parent and opens no earlier than the parent', () => {
	for (const [id, children] of [['production', [...PRODUCTION_TABS, ...SPECIAL_PRODUCTION_TABS]], ['upgrades', UPGRADE_TABS], ['prestige', PRESTIGE_TABS]]) {
		const tab = LAIR_TABS.find(item => item.id === id);
		assert.deepEqual([...tab.childNoticeIds].sort(), children.map(item => item.noticeId).sort());
		assert.equal(tab.unlockMilestone, Math.min(...children.map(item => item.unlockMilestone)));
	}
});

test('a tap recalls a saved session from today without replacing active focus or break lines', () => {
	const now = new Date(2026, 11, 27, 16);
	const context = { stage: 'hatchling', status: 'idle', focused: 600, session: { count: 2, record: { date: '2026-12-27', completedSteps: 3 } } };
	assert.match(nexusLine(context, now), /3 steps/);
	assert.match(nexusLine({ ...context, status: 'countdown-break' }, now), /Rest/);
	assert.match(nexusLine({ ...context, status: 'countdown-active' }, now), /quiet/);
	assert.doesNotMatch(nexusLine(context, new Date(2026, 11, 28)), /3 steps/);
});

test('the displayed check-in bonus matches the production engine after a Type II upgrade', () => {
	const { appStoreSlices: { productivity, production } } = require('@/store/useAppStore');
	const { producerActivity } = require('@/components/pages/lair/producer-activity');
	const { PRODUCERS } = require('@/data/production-data');
	const { fleetContributions } = require('@/store/store-online-progress/createEnergyOnlineSlice');
	const solar = PRODUCERS.find(item => item.id === 'solar-panel');
	const { surveys } = productivity.getState();
	const { levels, setLevel } = production.getState();
	try {
		productivity.setState({ surveys: { ...surveys, checkInStreak: 4 } });
		setLevel(solar.id, 1);
		setLevel('solar-panel-special-upgrade', 2);
		const energy = fleetContributions('idle').producers[solar.id].amount;
		const bonus = energy.times(solar.tickInterval).minus(solar.baseProduction);
		assert.equal(bonus.toNumber(), 12);
		assert.match(producerActivity(solar, 2), /streak 4 · \+12 base Energy/);
	} finally {
		productivity.setState({ surveys });
		production.setState({ levels });
	}
});
