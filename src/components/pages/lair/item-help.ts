import { dragonClickBaseEnergy, earthClickPopulationGain } from '@/data/calculations/formula-game';
import { producerBase, specialInterval } from '@/data/calculations/producer-bonuses';
import { calculateProgressionPreview, currentAppActivity } from '@/data/calculations/progression-preview';
import { PRODUCERS_BY_ID } from '@/data/production-data';
import { useOnlineProgressStore } from '@/store/store-online-progress/_useOnlineProgressStore';
import { fleetContributions, producerStatistic } from '@/store/store-online-progress/createEnergyOnlineSlice';
import { activeStreakCount, onlineLog10, pomodoroMultiplier } from '@/store/store-online-progress/online-progress.formulas';
import { usePrestigeStore } from '@/store/store-prestige/_usePrestigeStore';
import { getDeityLevels, useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { FUELABLE_MONUMENT_IDS } from '@/store/store-production-special/createMonumentsSlice';
import { formatDuration } from './format-duration';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { tapFury } from '@/store/store-world/createDragonSlice';
import { useStatsStore } from '@/store/useStatsStore';
import type { ClickerDefinition, ProducerDefinition, ProductionItem } from '@/types/production.types';
import { decimal, formatDecimal, type DecimalSource } from '@/utils/decimal';

const fmt = (n: DecimalSource) => formatDecimal(n, 4);

export function clickerEffect(item: ClickerDefinition) {
	const { levels } = useProductionStore.getState();
	const { resourceStore: { resources }, optionsStore: { gameMode } } = useWorldStore.getState();
	const level = levels[item.id] ?? 0;
	const bigger = levels['bigger-clicks'] ?? 0;
	const doubles = levels['double-clicks'] ?? 0;
	const lessAngry = levels['less-angry-clicks'] ?? 0;
	const next = (at: (n: number) => string) =>
		at(level) + (level === item.maxLevel ? ' (max)' : ' → ' + at(level + 1));
	switch (item.effect) {
		case 'energy':
		case 'energy-multiplier':
			return next(n => fmt(dragonClickBaseEnergy(item.effect === 'energy' ? n : bigger,
				item.effect === 'energy-multiplier' ? n : doubles, lessAngry))) + ' base Energy per dragon tap';
		case 'fury-reduction': {
			const fury = tapFury(level, gameMode).eq(0) ? 'Fury is paused in this mode.'
				: next(n => fmt(tapFury(n, gameMode))) + ' Fury per dragon tap';
			return next(n => fmt(dragonClickBaseEnergy(bigger, doubles, n))) + ' base Energy per dragon tap\n' + fury;
		}
		case 'production-ticks': {
			const charge = useProductionSpecialStore.getState().crimsonHeart.charge;
			const tick = charge > 0 && resources.population.gt(0) ? calculateProgressionPreview(charge).energyPerTick : decimal(0);
			return next(n => fmt(n * item.value * 100) + '%') + ' of a tick per tap\n' +
				(tick.eq(0) ? 'No Energy bonus while production is idle.' : 'At this output, +' + fmt(tick.times(level * item.value)) + ' Energy per tap.');
		}
		case 'population':
			return next(n => fmt(earthClickPopulationGain(n))) + ' base Population per Earth tap';
		case 'population-ticks': {
			const initial = resources.population.plus(earthClickPopulationGain(levels['gaias-gift'] ?? 0));
			const growth = useOnlineProgressStore.getState().calculatePopulationProgress;
			return next(n => fmt(n ? growth({ initial, ticks: n * item.value, multiplier: 1 }).minus(initial) : 0)) + ' extra people per Earth tap';
		}
	}
}

function baseOutput(producer: ProducerDefinition, level: number, preview: boolean) {
	const stats = useStatsStore.getState();
	const { levels } = useProductionStore.getState();
	const value = producerStatistic(producer.id, levels, stats.totalGoalsCompleted, stats.pomodoroSeconds);
	const output = (n: number) => fmt(producerBase(producer, value, n));
	return output(level) + (preview ? ' → ' + output(level + 1) : '') + ' base Energy per building every ' + producer.tickInterval + ' ticks';
}

export function itemEffect(item: ProductionItem) {
	const { levels, producerStore, forgingStore, effects } = useProductionStore.getState();
	const level = levels[item.id] ?? 0;
	const { resourceStore: world } = useWorldStore.getState();
	const { resources } = world;
	const heart = useProductionSpecialStore.getState().crimsonHeart;
	const next = (at: (n: number) => string) => at(level) + (level === item.maxLevel ? ' (max)' : ' → ' + at(level + 1));
	const multiplier = (base: number) => next(n => '×' + fmt(decimal(base).pow(n)));
	const energy = (unit: DecimalSource) => next(n => '×' + fmt(decimal(unit).times(n).plus(1))) + ' Energy';
	const pantheon = () => getDeityLevels(levels, activeStreakCount() > 0);
	if (item.kind === 'producer' && 'baseProduction' in item) {
		const output = baseOutput(item, levels[item.id + '-special-upgrade'] ?? 0, false);
		const durability = decimal(item.upgrades.durabilityMultiplier).pow(levels[item.id + '-core-upgrade'] ?? 0).times(item.baseDurability * 100);
		return output + '\n' + (producerStore.progress[item.id]?.metamorphosed ? 'Immune to damage' : fmt(durability) + ' durability');
	}
	if (item.kind === 'amplifier' && 'amplification' in item) {
		const gild = forgingStore.getGildMultiplier(item.id, 'amplifier');
		const amount = fleetContributions(currentAppActivity()).amplifiers[item.id]?.amount ?? 0;
		return 'Contributes +' + fmt(amount) + ' to the fleet’s ×' + fmt(useOnlineProgressStore.getState().calculateAmplification()) +
			'\n×' + fmt(decimal(1.5).pow(levels['amplifier-efficiency'] ?? 0)) + ' efficiency' + (gild > 1 ? ' · ×' + fmt(gild) + ' gild' : '');
	}
	if (item.kind === 'producer-upgrade') {
		const producer = PRODUCERS_BY_ID[item.id.replace(/-(core|special)-upgrade$/, '')];
		if (producer) {
			if (item.id.endsWith('-special-upgrade')) return baseOutput(producer, level, true);
			return multiplier(producer.upgrades.productionMultiplier) + ' output\n' + (producerStore.progress[producer.id]?.metamorphosed
				? 'Already immune to damage' : multiplier(producer.upgrades.durabilityMultiplier) + ' durability');
		}
	}
	if (item.kind === 'special-generator' && 'productionResource' in item) {
		const perLevel = item.flatPerLevel ?? world.getNonGeneratedThisTranscension(item.productionResource).times(item.percentPerLevel ?? 0);
		const label = item.productionResource === 'darkEnergy' ? 'Dark Energy' : item.productionResource === 'plasma' ? 'Plasma' : 'Micro-Quarks';
		return next(n => fmt(decimal(perLevel).times(n))) + ' base ' + label + ' per ' + item.tickInterval + ' ticks';
	}
	if (item.kind === 'pomodoro-boost' && 'value' in item) {
		if (item.id === 'shard-boost') return next(String) + ' Shards per hour of Pomodoro focus';
		return multiplier(item.value) + ' base boost\nActive multiplier ×' + fmt(pomodoroMultiplier(levels, currentAppActivity(), item.id));
	}
	if (item.kind === 'deity' || item.kind === 'titan') {
		return level ? 'Effective level ' + fmt(pantheon()[item.id]) + ' · Forge ×' + fmt(forgingStore.getForgeMultiplier(item.id, item.kind)) : 'Not summoned yet';
	}
	if (item.kind === 'forge' && 'forgeTarget' in item) {
		const target = item.forgeTarget;
		const used = target === 'goal' ? forgingStore.gildedGoalArchetypes : target === 'amplifier' ? forgingStore.gildedAmplifierIds
			: target === 'deity' ? forgingStore.forgedDeityIds : forgingStore.forgedTitanIds;
		return used.length + ' of ' + Math.min(level, target === 'goal' ? 6 : 3) + ' slots filled';
	}
	if (item.effectId && effects[item.effectId]) {
		const shrine = FUELABLE_MONUMENT_IDS.find(id => item.effectId === id + '-monument');
		if (shrine) {
			const { monuments } = useProductionSpecialStore.getState();
			return monuments.isMonumentActive(shrine) ? 'Active · ' + formatDuration(monuments.fuelSeconds[shrine]) + ' fuel left' : 'Add fuel in Primordial shrines to activate.';
		}
	}
	switch (item.id) {
		case 'amplifier-efficiency': return multiplier(1.5) + ' to each Amplifier’s contribution';
		case 'crimson-efficiency': return energy(resources.shards.times(0.01).times(decimal(1.5).pow(pantheon().athena ?? 0)));
		case 'population-efficiency': return energy(onlineLog10(resources.population) / 9 * 0.1) + ' before Demeter';
		case 'plasma-efficiency': return energy(world.totalThisTranscension.plasma.times(0.001));
		case 'anomaly-efficiency': return energy(world.totalAllTime.darkPlasma.times(0.005));
		case 'age-efficiency': return energy(world.dragon.ageDays * 0.01);
		case 'dark-glitch': return energy(Math.max(0, Date.now() - Date.parse(usePrestigeStore.getState().armageddonStartedAt)) / 1000 * 0.0005);
		case 'producer-discount': return next(n => n * 25 + '%') + ' off repairs';
		case 'amplifier-discount-glitch':
		case 'producer-discount-glitch': {
			const factor = Math.max(0, 0.9 - (pantheon().hermes ?? 0) * 0.01);
			return next(n => fmt(100 * (1 - Math.max(0.05, factor ** n))) + '%') + ' off';
		}
		case 'crimson-pomodoro-awakening':
		case 'crimson-pomodoro-tempo':
			return 'Targets per second\n' + fmt(heart.getTargetCharge('pomodoro')) + ' focus ticks · ' + fmt(heart.getTargetCharge('pomodoro-break')) + ' break ticks';
		case 'crimson-activation':
		case 'crimson-heart-boost':
		case 'crimson-off-phone-tempo':
		case 'crimson-offline-awakening':
			return 'Targets per second\n' + fmt(heart.getTargetCharge('idle')) + ' idle ticks · ' + fmt(heart.getTargetCharge('off-app')) + ' off-phone ticks';
	}
	return (item.effectId ? effects[item.effectId] : level > 0) ? 'Unlocked' : 'Not unlocked yet';
}

export function itemDetails(item: ProductionItem, level: number) {
	const reset = item.persistsOnTranscension ? 'Survives Armageddon and Transcension.' : item.persistsOnArmageddon
		? 'Lasts until Transcension.' : item.oneTimeUntilTranscension?.includes('darkEnergy')
		? 'After Armageddon, reactivate paid levels with Energy alone. Transcension clears that credit.' : 'Resets at Armageddon.';
	if (item.id.endsWith('-special-upgrade')) {
		const milestone = (Math.floor(level / specialInterval) + 1) * specialInterval;
		const target = item.id === 'deity-powered-fuser-special-upgrade' ? 'Fuser output' : 'the stat bonus';
		return 'At level ' + milestone + ', ' + target + ' doubles. Metamorphosis is separate. The preview uses your stats before spending. ' + reset;
	}
	if (item.kind === 'producer') return 'Your base rate includes Type II upgrades. Your fleet contribution also includes quantity bonuses, Type I upgrades, evolution and active producer bonuses. Selling refunds half the Energy paid.';
	if (item.kind === 'amplifier') return 'The fleet starts at ×1. Contributions add together before multiplying producer output. Selling refunds half the Energy paid. ' + reset;
	if (item.kind === 'pomodoro-boost' && !['dual-boost', 'trio-boost', 'shard-boost'].includes(item.id)) return 'Select this boost on Earth before focusing. It activates after 30 seconds of Pomodoro focus. ' + reset;
	if (item.kind === 'special-generator') return 'Linked goals multiply generator output. Generated resources never increase the base rate. ' + reset;
	return reset;
}
