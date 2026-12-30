import { goalPower } from '@/data/calculations/formula-goal-multipliers';
import { apocalypseOutcome, possibleOutcomes, effectSeconds } from './apocalypse';
import { armageddonGate } from './progression';
import { calculateGreatSacrificeMultiplier, calculateSpellMultiplier } from '@/data/calculations/formula-resources';
import type { GoalMultiplierArchetype } from '@/types/goal-multiplier.types';
import { decimal, decimalMax, decimalMin } from '@/utils/decimal';
import { useProductionSpecialStore } from '../store-production-special/_useProductionSpecialStore';
import { getDeityLevels, useProductionStore } from '../store-production/_useProductionStore';
import { useStatsStore } from '../useStatsStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import { initialPrestigeState, type ApocalypseType, type PrestigeSlice, type PrestigeStoreState } from './prestige.types';
import { activeStreakCount } from '../store-online-progress/online-progress.formulas';

export const APOCALYPSE_GOAL_REQUIREMENTS: Partial<Record<ApocalypseType, readonly GoalMultiplierArchetype[]>> = {
	freeze: ['personal', 'scholar'],
	wrath: ['personal', 'athlete'],
	reincarnation: ['fellowship', 'scholar'],
	invasion: ['fellowship', 'entrepreneur'],
	roulette: ['entrepreneur', 'balanced'],
};

export const apocalypseUnlockCost = (completedApocalypses: readonly ApocalypseType[]) =>
	decimal(100).times(decimal(100).pow(completedApocalypses.filter(type => !['sacrifice', 'shadow'].includes(type)).length));

export function previewArmageddon(prestige: Pick<PrestigeStoreState, 'selectedApocalypse' | 'completedApocalypses' | 'apocalypseLevels'>) {
	const resources = useWorldStore.getState().resourceStore;
	const production = useProductionStore.getState();
	const deityLevels = getDeityLevels(production.levels, activeStreakCount() > 0);
	const apocalypse = prestige.selectedApocalypse;
	const enabled = prestige.completedApocalypses;
	const baseLevel = Math.max(1, prestige.apocalypseLevels.sacrifice ?? 0);
	const spellMultiplier = calculateSpellMultiplier(useProductionSpecialStore.getState().spells.activeSpells, 'armageddon');
	const level = baseLevel * calculateGreatSacrificeMultiplier(deityLevels.iapetus ?? 0, resources.resources.chaosEnergy);
	const populationAvailable = decimalMax(resources.resources.population, 0);
	const basePlasma = resources.totalThisArmageddon.energy
		.pow(1 / 3)
		.times(decimal(2).pow(level))
		.times(decimal(2).pow(deityLevels.hades ?? 0))
		.times(decimal(1).plus(resources.resources.chaosEnergy.sqrt().times(0.001 * (deityLevels.hyperion ?? 0))))
		.times(spellMultiplier);
	const goalStore = production.goalMultiplierStore;
	const factors: Partial<Record<ApocalypseType, ReturnType<typeof decimal>>> = {};
	let combinedMultiplier = decimal(1);
	for (const type of enabled) {
		const pair = APOCALYPSE_GOAL_REQUIREMENTS[type];
		if (!pair) continue;
		const product = pair.every(goalStore.isUnlocked)
			? pair.reduce((value, path) => value.times(goalPower(goalStore.xp[path], production.forgingStore.getGildMultiplier(path, 'goal')).max(1)), decimal(1))
			: decimal(1);
		const factor = product.pow(1 / 3).times(decimal(2).pow(prestige.apocalypseLevels[type] ?? 0));
		factors[type] = factor;
		combinedMultiplier = combinedMultiplier.times(factor);
	}
	const potential = basePlasma.times(combinedMultiplier);
	const shadow = apocalypse === 'shadow';
	const boosted = potential.times(shadow || apocalypse === 'roulette' ? 2 : 1);
	const actual = decimalMin(populationAvailable, boosted).max(0);
	const blocked = shadow && (resources.resources.darkEnergy.lt(1000) || potential.gte(populationAvailable));
	const outcomes = possibleOutcomes(apocalypse, enabled).map(type =>
		apocalypseOutcome(type, apocalypse === 'roulette', level, populationAvailable, actual));
	const casualties = outcomes.reduce((largest, entry) => decimalMax(largest, entry.casualties), decimal(0));
	return { actual, casualties, level, apocalypse, enabled, outcomes, factors, combinedMultiplier, blocked, capped: boosted.gte(populationAvailable) };
}

export const createArmageddonSlice: PrestigeSlice<'setSelectedApocalypse' | 'unlockApocalypse' | 'upgradeApocalypse' | 'respecApocalypseUpgrades' | 'commitArmageddon' | 'recordArmageddon' | 'recordApocalypse'> = (set, get) => ({
	setSelectedApocalypse: selectedApocalypse => {
		if (selectedApocalypse === 'shadow' || get().completedApocalypses.includes(selectedApocalypse)) set({ selectedApocalypse });
	},
	unlockApocalypse: type => {
		const state = get();
		if (state.completedApocalypses.includes(type)) return false;

		const goalLevels = useProductionStore.getState().goalMultiplierStore.levels;
		const requiredArchetypes = APOCALYPSE_GOAL_REQUIREMENTS[type];
		if (!requiredArchetypes?.length || !requiredArchetypes.every(archetype => goalLevels[archetype] >= 1)) return false;

		const cost = apocalypseUnlockCost(state.completedApocalypses);
		if (!useWorldStore.getState().resourceStore.spendResource('plasma', cost)) return false;
		set(current => ({
			selectedApocalypse: type,
			completedApocalypses: [...current.completedApocalypses, type],
			apocalypseLevels: { ...current.apocalypseLevels, [type]: 0 },
		}));
		return true;
	},
	upgradeApocalypse: type => {
		if (type === 'shadow') return false;
		const state = get();
		if (!state.completedApocalypses.includes(type)) return false;

		const level = state.apocalypseLevels[type] ?? 0;
		const darkPlasmaCost = type === 'sacrifice' ? decimal(5).times(decimal(5).pow(level)) : decimal(25).times(decimal(25).pow(level));
		const resources = useWorldStore.getState().resourceStore;
		if (type !== 'sacrifice' && resources.totalAllTime.plasma.lt(decimal(10_000).times(decimal(100).pow(level)))) return false;
		if (resources.resources.darkPlasma.lt(darkPlasmaCost)) return false;

		resources.spendResource('darkPlasma', darkPlasmaCost);
		set(current => ({ apocalypseLevels: { ...current.apocalypseLevels, [type]: level + 1 } }));
		return true;
	},
	respecApocalypseUpgrades: () => {
		const state = get();
		if (!useProductionStore.getState().isEffectActive('apocalypse-respec')) return false;
		const resources = useWorldStore.getState().resourceStore;
		const refund = (Object.entries(state.apocalypseLevels) as [ApocalypseType, number][]).reduce((total, [type, levels]) => {
			const base = type === 'sacrifice' ? decimal(5) : decimal(25);
			const growth = type === 'sacrifice' ? decimal(5) : decimal(25);
			const paidLevels = type === 'sacrifice' ? Math.max(0, levels - 1) : levels;
			const firstExponent = type === 'sacrifice' ? 1 : 0;
			return total.plus(paidLevels > 0 ? base.times(growth.pow(firstExponent)).times(growth.pow(paidLevels).minus(1)).div(growth.minus(1)) : 0);
		}, decimal(0));
		if (refund.lte(0)) return false;
		resources.addConvertedResource('darkPlasma', refund);
		set({ apocalypseLevels: initialPrestigeState().apocalypseLevels });
		return true;
	},
	commitArmageddon: () => {
		const world = useWorldStore.getState();
		if (world.optionsStore.gameMode === 'lock-in') return false;
		const resources = world.resourceStore;
		const { actual, outcomes, apocalypse, enabled, blocked } = previewArmageddon(get());
		if (blocked || !armageddonGate(resources, actual).ready) return false;
		const production = useProductionStore.getState();
		const outcome = outcomes.length === 1 ? outcomes[0] : outcomes[Math.floor(Math.random() * outcomes.length)];
		const { casualties, converted, type } = outcome;
		if (type === 'shadow' && !resources.spendResource('darkEnergy', resources.resources.darkEnergy)) return false;
		resources.addResource('plasma', actual);
		resources.addPopulation(casualties.neg(), casualties);
		if (type === 'reincarnation') world.populationStore.addZombies(converted);
		if (type === 'invasion') world.populationStore.addCyborgs(converted);

		world.destructionStore.applyArmageddonDestruction(outcome.damage);
		resources.resetForArmageddon();
		production.resetForArmageddon();
		production.setEffect('freeze-apocalypse', enabled.includes('freeze'));
		production.setEffect('wrath-apocalypse', enabled.includes('wrath'));
		production.setEffect('reincarnation-apocalypse', enabled.includes('reincarnation'));
		production.setEffect('invasion-apocalypse', enabled.includes('invasion'));
		production.setEffect('roulette-apocalypse', enabled.includes('roulette'));

		useStatsStore.getState().recordPrestige('armageddon');
		set(state => ({
			armageddonCount: state.armageddonCount + 1,
			aftermath: type === 'wrath' || type === 'freeze' || type === 'invasion'
				? { ...state.aftermath, [type]: Math.max(state.aftermath[type], effectSeconds * (outcome.doubled ? 2 : 1)) }
				: state.aftermath,
			selectedApocalypse: type === 'shadow' ? 'sacrifice' : apocalypse,
			lastApocalypse: { type, doubled: outcome.doubled, plasma: actual.toString(), lost: casualties.toString() },
			armageddonStartedAt: new Date().toISOString(),
			completedApocalypses: enabled,
		}));
		return true;
	},
	recordArmageddon: () => set(state => ({ armageddonCount: state.armageddonCount + 1 })),
	recordApocalypse: type => set(state => ({ completedApocalypses: [...new Set([...state.completedApocalypses, type])] })),
});
