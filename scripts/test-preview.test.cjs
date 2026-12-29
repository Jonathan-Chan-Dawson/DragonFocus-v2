const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { useDevelopmentStore } = require('@/store/store-development/_useDevelopmentStore');
const { localTestingEnabled } = require('@/store/store-development/local-testing');
const { previewMilestones } = require('@/store/store-development/preview-milestones');
const { worldMilestone } = require('@/data/world-data/milestones');

test('milestone testing requires an opted-in local origin, Dev Mode and a live dragon', () => {
	const world = stores.world.getState;
	const { temporaryCheats } = useDevelopmentStore.getState();
	const savedWindow = globalThis.window;
	const previousPort = process.env.EXPO_PUBLIC_LOCAL_TEST_PORT;
	try {
		globalThis.window = { location: { hostname: 'localhost', port: '4199' } };
		delete process.env.EXPO_PUBLIC_LOCAL_TEST_PORT;
		assert.equal(localTestingEnabled(), false);
		process.env.EXPO_PUBLIC_LOCAL_TEST_PORT = '4199';
		globalThis.window.location.hostname = 'example.org';
		assert.equal(localTestingEnabled(), false);
		globalThis.window.location.hostname = 'localhost';
		globalThis.window.location.port = '4198';
		assert.equal(localTestingEnabled(), false);
		globalThis.window.location.port = '4199';
		assert.equal(localTestingEnabled(), true);
		temporaryCheats.setEnabled(true);
		assert.equal(previewMilestones(), false);
		assert.ok(world().dragonStore.spawnDragon());
		temporaryCheats.setEnabled(false);
		assert.equal(previewMilestones(), false);
		temporaryCheats.setEnabled(true);
		assert.equal(previewMilestones(), true);
		assert.equal(worldMilestone(world()), 100);
		const energy = world().resourceStore.totalAllTime.energy;
		assert.equal(previewMilestones(), true);
		assert.ok(world().resourceStore.totalAllTime.energy.eq(energy));
	} finally {
		temporaryCheats.reset();
		globalThis.window = savedWindow;
		if (previousPort === undefined) delete process.env.EXPO_PUBLIC_LOCAL_TEST_PORT;
		else process.env.EXPO_PUBLIC_LOCAL_TEST_PORT = previousPort;
	}
});
