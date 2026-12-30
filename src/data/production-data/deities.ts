import type { PantheonDefinition } from '@/types/production.types';

const deity = (id: string, name: string, description: string, effect: string, baseEffect: number, cost: string, growth: number): PantheonDefinition => ({
	id,
	name,
	kind: 'deity',
	description,
	effect,
	baseEffect,
	costs: [{ resource: 'anomaly', base: cost, growthFactor: growth }],
	unlocks: [{ metric: 'effect', effectId: 'olympian-pantheon' }],
	persistsOnArmageddon: true,
	persistsOnTranscension: true,
});

export const DEITIES: PantheonDefinition[] = [
	deity('zeus', 'Zeus', 'Unlocks the other Olympians and doubles Lightning Rod output once. ×10 Energy per level before Titan effects.', 'energy-production', 10, '10', 1.4),
	deity('poseidon', 'Poseidon', 'Boosts Dark Energy from completed goals.', 'dark-energy-earned', 2, '5', 1.3),
	deity('hades', 'Hades', 'Boosts Plasma earned from Armageddon.', 'plasma-earned', 2, '5', 1.3),
	deity('hera', 'Hera', 'Multiplies Population growth by 10 per level.', 'population-growth', 10, '3', 1.2),
	deity('demeter', 'Demeter', 'Strengthens Population Efficiency and slows population loss.', 'population-energy', 1, '5', 1.3),
	deity('athena', 'Athena', 'Each level multiplies the Energy bonus from Shards by 1.5.', 'shard-efficiency', 1.5, '5', 1.1),
	deity('apollo', 'Apollo', 'Doubles Solar Panel output once. Strengthens session boosts except Calm Dragon.', 'pomodoro-boost', 2, '2', 1.5),
	deity('artemis', 'Artemis', 'Doubles Lunar Panel output once. Increases goal XP without changing Fury relief.', 'goal-xp', 2, '2', 1.5),
	deity('aphrodite', 'Aphrodite', 'Raises the Fury threshold. Completing goals calms your dragon more.', 'fury-control', 25, '1', 1.75),
	deity('hermes', 'Hermes', 'Unlocks discounts on producers and Amplifiers.', 'discount', 0.1, '3', 1.2),
	deity('dionysus', 'Dionysus', 'An active habit streak strengthens your other Olympians.', 'deity-streak', 1.1, '4', 1.5),
	deity('hestia', 'Hestia', 'Extends the frozen-streak repair window by 12 hours per level.', 'streak-window', 12, '5', 2),
	deity('hecate', 'Hecate', 'Unlocks Divine rolls and doubles luck per level. Spell strength scales with twice her level.', 'spell-luck', 2, '1', 1.75),
];
