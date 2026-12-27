import type { PantheonDefinition } from '@/types/production.types';

const titan = (id: string, name: string, description: string, effect: string, baseEffect: number, titanEquivalents = 1, maxLevel = 1, cost = '125', growth = 1): PantheonDefinition => ({
	id,
	name,
	kind: 'titan',
	description,
	effect,
	baseEffect,
	costs: [{ resource: 'anomaly', base: cost, growthFactor: growth }],
	unlocks: [{ metric: 'effect', effectId: 'titan-pantheon' }, ...(id === 'kronos' ? [] : [{ metric: 'titan-equivalents' as const, amount: titanEquivalents }])],
	maxLevel,
	persistsOnArmageddon: true,
	persistsOnTranscension: true,
});

export const TITANS: PantheonDefinition[] = [
	titan('kronos', 'Kronos', 'Generates Chaos Energy. Reduces Zeus’s base multiplier to ×2.5.', 'chaos-production', 1, 0, Number.POSITIVE_INFINITY, '250', 2),
	titan('oceanus', 'Oceanus', 'Adds 0.1% Dark Energy per square root of Chaos Energy.', 'chaos-dark-energy', 0.001, 2),
	titan('hyperion', 'Hyperion', 'Adds 0.1% Plasma per square root of Chaos Energy.', 'chaos-plasma', 0.001, 2),
	titan('iapetus', 'Iapetus', 'Chaos Energy strengthens Armageddon levels up to a limit.', 'armageddon-level', 0.05, 1),
	titan('coeus', 'Coeus', 'Chaos Energy strengthens Plasma Quantum boosts up to a limit.', 'quantum-plasma', 0.1, 1),
	titan('crius', 'Crius', 'Chaos Energy strengthens gilded Amplifiers and goals up to a limit.', 'gilds', 0.1, 1),
	titan('atlas', 'Atlas', 'Multiplies Chaos production by Titanomachy up to three times.', 'titanomachy-chaos', 1, 1, 3),
	titan('prometheus', 'Prometheus', 'Chaos Energy strengthens Zeus by up to ×5.', 'zeus-chaos', 0.2, 2),
	titan('rhea', 'Rhea', 'Adds 1% Population growth per Chaos Energy.', 'chaos-population', 0.01, 2),
	titan('themis', 'Themis', 'Lets gilded Goal Multipliers affect Chaos production.', 'goal-chaos', 1, 3),
	titan('mnemosyne', 'Mnemosyne', 'Unlocks Chaos Boost at level 1 and Chaos Gambit at level 2.', 'chaos-boost-unlock', 1, 1, 2),
	titan('phoebe', 'Phoebe', 'Adds 1% Chaos production per Crimson Shard.', 'shard-chaos', 0.01, 1),
	titan('tethys', 'Tethys', 'Quadruples flat Chaos production while a streak is active.', 'streak-chaos', 4, 1),
	titan('theia', 'Theia', 'The more Chaos Energy you hold, the higher your Fury threshold.', 'chaos-fury-threshold', 20, 1, 2),
];
