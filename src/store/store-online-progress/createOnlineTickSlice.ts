import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { armageddonPower, naturalPopulationScale } from '@/data/calculations/formula-game';
import { calculateAverageCrimsonHeartCharge, calculateFuryChange, calculateShieldAbsorption, calculateTimedSpellMultiplier, calculateTitanomachyMultiplier, isFuryPaused } from '@/data/calculations/formula-resources';
import { SPECIAL_GENERATORS } from '@/data/production-data';
import { worldMilestone } from '@/data/world-data/milestones';
import type { Goal } from '@/types/goals.types';
import type { ActiveSpell, AppActivity, Spell } from '@/types/world.types';
import { decimal, decimalMax, decimalMin } from '@/utils/decimal';
import { useOfflineProgressStore } from '../store-offline-progress/_useOfflineProgressStore';
import { usePrestigeStore } from '../store-prestige/_usePrestigeStore';
import { getDeityLevels, useProductionStore } from '../store-production/_useProductionStore';
import { useProductionSpecialStore } from '../store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '../store-productivity/_useProductivityStore';
import { pomodoroActivity } from '../store-productivity/createPomodoroSlice';
import { useWorldStore } from '../store-world/_useWorldStore';
import { triggerDragonDeath } from '../store-world/createDragonSlice';
import { useStatsStore } from '../useStatsStore';
import { activeStreakCount, onlineLog10, pomodoroMultiplier } from './online-progress.formulas';
import { dragonStageForAge, furyBandFor } from './createPopulationOnlineSlice';
import { simulation } from '../persistence';
import { type OnlineProgressSlice } from './online-progress.types';

const furyRates: Record<AppActivity, number> = {
	pomodoro: -1 / 60,
	'pomodoro-break': -0.5 / 60,
	'off-app': 0.5 / 3600,
	'allowed-app': 1 / 3600,
	idle: 1 / 3600,
	'blocked-app': 5 / 3600,
};

const offlineSpell = (index: number): Spell => {
	const rewards = [
		{ resource: 'energy' as const, spellType: 'snack-energy' as const, name: 'Ember Biscuit', multiplier: 1.25 },
		{ resource: 'darkEnergy' as const, spellType: 'snack-dark-energy' as const, name: 'Void Truffle', multiplier: 1.25 },
		{ resource: 'plasma' as const, spellType: 'snack-plasma' as const, name: 'Plasma Nectar', multiplier: 1.25 },
		{ resource: 'chaosEnergy' as const, spellType: 'snack-chaos' as const, name: 'Chaos Cocoa', multiplier: 1.25 },
	];
	const reward = rewards[index % rewards.length];
	return {
		id: `offline-spell-${Date.now()}-${index}`,
		name: reward.name,
		spellType: reward.spellType,
		size: 1,
		durationSeconds: 60 * 60,
		effects: [{ resource: reward.resource, multiplier: reward.multiplier }],
	};
};

// Goal actions replace these arrays. Avoid rescanning the entire archive every frame.
const goalCounts = new WeakMap<readonly Goal[], { habits: number; tasks: number }>();
const countGoals = (goals: readonly Goal[]) => {
	const cached = goalCounts.get(goals);
	if (cached) return cached;
	const counts = { habits: 0, tasks: 0 };
	for (const goal of goals) {
		if (goal.type === 'habit') counts.habits++;
		if (goal.type === 'task') counts.tasks++;
	}
	goalCounts.set(goals, counts);
	return counts;
};

// Read fresh snapshots after income, age changes and any focus rewards for this interval.
const refreshUnlockState = () => {
	const { resourceStore: resources } = useWorldStore.getState();
	const { goals } = useProductivityStore.getState();
	const stats = useStatsStore.getState();
	const prestige = usePrestigeStore.getState();
	const completed = countGoals(goals.completed);
	const archived = countGoals(goals.archived);
	useProductionStore.getState().updateUnlockState({
		milestone: worldMilestone({ resourceStore: resources }),
		completedGoals: stats.totalGoalsCompleted,
		completedHabits: completed.habits + archived.habits,
		completedTasks: completed.tasks + archived.tasks,
		pomodoroMinutes: stats.pomodoroSeconds / 60,
		pomodoroSessions: stats.pomodoroSessions,
		population: resources.resources.population.toString(),
		dragonAge: resources.dragon.ageDays,
		darkEnergyEarned: resources.totalAllTime.darkEnergy.toString(),
		plasmaEarned: resources.totalAllTime.plasma.toString(),
		armageddons: prestige.armageddonCount,
		transcensions: prestige.transcensionCount,
		checkInCompleted: stats.checkIns > 0,
		checkOutCompleted: stats.checkOuts > 0,
	});
};

/** Coordinates one closed-form online or offline progression interval. */
export const createOnlineTickSlice: OnlineProgressSlice<'tickWorld' | 'giveOfflineProgress' | 'reset'> = (_set, get) => {
	const advance = (seconds: number, endMs: number) => {
		const special = useProductionSpecialStore.getState();
		special.blackMarket.refreshRewardedShardAdStacks();
		const monuments = special.monuments;
		const production = useProductionStore.getState();
		const prestige = usePrestigeStore.getState();
		const pomodoro = useProductivityStore.getState().pomodoro;
		const pomodoroBoundary =
			!pomodoro.isPaused && (pomodoro.status === 'countdown-active' || pomodoro.status === 'countdown-break') ? pomodoro.secondsRemaining : 0;
		const heartDelayBoundary = !pomodoro.isPaused && pomodoro.status !== 'idle' && pomodoro.elapsedSeconds < 5 ? 5 - pomodoro.elapsedSeconds : 0;
		const breakHeartBoundary = !pomodoro.isPaused && pomodoro.status === 'countdown-break' && pomodoro.elapsedSeconds < 5 * 60 ? 5 * 60 - pomodoro.elapsedSeconds : 0;
		const { freeze, wrath, invasion } = prestige.aftermath;
		const timedBoundaries = [freeze, wrath, invasion, ...Object.values(monuments.fuelSeconds), special.incinerator.fuelSeconds, pomodoroBoundary, heartDelayBoundary, breakHeartBoundary].filter(boundary => boundary > 0 && boundary < seconds);
		if (timedBoundaries.length) {
			const boundary = Math.min(...timedBoundaries);
			advance(boundary, endMs - (seconds - boundary) * 1000);
			advance(seconds - boundary, endMs);
			return;
		}

		useProductivityStore.getState().goals.processMidnight(new Date(endMs));
		const world = useWorldStore.getState();
		const options = world.optionsStore;
		const mode = options.gameMode;
		const resources = world.resourceStore;
		const dragon = world.dragonStore;
		const productivity = useProductivityStore.getState();
		const activity = pomodoroActivity(pomodoro, options.activity);

		const goals = productivity.goals;
		const stats = useStatsStore.getState();

		// Goal multipliers use the milestone already earned when the interval starts.
		const milestone = worldMilestone({ resourceStore: resources });
		if (production.unlockState.milestone !== milestone) production.updateUnlockState({ milestone });

		if (!dragon.dragonSpawned || !resources.dragon.isAlive) {
			special.spells.tickSpells(seconds);
			special.incinerator.tick(seconds);
			monuments.tickMonuments(seconds);
			productivity.pomodoro.tick(seconds);
			refreshUnlockState();
			return;
		}
		if (resources.resources.population.lte(0)) {
			triggerDragonDeath(world, 'population');
			special.spells.tickSpells(seconds);
			special.incinerator.tick(seconds);
			monuments.tickMonuments(seconds);
			productivity.pomodoro.tick(seconds);
			refreshUnlockState();

			return;
		}

		const deityLevels = getDeityLevels(production.levels, activeStreakCount() > 0);
		const activeSpells: readonly ActiveSpell[] = special.spells.activeSpells;
		const titanomachy = prestige.titanomachyActive && production.isEffectActive('chaos-awakened') && !prestige.tartarusActive && deityLevels.zeus > 0 && deityLevels.kronos > 0;
		const titanomachyMultiplier = calculateTitanomachyMultiplier(titanomachy, resources.dragon.ageDays, WORLD_CONSTANTS.titanomachyProductionAdditivePerAge * (production.isEffectActive('chaos-unleashed') ? 2 : 1));
		const furyThreshold = decimal(WORLD_CONSTANTS.dragon.baseFuryThreshold)
			.plus((deityLevels.aphrodite ?? 0) * 25)
			.plus(onlineLog10(decimalMax(resources.resources.chaosEnergy, 1)) * (deityLevels.theia ?? 0) * 20);
		const paused = isFuryPaused(mode);
		const maxFury = paused ? resources.dragon.maxFury : furyThreshold.times(WORLD_CONSTANTS.dragon.furyDeathMultiplier).times(WORLD_CONSTANTS.gameModes.maxFuryMultiplier[mode]);
		if (freeze || wrath || invasion) {
			const remaining = (duration: number) => duration - seconds > 1e-8 ? duration - seconds : 0;
			usePrestigeStore.setState({ aftermath: { freeze: remaining(freeze), wrath: remaining(wrath), invasion: remaining(invasion) } });
		}
		const heartAtStart = Math.min(special.crimsonHeart.charge, special.crimsonHeart.getMaximumCharge());
		const heartTarget = special.crimsonHeart.getTargetCharge(activity, freeze > 0);
		const heartRate = heartTarget < heartAtStart ? special.crimsonHeart.getDischargeRate(activity) : special.crimsonHeart.getChargeRate(freeze > 0);
		const nextHeart = special.crimsonHeart.tick(activity, seconds, freeze > 0);
		const averageHeart = calculateAverageCrimsonHeartCharge(heartAtStart, nextHeart, seconds, heartRate);
		const extraGoals = Math.max(0, goals.incompleteHabits.length - 20) + Math.max(0, goals.incompleteTasks.length - 20);
		const lateGoals = [...goals.incompleteHabits, ...goals.incompleteTasks].filter(goal => goal.dueAt && Date.parse(goal.dueAt) < Date.now()).length;
		const rawFuryDelta = calculateFuryChange(furyRates[activity], WORLD_CONSTANTS.gameModes.furyMultiplier[mode], seconds, extraGoals + lateGoals * 4, titanomachyMultiplier).times(Math.max(1, averageHeart));
		const calmSpellMultiplier = calculateTimedSpellMultiplier(activeSpells, 'furyReduction', seconds);
		const furyDelta =
			rawFuryDelta.lt(0) ?
				rawFuryDelta
					.times(production.isEffectActive('typhon-siphon') ? 2 : 1)
					.times(monuments.isMonumentActive('eros') ? 2 : 1)
					.times(pomodoroMultiplier(production.levels, activity, 'calm-dragon-boost'))
					.times(calmSpellMultiplier)
			:	rawFuryDelta.times(wrath > 0 ? 5 : 1).div(calmSpellMultiplier);
		const shieldAbsorption = calculateShieldAbsorption(furyDelta, dragon.angerShields);
		const furyAfterShields = resources.resources.fury.plus(furyDelta.minus(shieldAbsorption));
		const excessCalm = decimalMax(furyAfterShields.neg(), 0);
		const nextFury = paused ? resources.resources.fury : decimalMin(decimalMax(furyAfterShields, 0), maxFury.plus(1));
		const shieldCap = Math.floor(furyThreshold.toNumber());
		const nextShields = Math.min(shieldCap, Math.max(0, dragon.angerShields - shieldAbsorption.toNumber() + excessCalm.times(WORLD_CONSTANTS.dragon.angerShieldGainFromExcessCalm).toNumber()));
		const furyBand = paused ? 'calm' : furyBandFor(nextFury, furyThreshold, maxFury);
		const productionBlocked = furyBand === 'angry' || furyBand === 'critical' || furyBand === 'supernova' || mode === 'lock-in' || activity === 'blocked-app';
		const heartMultiplier = productionBlocked ? 0 : averageHeart * titanomachyMultiplier;
		const producerOutput = get().calculateProducerEnergy(seconds, heartMultiplier, activity);
		const amplification = get().calculateAmplification();
		const goalMultiplier = decimal(production.goalMultiplierStore.getProductionMultiplier());
		const otherMultipliers = get()
			.calculateOtherEnergyMultipliers()
			.times(pomodoroMultiplier(production.levels, activity, 'energy-boost', 'dual-boost', 'trio-boost'))
			.times(monuments.isMonumentActive('aether') ? 2 * Math.pow(1.5, monuments.upgradeLevels.aether) : 1)
			.times(calculateTimedSpellMultiplier(activeSpells, 'energy', seconds));
		const energy = producerOutput.times(amplification).times(goalMultiplier).times(otherMultipliers).times(invasion > 0 ? 0.9 : 1);

		const darkGenerator = SPECIAL_GENERATORS.find(generator => generator.id === 'dark-generator')!;
		const plasmaGenerator = SPECIAL_GENERATORS.find(generator => generator.id === 'plasma-generator')!;
		const microQuarkGenerator = SPECIAL_GENERATORS.find(generator => generator.id === 'micro-quark-generator')!;
		const darkEnergy = resources
			.getNonGeneratedThisTranscension('darkEnergy')
			.times(((darkGenerator.percentPerLevel ?? 0) * (production.levels[darkGenerator.id] ?? 0) * seconds) / (darkGenerator.tickInterval ?? 100))
			.times(heartMultiplier)
			.times(goalMultiplier)
			.times(pomodoroMultiplier(production.levels, activity, 'dark-energy-boost', 'dual-boost', 'trio-boost'))
			.times(calculateTimedSpellMultiplier(activeSpells, 'darkEnergy', seconds));
		const plasma = resources
			.getNonGeneratedThisTranscension('plasma')
			.times(((plasmaGenerator.percentPerLevel ?? 0) * (production.levels[plasmaGenerator.id] ?? 0) * seconds) / (plasmaGenerator.tickInterval ?? 100))
			.times(heartMultiplier)
			.times(goalMultiplier)
			.times(pomodoroMultiplier(production.levels, activity, 'plasma-boost', 'dual-boost', 'trio-boost'))
			.times(calculateTimedSpellMultiplier(activeSpells, 'plasma', seconds));
		const microQuarks = decimal(microQuarkGenerator.flatPerLevel ?? 0)
			.times(production.levels[microQuarkGenerator.id] ?? 0)
			.times(seconds / (microQuarkGenerator.tickInterval ?? 100))
			.times(heartMultiplier)
			.times(goalMultiplier);
		const shardBoostActive = activity === 'pomodoro' || ((activity === 'off-app' || activity === 'allowed-app') && useOfflineProgressStore.getState().activeBoostIds.includes('shard-boost'));
		const shardBoost = mode !== 'lock-in' && shardBoostActive ? decimal(production.levels['shard-boost'] ?? 0).times(seconds / 3600) : decimal(0);
		const kronos = prestige.tartarusActive ? 0 : (deityLevels.kronos ?? 0);
		const goalMultipliers = production.goalMultiplierStore;
		const themisMultiplier = (deityLevels.themis ?? 0) > 0 ? decimal(production.forgingStore.gildedGoalArchetypes.reduce((product, archetype) => product * goalMultipliers.getDarkEnergyMultiplier(archetype), 1)).sqrt() : decimal(1);
		const chaosEnergy =
			kronos ?
				decimal(Math.max(0, onlineLog10(decimalMax(energy.div(seconds), 1))))
					.div(86_400)
					.times(decimal(4).pow(Math.max(0, kronos - 1)))
					.times(titanomachy ? decimal(titanomachyMultiplier).pow(deityLevels.atlas ?? 0) : 1)
					.times(1 + onlineLog10(decimalMax(resources.resources.chaosEnergy, 1)) * 0.01)
					.times((deityLevels.phoebe ?? 0) > 0 ? decimal(1).plus(resources.resources.shards.times(0.01)) : 1)
					.times((deityLevels.tethys ?? 0) > 0 && activeStreakCount() > 0 ? 4 : 1)
					.times(themisMultiplier)
					.times(seconds)
					.times(heartMultiplier)
					.times(pomodoroMultiplier(production.levels, activity, 'chaos-boost', 'chaos-gambit', 'trio-boost'))
					.times(calculateTimedSpellMultiplier(activeSpells, 'chaosEnergy', seconds))
			:	decimal(0);

		const prestigePower = armageddonPower(resources.totalThisTranscension.plasma);
		const populationMultiplier = decimal(10)
			.pow(deityLevels.hera ?? 0)
			.times(decimal(1).plus(resources.resources.chaosEnergy.times(0.01 * (deityLevels.rhea ?? 0))))
			.times(prestigePower);
		const reviveGraceActive = Boolean(dragon.reviveGraceUntil && Date.parse(dragon.reviveGraceUntil) > Date.now());
		const populationTicks = mode === 'lock-in' || activity === 'blocked-app' ? 0 : averageHeart * titanomachyMultiplier * (reviveGraceActive ? WORLD_CONSTANTS.dragon.revivePopulationMultiplier : 1) * pomodoroMultiplier(production.levels, activity, 'population-boost', 'trio-boost').toNumber() * seconds;
		const nextPopulation = get().calculatePopulationProgress({
			initial: resources.resources.population,
			ticks: populationTicks,
			multiplier: populationMultiplier,
			growthScale: naturalPopulationScale(furyBand, deityLevels.demeter ?? 0, monuments.isMonumentActive('ananke')),
		});
		const naturalPopulationDelta = nextPopulation.minus(resources.resources.population);
		const naturalDeaths = decimal(0).max(naturalPopulationDelta.neg());
		const hostileDeaths = world.populationStore.progressHostiles({
			ticks: populationTicks,
			furyBand,
			populationMultiplier,
			zombieLevel: Math.max(1, prestige.apocalypseLevels.reincarnation ?? 0),
			cyborgLevel: Math.max(1, prestige.apocalypseLevels.invasion ?? 0),
			zombieIncinerationEffect: special.incinerator.getZombieEffect(),
			cyborgIncinerationEffect: special.incinerator.getCyborgEffect(),
		});

		resources.addResources({ energy, shards: shardBoost, chaosEnergy });
		resources.addResources({ darkEnergy, plasma, microQuarks }, true);
		if (!naturalPopulationDelta.eq(0)) resources.addPopulation(naturalPopulationDelta, naturalDeaths);
		if (hostileDeaths.gt(0)) resources.addPopulation(hostileDeaths.neg(), hostileDeaths);

		const previousAge = resources.dragon.ageDays;
		const ageMultiplier = production.isEffectActive('fates-timer') || monuments.isMonumentActive('chronos') ? 2 : 1;
		const ageDays = previousAge + (seconds * ageMultiplier * pomodoroMultiplier(production.levels, activity, 'age-boost').toNumber()) / WORLD_CONSTANTS.secondsPerDay;
		const dragonDead = furyBand === 'supernova' || useWorldStore.getState().resourceStore.resources.population.lte(0);
		resources.setDragon({ ageDays, stage: dragonStageForAge(ageDays), fury: nextFury, furyThreshold, maxFury });
		if (dragonDead) triggerDragonDeath(useWorldStore.getState(), furyBand === 'supernova' ? 'fury' : 'population');
		productivity.pomodoro.tick(seconds);

		special.spells.tickSpells(seconds);
		special.incinerator.tick(seconds);
		monuments.tickMonuments(seconds);
		stats.recordResources(useWorldStore.getState().resourceStore.resources);
		stats.refreshAchievements();
		if (dragon.reviveGraceUntil && !reviveGraceActive) dragon.clearReviveGrace();
		if (ageDays > dragon.bestDragonAge) dragon.recordDragonAge(ageDays);
		if (!paused && nextShields !== dragon.angerShields) dragon.setAngerShields(nextShields);
		if (prestige.titanomachyActive && (!titanomachy || dragonDead)) usePrestigeStore.getState().setTitanomachyActive(false);
		refreshUnlockState();

	};

	// Split at the absolute deadline before evaluating focus/fuel boundaries. A
	// suspended app may have spent only part of its offline interval in Lock-In.
	const tickWorld = (seconds = 1, endMs = Date.now()) => {
		if (!Number.isFinite(seconds) || seconds <= 0) return;
		const options = useWorldStore.getState().optionsStore;
		const expiry = options.gameModeEndsAt && Date.parse(options.gameModeEndsAt);
		if (!expiry || expiry > endMs) return advance(seconds, endMs);
		const afterExpiry = Math.min(seconds, (endMs - expiry) / 1000);
		if (afterExpiry < seconds) advance(seconds - afterExpiry, expiry);
		options.processGameModeTimer(new Date(endMs));
		if (afterExpiry > 0) advance(afterExpiry, endMs);
	};

	const giveOfflineProgress = () => {
		const offline = useOfflineProgressStore.getState();
		const progress = offline.consumeProgress();
		const options = useWorldStore.getState().optionsStore;
		if (!progress.totalSeconds) {
			options.processGameModeTimer();
			return 0;
		}
		if (progress.rewardSpellCount) {
			const spells = useProductionSpecialStore.getState().spells;
			const inventorySize = spells.spellInventory.length;
			spells.addSpells(Array.from({ length: progress.rewardSpellCount }, (_, index) => offlineSpell(inventorySize + index)));
		}
		const currentActivity = options.activity;
		let endMs = Date.now() - progress.totalSeconds * 1000;
		for (const segment of offline.getEnergyOfflineSegments(progress)) {
			options.setActivity(segment.activity);
			endMs += segment.seconds * 1000;
			tickWorld(segment.seconds, endMs);
		}
		options.setActivity(currentActivity);
		return progress.totalSeconds;
	};
	return {
		tickWorld: (seconds = 1) => {
			const before = useProductivityStore.getState();
			const stats = useStatsStore.getState();
			const mode = useWorldStore.getState().optionsStore.gameMode;
			simulation(() => tickWorld(seconds), () => {
				const after = useProductivityStore.getState();
				const next = useStatsStore.getState();
				return before.pomodoro.status !== after.pomodoro.status || before.goals !== after.goals ||
					before.surveys !== after.surveys || stats.unlockedAchievementIds !== next.unlockedAchievementIds ||
					stats.dragonGraveyard !== next.dragonGraveyard || mode !== useWorldStore.getState().optionsStore.gameMode;
			});
		},
		giveOfflineProgress: () => simulation(giveOfflineProgress, () => true),
		reset: () => undefined,
	};
};
