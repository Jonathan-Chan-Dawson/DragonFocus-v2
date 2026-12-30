import { transcensionGate } from './progression';
import { decimal } from '@/utils/decimal';
import { useProductionSpecialStore } from '../store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '../store-production/_useProductionStore';
import { PRODUCERS_BY_ID } from '@/data/production-data';
import { getQuantumGrowthCost } from '../store-production/createProducerSlice';
import { useStatsStore } from '../useStatsStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import { initialPrestigeState, type PrestigeSlice } from './prestige.types';

export const calculateTranscensionRewards = (plasmaAllTime: ReturnType<typeof decimal>, quarksAllTime: ReturnType<typeof decimal>, darkEnergyThisTranscension: ReturnType<typeof decimal>, previousAnomalyPotential: string) => {
	const quarkMultiplier = decimal(1).plus(quarksAllTime.times(0.01));
	const anomalyPotential = plasmaAllTime.div(1_000).pow(1 / 3).times(quarkMultiplier);
	return {
		anomalyPotential,
		anomalies: anomalyPotential.minus(previousAnomalyPotential).max(0),
		darkPlasma: darkEnergyThisTranscension.max(0),
	};
};

export const createTrascensionSlice: PrestigeSlice<'commitTranscension' | 'recordTranscension'> = (set, get) => ({
	commitTranscension: () => {
		const world = useWorldStore.getState();
		if (world.optionsStore.gameMode === 'lock-in') return false;
		const resources = world.resourceStore;
		if (!transcensionGate(resources, get()).ready) return false;

		const rewards = calculateTranscensionRewards(resources.totalAllTime.plasma, resources.totalAllTime.quarks, resources.totalThisTranscension.darkEnergy, get().anomaliesFromPlasma);
		const anomalyGain = rewards.anomalies;
		const darkPlasmaGain = rewards.darkPlasma;
		if (anomalyGain.lte(0) && darkPlasmaGain.lte(0)) return false;

		resources.addResource('anomaly', anomalyGain);
		resources.addResource('darkPlasma', darkPlasmaGain);
		let quarkRefund = decimal(0);
		for (const [producerId, progress] of Object.entries(useProductionStore.getState().producerStore.progress)) {
			const producer = PRODUCERS_BY_ID[producerId];
			if (!producer) continue;
			for (let growth = 0; growth < progress.quantumGrowths; growth += 1) {
				const cost = getQuantumGrowthCost(producer, growth);
				quarkRefund = quarkRefund.plus(cost.quarks);
			}
		}
		resources.setResource('quarks', resources.resources.quarks.plus(quarkRefund));
		resources.resetForTranscension(useProductionStore.getState().isEffectActive('nyx-realm'));
		useProductionStore.getState().resetForTranscension();
		world.populationStore.resetForTranscension();
		const special = useProductionSpecialStore.getState();
		special.spells.clearActiveSpells();
		special.monuments.resetForTranscension();
		special.incinerator.resetForTranscension();
		get().setTitanomachyActive(false);
		get().setTartarusActive(false);
		special.crimsonHeart.setCharge(0);
		useStatsStore.getState().recordPrestige('transcension');
		get().recordTranscension(rewards.anomalyPotential.toString());
		return true;
	},
	recordTranscension: (plasmaAnomalies = '0') =>
		set(state => ({
			transcensionCount: state.transcensionCount + 1,
			armageddonCount: 0,
			aftermath: initialPrestigeState().aftermath,
			lastApocalypse: null,
			apocalypseLevels: initialPrestigeState().apocalypseLevels,
			anomaliesFromPlasma: plasmaAnomalies,
		})),
});
