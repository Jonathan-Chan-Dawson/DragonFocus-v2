import { calculateExponentialGrowth, calculateGeometricCost, equipmentCost } from '@/data/calculations/formula-production';
import { DEITIES, PRODUCERS_BY_ID, PRODUCTION_ITEMS, TITANS } from '@/data/production-data';
import type { ProductionEffectId, ProductionItem } from '@/types/production.types';
import type { SpendableResourceId } from '@/types/resources.types';
import { decimal } from '@/utils/decimal';
import { scopeNestedSlice } from '../nested-slice';
import { useProductionSpecialStore } from '../store-production-special/_useProductionSpecialStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import type { ProductionSlice, ProductionStoreState } from './_useProductionStore';
import { getEvolutionSerumCost, getQuantumGrowthCost } from './createProducerSlice';

export type RespecPowerId = 'dark-energy' | 'amplifiers' | 'goal-multipliers' | 'boost-upgrades' | 'primordial-monuments' | 'pantheons' | 'chaos-growths' | 'cyclopes-forge';

const RESPEC_EFFECTS: Record<RespecPowerId, ProductionEffectId> = {
	'dark-energy': 'dark-energy-respec',
	amplifiers: 'amplifier-respec',
	'goal-multipliers': 'goal-multiplier-respec',
	'boost-upgrades': 'boost-respec',
	'primordial-monuments': 'primordial-monument-respec',
	pantheons: 'pantheon-respec',
	'chaos-growths': 'chaos-respec',
	'cyclopes-forge': 'forge-respec',
};

const fullRefund = (item: ProductionItem, production: ProductionStoreState, resources: readonly SpendableResourceId[]) => {
	const level = production.levels[item.id] ?? 0;
	const paidLevel = production.paidCostLevels[item.id] ?? 0;
	for (const cost of item.costs) {
		if (!resources.includes(cost.resource)) continue;
		const refundedLevels = item.oneTimeUntilTranscension?.includes(cost.resource) ? Math.max(level, paidLevel) : level;
		const refund = item.kind === 'amplifier'
			? equipmentCost(cost, 0, refundedLevels, production.energyDiscounts[item.id])
			: calculateGeometricCost(cost, 0, refundedLevels);
		useWorldStore.getState().resourceStore.addConvertedResource(cost.resource, refund);
	}
};

const itemsMatching = (predicate: (item: ProductionItem) => boolean, production: ProductionStoreState) => {
	return PRODUCTION_ITEMS.filter(item => predicate(item) && ((production.levels[item.id] ?? 0) > 0 || (production.paidCostLevels[item.id] ?? 0) > 0));
};

const refundAndClear = (items: readonly ProductionItem[], resources: readonly SpendableResourceId[], production: ProductionStoreState) => {
	if (!items.length) return false;
	for (const item of items) fullRefund(item, production, resources);
	production.clearItems(items.map(item => item.id));
	return true;
};

const refundPantheons = (production: ProductionStoreState) => {
	const deityCount = DEITIES.filter(item => (production.levels[item.id] ?? 0) > 0).length;
	let refund = Array.from({ length: deityCount }, (_, index) => decimal(Math.floor(Math.pow(2.5, index))))
		.reduce((total, cost) => total.plus(cost), decimal(0));
	for (const deity of DEITIES) {
		const upgradeCount = Math.max(0, (production.levels[deity.id] ?? 0) - 1);
		for (let upgrade = 0; upgrade < upgradeCount; upgrade += 1) refund = refund.plus(calculateExponentialGrowth(deity.costs[0], upgrade).floor());
	}
	const kronos = TITANS.find(item => item.id === 'kronos');
	for (let level = 0; kronos && level < (production.levels.kronos ?? 0); level += 1) refund = refund.plus(calculateExponentialGrowth(kronos.costs[0], level).floor());
	const titanEquivalents = TITANS.filter(item => item.id !== 'kronos').reduce((total, item) => total + (production.levels[item.id] ?? 0), 0);
	for (let equivalent = 0; equivalent < titanEquivalents; equivalent += 1) refund = refund.plus(decimal(125).times(decimal(2).pow(equivalent)).floor());
	if (refund.lte(0)) return false;
	useWorldStore.getState().resourceStore.addConvertedResource('anomaly', refund);
	production.clearItems([...DEITIES, ...TITANS].map(item => item.id));
	return true;
};

const hasRespecProgress = (power: RespecPowerId, production: ProductionStoreState) => {
	switch (power) {
		case 'dark-energy': return itemsMatching(item => item.kind === 'producer-upgrade' || (item.kind === 'energy-upgrade' && item.costs.some(cost => cost.resource === 'darkEnergy')), production).length > 0;
		case 'amplifiers': return itemsMatching(item => item.kind === 'amplifier' || item.id === 'chaos-crucible-forge', production).length > 0;
		case 'goal-multipliers': return Object.values(production.goalMultiplierStore.upgradeLevels).some(level => level > 0) || itemsMatching(item => item.kind === 'goal-multiplier' || item.id === 'chaos-forge-gilding', production).length > 0;
		case 'boost-upgrades': return itemsMatching(item => item.kind === 'pomodoro-boost', production).length > 0;
		case 'primordial-monuments': return FUELABLE_MONUMENTS_HAVE_PROGRESS();
		case 'pantheons': return [...DEITIES, ...TITANS].some(item => (production.levels[item.id] ?? 0) > 0);
		case 'chaos-growths': return Object.values(production.producerStore.progress).some(entry => entry.quantumGrowths > 0 || entry.evolutions > 0);
		case 'cyclopes-forge': return itemsMatching(item => item.id === 'olympian-cyclopes-forge' || item.id === 'titan-cyclopes-forge', production).length > 0;
	}
};

/** Respec powers are permanent unlocks and refund their eligible purchases in full. */
export interface RespecStoreState {
	lastRespecAt?: string;
	lastRespecPower?: RespecPowerId;
	canRespec: (power: RespecPowerId) => boolean;
	performRespec: (power: RespecPowerId) => boolean;
	reset: () => void;
}

const initialState = () => ({ lastRespecAt: undefined as string | undefined, lastRespecPower: undefined as RespecPowerId | undefined });

export const createRespecSlice: ProductionSlice<'respecStore'> = (set, get) => {
	const { setSlice, getSlice, getRoot } = scopeNestedSlice<ProductionStoreState, 'respecStore', RespecStoreState>('respecStore', set, get);

	return {
		respecStore: {
			...initialState(),
			canRespec: power => {
		const production = getRoot();
		return production.isEffectActive('titan-pantheon') && production.isEffectActive(RESPEC_EFFECTS[power]) && hasRespecProgress(power, production);
	},
	performRespec: power => {
		if (!getSlice().canRespec(power)) return false;

		const production = getRoot();
		let completed = false;
		switch (power) {
			case 'dark-energy':
				completed = refundAndClear(
					itemsMatching(item => item.kind === 'producer-upgrade' || (item.kind === 'energy-upgrade' && item.costs.some(cost => cost.resource === 'darkEnergy')), production),
					['darkEnergy', 'plasma'],
					production,
				);
				break;
			case 'amplifiers':
				completed = refundAndClear(
					itemsMatching(item => item.kind === 'amplifier' || item.id === 'chaos-crucible-forge', production),
					['energy', 'plasma'],
					production,
				);
				if (completed) production.forgingStore.clearGilds('amplifier');
				break;
			case 'goal-multipliers': {
				const upgrades = production.goalMultiplierStore;
				const upgradeRefund = upgrades.respecUpgrades();
				const legacyItems = itemsMatching(item => item.kind === 'goal-multiplier' || item.id === 'chaos-forge-gilding', production);
				const refundedLegacyItems = refundAndClear(legacyItems, ['darkEnergy', 'plasma'], production);
				completed = !upgradeRefund.eq(0) || refundedLegacyItems;
				if (!upgradeRefund.eq(0)) useWorldStore.getState().resourceStore.addConvertedResource('darkEnergy', upgradeRefund);
				break;
			}
			case 'boost-upgrades':
				completed = refundAndClear(
					itemsMatching(item => item.kind === 'pomodoro-boost', production),
					['darkEnergy', 'plasma'],
					production,
				);
				break;
			case 'primordial-monuments':
				completed = FUELABLE_MONUMENTS_HAVE_PROGRESS();
				if (completed) useProductionSpecialStore.getState().monuments.respecMonumentUpgrades();
				break;
			case 'pantheons':
				completed = refundPantheons(production);
				if (completed) {
					production.forgingStore.clearForgedTargets('deity');
					production.forgingStore.clearForgedTargets('titan');
				}
				break;
			case 'chaos-growths': {
				const progress = production.producerStore.progress;
				const resources = useWorldStore.getState().resourceStore;
				completed = Object.values(progress).some(entry => entry.quantumGrowths > 0 || entry.evolutions > 0);
				if (completed) {
					// Replay every growth and serum cost before charging the respec fee.
					for (const [id, entry] of Object.entries(progress)) {
						const producer = PRODUCERS_BY_ID[id];
						if (!producer) continue;

						for (let growth = 0; growth < entry.quantumGrowths; growth += 1) {
							const cost = getQuantumGrowthCost(producer, growth);
							resources.addConvertedResource(cost.plasmaResource, cost.plasma);
							resources.addConvertedResource(cost.quarkResource, cost.quarks);
						}
						for (let evolution = 1; evolution <= entry.evolutions; evolution += 1) {
							const serum = getEvolutionSerumCost(producer, evolution);
							resources.addConvertedResource('darkPlasma', serum.darkPlasma);
							resources.addConvertedResource('quarks', serum.quarks);
						}
					}
					production.producerStore.resetGrowthsAndEvolutions();
				}
				break;
			}
			case 'cyclopes-forge':
				completed = refundAndClear(
					itemsMatching(item => item.id === 'olympian-cyclopes-forge' || item.id === 'titan-cyclopes-forge', production),
					['anomaly'],
					production,
				);
				if (completed) {
					production.forgingStore.clearForgedTargets('deity');
					production.forgingStore.clearForgedTargets('titan');
				}
				break;
		}

		if (!completed) return false;
		setSlice({ lastRespecAt: new Date().toISOString(), lastRespecPower: power });
		return true;
	},
	reset: () => setSlice(initialState()),
		},
	};
};

const FUELABLE_MONUMENTS_HAVE_PROGRESS = () => {
	const monuments = useProductionSpecialStore.getState().monuments;
	return Object.values(monuments.fuelSeconds).some(seconds => seconds > 0) || Object.values(monuments.upgradeLevels).some(level => level > 1);
};
