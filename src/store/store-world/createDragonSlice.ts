import { canNameDragon } from '@/data/world-data/dragon-growth';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { dragonClickBaseEnergy, earthClickPopulationGain } from '@/data/calculations/formula-game';
import { canPayToCalm } from '@/data/calculations/formula-resources';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { DRAGON_QUOTES } from '@/data/statistics-data/dragon-quotes';
import { worldMilestone } from '@/data/world-data/milestones';
import type { DragonFuryBand, DragonState } from '@/types/world.types';
import { decimal } from '@/utils/decimal';
import { useOnlineProgressStore } from '../store-online-progress/_useOnlineProgressStore';
import { activeStreakCount } from '../store-online-progress/online-progress.formulas';
import { usePrestigeStore } from '../store-prestige/_usePrestigeStore';
import { getDeityLevels, useProductionStore } from '../store-production/_useProductionStore';
import { useStatsStore } from '../useStatsStore';
import { useProductionSpecialStore } from '../store-production-special/_useProductionSpecialStore';
import { scopeNestedSlice } from '../nested-slice';
import type { WorldSlice, WorldStoreState } from './_useWorldStore';

export interface DragonStoreState {
	dragonSpawned: boolean;
	nexusIntroStep: number;
	angerShields: number;
	lastDragonQuote?: string;
	bestDragonAge: number;
	reviveGraceUntil?: string;
	spawnDragon: (name?: string) => boolean;
	dismissNexusIntro: () => void;
	renameDragon: (name: string) => boolean;
	getFuryBand: () => DragonFuryBand;
	buyAngerShields: (quantity?: number) => boolean;
	siphonFury: (amount?: number) => boolean;
	reviveDragon: () => boolean;
	clickDragon: () => DragonClickReward | undefined;
	clickWorld: () => string | undefined;
	setAngerShields: (amount: number) => void;
	recordDragonAge: (ageDays: number) => void;
	startReviveGrace: (seconds: number) => void;
	clearReviveGrace: () => void;
	reset: () => void;
}

export interface DragonClickReward {
	energy: string;
	fury: string;
	quote?: string;
}

export const tapFury = (level: number, mode: keyof typeof WORLD_CONSTANTS.gameModes.furyMultiplier) =>
	decimal(Math.max(0.01, 0.1 - level * 0.01)).times(WORLD_CONSTANTS.gameModes.furyMultiplier[mode]);

const initialState = () => ({
	dragonSpawned: false,
	nexusIntroStep: 0,
	angerShields: 0,
	lastDragonQuote: undefined as string | undefined,
	bestDragonAge: 0,
	reviveGraceUntil: undefined as string | undefined,
});

/** Manual mode exits and simulation deaths have the same cost and history. */
export const triggerDragonDeath = (world: WorldStoreState, reason: NonNullable<DragonState['deathReason']>) => {
	const resources = world.resourceStore;
	if (!resources.dragon.isAlive || !world.dragonStore.dragonSpawned) return false;
	const production = useProductionStore.getState();
	const prestige = usePrestigeStore.getState();
	const levels = getDeityLevels(production.levels, activeStreakCount() > 0);
	const titanomachy = prestige.titanomachyActive && production.isEffectActive('chaos-awakened') && !prestige.tartarusActive && levels.zeus > 0 && levels.kronos > 0;
	const diedAt = new Date().toISOString();
	const casualties = resources.resources.population.times(WORLD_CONSTANTS.dragon.supernovaPopulationLoss);
	resources.addPopulation(casualties.neg(), casualties);
	world.destructionStore.applyDragonMassDestruction(resources.dragon.ageDays, titanomachy ? 10 : 1);
	resources.setResource('chaosEnergy', resources.resources.chaosEnergy.div(10));
	resources.setDragon({ isAlive: false, deathReason: reason, lastDeathAt: diedAt });
	world.dragonStore.clearReviveGrace();
	prestige.setTitanomachyActive(false);
	const cause = reason === 'manual' ? 'Manual mode exit' : reason === 'fury' ? 'Fury Supernova' : 'Population collapse';
	useStatsStore.getState().recordDragonDeath({ name: resources.dragon.name, ageDays: resources.dragon.ageDays, stage: resources.dragon.stage, cause, diedAt, respawnAt: 'Manual revival required' });
	return true;
};

/** Canonical owner for dragon lifecycle, Fury controls, shields, and age state. */
export const createDragonSlice: WorldSlice<'dragonStore'> = (set, get) => {
	const { setSlice, getSlice, getRoot } = scopeNestedSlice<WorldStoreState, 'dragonStore', DragonStoreState>('dragonStore', set, get);

	return {
		dragonStore: {
			...initialState(),
			spawnDragon: name => {
		if (getSlice().dragonSpawned) return false;
		const dragonName = name?.trim();
		getRoot().resourceStore.setDragon({
			name: dragonName || WORLD_CONSTANTS.dragon.defaultName,
			isAlive: true,
			fury: decimal(0),
			deathReason: undefined,
			lastDeathAt: undefined,
		});
		setSlice({ dragonSpawned: true, nexusIntroStep: 3 });
		return true;
	},
	dismissNexusIntro: () => setSlice(state => ({ nexusIntroStep: Math.min(3, state.nexusIntroStep + 1) })),
	renameDragon: name => {
		const trimmed = name.trim();
		if (!trimmed || trimmed.length > 32 || !canNameDragon(getRoot().resourceStore.dragon.stage)) return false;
		getRoot().resourceStore.setDragon({ name: trimmed });
		return true;
	},
	getFuryBand: () => useOnlineProgressStore.getState().getFuryBand(),
	buyAngerShields: (quantity = 1) => {
		if (!canPayToCalm(getRoot().optionsStore.gameMode)) return false;
		const amount = Math.max(1, Math.floor(quantity));
		const resources = getRoot().resourceStore;
		const maxShields = Math.floor(resources.dragon.furyThreshold.toNumber());
		const available = Math.max(0, Math.min(amount, maxShields - getSlice().angerShields));
		const costPerShield = 1 + Math.floor(resources.dragon.ageDays / 30);
		if (!available || !resources.spendResource('shards', decimal(costPerShield).times(available))) return false;
		setSlice(state => ({ angerShields: state.angerShields + available }));
		return true;
	},
	siphonFury: (amount = 1) => {
		const resources = getRoot().resourceStore;
		const mode = getRoot().optionsStore.gameMode;
		if (!useProductionStore.getState().isEffectActive('typhon-siphon') || !canPayToCalm(mode)) return false;
		const reduction = decimal(Math.max(1, Math.floor(amount))).min(resources.resources.fury);
		const cost = reduction.times(1 + Math.floor(resources.dragon.ageDays / 30));
		if (reduction.lte(0) || !resources.spendResource('shards', cost)) return false;
		resources.setResource('fury', resources.resources.fury.minus(reduction));
		return true;
	},
	reviveDragon: () => {
		const resources = getRoot().resourceStore;
		if (resources.dragon.isAlive) return false;
		resources.setDragon({ isAlive: true, fury: decimal(0), deathReason: undefined });
		getSlice().startReviveGrace(WORLD_CONSTANTS.dragon.reviveGraceSeconds);
		setSlice({ lastDragonQuote: 'The Nexus answers. The dragon rises again.' });
		return true;
	},
	clickDragon: () => {
		const mode = getRoot().optionsStore.gameMode;
		if (mode === 'lock-in') return undefined;
		const resources = getRoot().resourceStore;
		const levels = useProductionStore.getState().levels;
		if (!getSlice().dragonSpawned || !resources.dragon.isAlive) return undefined;
		const lessAngry = levels['less-angry-clicks'] ?? 0;
		const base = dragonClickBaseEnergy(levels['bigger-clicks'] ?? 0, levels['double-clicks'] ?? 0, lessAngry);
		const fury = tapFury(lessAngry, mode);
		resources.addResources({ energy: base, fury });
		const bonusTicks = 0.2 * (levels['true-dragon-clicks'] ?? 0);
		const charge = useProductionSpecialStore.getState().crimsonHeart.charge;
		let energy = base;
		// Sample the active Heart after this tap's Fury. The bonus buys a fraction
		// of a production tick, so neither clock time nor Heart speed scales it.
		if (bonusTicks > 0 && charge > 0 && resources.resources.population.gt(0)) {
			const bonus = calculateProgressionPreview(charge).energyPerTick.times(bonusTicks);
			resources.addResource('energy', bonus);
			energy = energy.plus(bonus);
		}
		const milestone = worldMilestone(getRoot());
		const production = useProductionStore.getState();
		if (milestone !== production.unlockState.milestone) production.updateUnlockState({ milestone });
		const quote = DRAGON_QUOTES[Math.floor(Math.random() * DRAGON_QUOTES.length)];
		if (getRoot().optionsStore.nexusSettings.showDragonQuotes) setSlice({ lastDragonQuote: quote });
		return { energy: energy.toString(), fury: fury.toString(), quote };
	},
	clickWorld: () => {
		if (getRoot().optionsStore.gameMode === 'lock-in') return undefined;
		const resources = getRoot().resourceStore;
		if (!getSlice().dragonSpawned || !resources.dragon.isAlive) return undefined;
		const levels = useProductionStore.getState().levels;
		const startingPopulation = resources.resources.population;
		const baseGain = earthClickPopulationGain(levels['gaias-gift'] ?? 0);
		const populationAfterBase = startingPopulation.plus(baseGain);
		const level = levels['un-worldly-clicks'] ?? 0;
		const growthTicks = Math.min(1, level * 0.2);
		let finalPopulation = populationAfterBase;
		if (growthTicks > 0) {
			finalPopulation = useOnlineProgressStore.getState().calculatePopulationProgress({ initial: populationAfterBase, ticks: growthTicks, multiplier: 1 });
		}
		const gain = finalPopulation.minus(startingPopulation);
		resources.addPopulation(gain);
		return gain.toString();
	},
	setAngerShields: amount => setSlice({ angerShields: Math.max(0, amount) }),
	recordDragonAge: ageDays => {
		if (Number.isFinite(ageDays)) setSlice(state => ({ bestDragonAge: Math.max(state.bestDragonAge, ageDays) }));
	},
	startReviveGrace: seconds => {
		if (Number.isFinite(seconds) && seconds > 0) setSlice({ reviveGraceUntil: new Date(Date.now() + seconds * 1_000).toISOString() });
	},
	clearReviveGrace: () => setSlice({ reviveGraceUntil: undefined }),
	reset: () => setSlice(initialState()),
		},
	};
};
