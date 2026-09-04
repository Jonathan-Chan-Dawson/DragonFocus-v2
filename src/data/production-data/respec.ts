import type { ProductionItemBase } from '@/types/production.types';

const BASE_RESPEC: Omit<ProductionItemBase, 'id' | 'name' | 'description' | 'effectId' | 'costs'> = {
	kind: 'respec',
	unlocks: [{ metric: 'effect', effectId: 'titan-pantheon' }],
	maxLevel: 1,
	persistsOnArmageddon: true,
	persistsOnTranscension: true,
};

export const RESPEC_POWERS: ProductionItemBase[] = [
	{ ...BASE_RESPEC, id: 'respec-dark-energy', name: 'Respec Dark Energy', description: 'Respecs all Dark Energy and producer upgrades, refunding Dark Energy and Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'dark-energy-respec' },
	{ ...BASE_RESPEC, id: 'respec-amplifiers', name: 'Respec Amplifiers', description: 'Respecs amplifiers and amplifier gilds, refunding Energy and Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'amplifier-respec' },
	{ ...BASE_RESPEC, id: 'respec-goal-multipliers', name: 'Respec Goal Multipliers', description: 'Respecs Goal Multiplier upgrades and gilds, refunding Dark Energy and Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'goal-multiplier-respec' },
	{ ...BASE_RESPEC, id: 'respec-boost-upgrades', name: 'Respec Boost Upgrades', description: 'Respecs Pomodoro boost upgrades, refunding Dark Energy and Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'boost-respec' },
	{ ...BASE_RESPEC, id: 'respec-apocalypse-upgrades', name: 'Respec Apocalypse Upgrades', description: 'Respecs all Apocalypse upgrades, refunding Dark Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'apocalypse-respec' },
	{ ...BASE_RESPEC, id: 'respec-primordial-monuments', name: 'Respec Primordial Monument Upgrades', description: 'Respecs Primordial Monument upgrades and clears their fuel bars, refunding Plasma in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'primordial-monument-respec' },
	{ ...BASE_RESPEC, id: 'respec-pantheons', name: 'Respec Pantheons', description: 'Respecs all Deities and Titans, refunding Anomalies in full.', costs: [], effectId: 'pantheon-respec' },
	{ ...BASE_RESPEC, id: 'respec-chaos-growths', name: 'Respec Chaos Growths', description: 'Respecs Quantum Growths and Evolutions while keeping Metamorphosis, refunding Plasma, Dark Plasma, and Quarks in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'chaos-respec' },
	{ ...BASE_RESPEC, id: 'respec-cyclopes-forge', name: 'Respec Cyclopes Forge', description: 'Respecs both Cyclopes Forges, refunding Anomalies in full.', costs: [{ resource: 'anomaly', base: '5', growthFactor: 1 }], effectId: 'forge-respec' },
];
