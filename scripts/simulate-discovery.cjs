// Run with node scripts/simulate-discovery.cjs. Uses the isolated test stores.
require('./test-runtime.cjs');
const assert = require('node:assert/strict');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { MILESTONES, milestoneForEnergy, worldMilestone } = require('@/data/world-data/milestones');
const { AMPLIFIERS } = require('@/data/production-data');
const world = stores.world.getState;
const shop = stores.production.getState;
const timer = () => stores.productivity.getState().pomodoro;
const energy = () => world().resourceStore.totalAllTime.energy;
const items = ['wind-turbine', 'solar-panel', ...AMPLIFIERS.slice(0, 8).map(item => item.id)];

function freshSave() {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	assert.ok(world().dragonStore.spawnDragon());
}

function advance(seconds) {
	stores.online.getState().tickWorld(seconds);
	const milestone = worldMilestone(world());
	for (const row of MILESTONES) {
		if (row.id > milestone) break;
		if (!world().claimedMilestones.includes(row.id)) world().claimMilestone(row.id);
	}
}

function buyAffordable() {
	if (worldMilestone(world()) < 0.25) return;
	for (let i = 0; i < 10; i++) {
		const candidates = items.filter(id => shop().canPurchase(id));
		const next = candidates.sort((a, b) => shop().getCost(a).toNumber() - shop().getCost(b).toNumber())[0];
		if (!next) break;
		assert.ok(shop().purchase(next));
	}
}

const results = [];
function report(pattern, minutes) {
	results.push({ pattern, minutes, energy: energy().toString(), energyOnly: milestoneForEnergy(energy()), discovery: worldMilestone(world()) });
}

for (const duration of [1, 5, 25]) {
	freshSave();
	for (let elapsed = duration; elapsed <= 100; elapsed += duration) {
		assert.ok(timer().startCountdown(duration, 'pomodoro'));
		advance(duration * 60);
		advance(1);
		buyAffordable();
		if ([10, 25, 50, 100].includes(elapsed)) report(duration + ' min sessions', elapsed);
	}
}

// Isolate shopping frequency. Every run starts from the same taps and purchases,
// uses the same 25-minute timer, and advances in identical ten-second steps.
for (const interval of [1500, 300, 60, 10]) {
	freshSave();
	for (let i = 0; i < 50; i++) world().dragonStore.clickDragon();
	buyAffordable();
	assert.ok(timer().startCountdown(25, 'pomodoro'));
	for (let elapsed = 10; elapsed <= 1500; elapsed += 10) {
		advance(10);
		if (elapsed % interval === 0) buyAffordable();
	}
	report('Shop every ' + interval + ' sec', 25);
}
console.table(results);
