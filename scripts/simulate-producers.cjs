// node scripts/simulate-producers.cjs
// Controlled five-year late-game experiment. Never reads or writes a player's save.
require('./test-runtime.cjs');
const assert = require('node:assert/strict');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { AMPLIFIERS, AMPLIFIER_UNLOCK_LEVEL, PRODUCTION_BY_ID, PRODUCERS, DEITIES, TITANS } = require('@/data/production-data');
const { calculateGeometricCost } = require('@/data/calculations/formula-production');
const { milestoneForEnergy } = require('@/data/world-data/milestones');
const { decimal } = require('@/utils/decimal');
const { fleetContributions } = require('@/store/store-online-progress/createEnergyOnlineSlice');
const fuser = 'deity-powered-fuser';
const resonance = fuser + '-special-upgrade';
const livePrice = PRODUCTION_BY_ID[resonance].costs[0].growthFactor;

// Buy as many whole levels as the allocation permits, using the live geometric price.
function invest(id, budget, growthFactor = PRODUCTION_BY_ID[id].costs[0].growthFactor) {
	const { levels, setLevel } = stores.production.getState();
	const owned = levels[id] ?? 0;
	const price = { ...PRODUCTION_BY_ID[id].costs[0], growthFactor };
	const first = calculateGeometricCost(price, owned, 1);
	if (budget.lt(first)) return decimal(0);
	const estimate = budget.div(first).times(growthFactor - 1).plus(1).log10() / Math.log10(growthFactor);
	let count = Math.max(1, Math.floor(estimate));
	while (count > 1 && calculateGeometricCost(price, owned, count).gt(budget)) count--;
	while (calculateGeometricCost(price, owned, count + 1).lte(budget)) count++;
	setLevel(id, owned + count);
	return calculateGeometricCost(price, owned, count);
}

function simulate(members, minutes, growth, transformed, dailyDark, wide = false, shopDays = 7) {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	const { setLevel, producerStore } = stores.production.getState();
	for (const god of [...DEITIES, ...TITANS].slice(0, members)) setLevel(god.id, 1);
	const buildings = wide ? PRODUCERS.map(p => p.id) : ['solar-panel', 'time-machine', fuser];
	const equipment = [...buildings, ...AMPLIFIERS.map(a => a.id)];
	for (const id of buildings) setLevel(id, 100);
	// Permanent transformations retained after a previous Transcension, no carried evolutions.
	const progress = Object.fromEntries(transformed.map(id => [id, { metamorphosed: true, evolutions: 0, quantumGrowths: 0, durability: 100 }]));
	stores.production.setState({ producerStore: { ...producerStore, progress } });
	const engine = stores.online.getState();
	let lifetime = decimal('1e25'), wallet = decimal(0), dark = decimal(0);
	const result = { members, minutes, growth, buildings: buildings.length, morphs: transformed.length, dailyDark, shopDays, M100: '-' };
	for (let day = 1; day <= 365 * 5; day++) {
		const seconds = minutes * 60;
		stores.productivity.setState({ surveys: { ...stores.productivity.getState().surveys, checkInStreak: day, checkOutStreak: day } });
		stores.stats.setState({ pomodoroSeconds: seconds * day, totalGoalsCompleted: 5 * day });
		// Isolate producer and amplifier compounding at fixed Heart charge. No other global multipliers.
		const gain = engine.calculateProducerEnergy(seconds, 100, 'pomodoro').times(engine.calculateAmplification());
		assert.ok(Number.isFinite(gain.log10()));
		lifetime = lifetime.plus(gain);
		wallet = wallet.plus(gain);
		dark = dark.plus(dailyDark);
		if (day % shopDays === 0) {
			const share = wallet.div(equipment.length);
			for (const id of equipment) {
				const index = AMPLIFIERS.findIndex(a => a.id === id);
				if (index > 0 && !(stores.production.getState().levels[AMPLIFIERS[index - 1].id] >= AMPLIFIER_UNLOCK_LEVEL)) break;
				wallet = wallet.minus(invest(id, share));
			}
			dark = dark.minus(invest(resonance, dark, growth));
		}
		const milestone = milestoneForEnergy(lifetime);
		if (milestone === 100 && result.M100 === '-') result.M100 = day;
		if (day % 365 === 0) result['year' + day / 365] = 'M' + milestone + ' / e' + Math.floor(lifetime.log10());
	}
	result.level = stores.production.getState().levels[resonance] ?? 0;
	result.fuserShare = fleetContributions('pomodoro').producers[fuser].percent.toFixed(2);
	return result;
}

const solar = ['solar-panel'];
const all = [...solar, 'time-machine', fuser];
console.table([
	simulate(5, 25, livePrice, solar, 1e5),
	simulate(15, 50, livePrice, solar, 1e7),
	simulate(27, 100, livePrice, [], 1e8),
	...[...new Set([1.2, 2, 3, 5, 6, 7, 10, livePrice])].map(price => simulate(27, 100, price, all, 1e8)),
	simulate(27, 100, livePrice, [...all, 'lunar-panel', 'hydro-dam'], 1e8, true),
	simulate(27, 100, livePrice, all, 1e12),
	simulate(27, 100, livePrice, all, 1e8, false, 1),
	simulate(27, 100, livePrice, all, 1e8, false, 30),
]);
