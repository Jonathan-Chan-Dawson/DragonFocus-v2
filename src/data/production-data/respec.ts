import type { ProductionItemBase } from '@/types/production.types';

const BASE_RESPEC: Omit<ProductionItemBase, 'id' | 'name' | 'description' | 'effectId' | 'costs'> = {
	kind: 'respec',
	unlocks: [{ metric: 'effect', effectId: 'titan-pantheon' }],
	maxLevel: 1,
	persistsOnArmageddon: true,
	persistsOnTranscension: true,
};

export const RESPEC_POWERS: ProductionItemBase[] = [
	{ ...BASE_RESPEC, id: 'respec-dark-energy', name: 'Respec Dark Energy', description: 'Reset Energy and producer upgrades. Recover Dark Energy and Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'dark-energy-respec' },
	{ ...BASE_RESPEC, id: 'respec-amplifiers', name: 'Respec Amplifiers', description: 'Reset Amplifiers and their gilds. Recover Energy and Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'amplifier-respec' },
	{ ...BASE_RESPEC, id: 'respec-goal-multipliers', name: 'Respec Goal Multipliers', description: 'Reset Goal Multipliers and gilds. Recover Dark Energy and Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'goal-multiplier-respec' },
	{ ...BASE_RESPEC, id: 'respec-boost-upgrades', name: 'Respec Boost Upgrades', description: 'Reset focus boosts. Recover Dark Energy and Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'boost-respec' },
	{ ...BASE_RESPEC, id: 'respec-apocalypse-upgrades', name: 'Respec Apocalypse Upgrades', description: 'Reset Apocalypse upgrades. Recover Dark Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'apocalypse-respec' },
	{ ...BASE_RESPEC, id: 'respec-primordial-monuments', name: 'Respec Primordial Monument Upgrades', description: 'Reset shrine upgrades and empty their fuel. Recover Plasma.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'primordial-monument-respec' },
	{ ...BASE_RESPEC, id: 'respec-pantheons', name: 'Respec Pantheons', description: 'Dismiss Olympians and Titans. Recover Anomalies.', costs: [], effectId: 'pantheon-respec' },
	{ ...BASE_RESPEC, id: 'respec-chaos-growths', name: 'Respec Chaos Growths', description: 'Reset Quantum Growths and Evolutions. Keep metamorphosis and recover Plasma, Dark Plasma and Quarks.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'chaos-respec' },
	{ ...BASE_RESPEC, id: 'respec-cyclopes-forge', name: 'Respec Cyclopes Forge', description: 'Reset both Cyclopes’ Forges. Recover Anomalies.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'forge-respec' },
];
