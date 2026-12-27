import type { ForgeDefinition } from '@/types/production.types';

export const FORGES: ForgeDefinition[] = [
	{
		id: 'chaos-crucible-forge',
		name: "Chaos's Crucible",
		kind: 'forge',
		description: 'Gild up to three Amplifiers, one per level. Later levels strengthen each gild.',
		costs: [{ resource: 'plasma', base: '3', growthFactor: 3 }],
		unlocks: [{ metric: 'effect', effectId: 'chaos-crucible' }],
		persistsOnArmageddon: true,
		persistsOnTranscension: false,
		forgeTarget: 'amplifier',
	},
	{ id: 'chaos-forge-gilding', name: "Chaos's Forge", kind: 'forge', description: 'Gild Goal Multipliers to increase Goal Power. Each upgrade costs 10 times more Plasma.', costs: [{ resource: 'plasma', base: '10', growthFactor: 10 }], unlocks: [{ metric: 'effect', effectId: 'chaos-forge' }], persistsOnArmageddon: true, persistsOnTranscension: false, forgeTarget: 'goal' },
	{
		id: 'olympian-cyclopes-forge',
		name: 'Olympian Cyclopes Forge',
		kind: 'forge',
		description: 'Forge one Olympian per level up to three. Later levels strengthen them.',
		costs: [{ resource: 'anomaly', base: '125000', growthFactor: 4 }],
		unlocks: [{ metric: 'effect', effectId: 'cyclopes-forge' }],
		persistsOnArmageddon: true,
		persistsOnTranscension: true,
		forgeTarget: 'deity',
	},
	{
		id: 'titan-cyclopes-forge',
		name: 'Titan Cyclopes Forge',
		kind: 'forge',
		description: 'Forge one Titan per level up to three. Later levels strengthen them.',
		costs: [{ resource: 'anomaly', base: '250000', growthFactor: 4 }],
		unlocks: [{ metric: 'effect', effectId: 'cyclopes-forge' }],
		persistsOnArmageddon: true,
		persistsOnTranscension: true,
		forgeTarget: 'titan',
	},
];
