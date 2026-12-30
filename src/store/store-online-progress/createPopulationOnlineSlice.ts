import { progressPopulation } from '@/data/calculations/formula-game';
import { isFuryPaused } from '@/data/calculations/formula-resources';
import { useWorldStore } from '../store-world/_useWorldStore';
import type { decimal } from '@/utils/decimal';
import type { OnlineProgressSlice } from './online-progress.types';

export const furyBandFor = (fury: ReturnType<typeof decimal>, threshold: ReturnType<typeof decimal>, max: ReturnType<typeof decimal>) =>
	fury.gt(max) ? 'supernova'
	: fury.eq(0) ? 'calm'
	: fury.lt(threshold) ? 'normal'
	: fury.lt(threshold.times(2)) ? 'angry'
	: 'critical';

export const createPopulationOnlineSlice: OnlineProgressSlice<'getFuryBand' | 'calculatePopulationProgress'> = () => ({
	getFuryBand: () => {
		if (isFuryPaused(useWorldStore.getState().optionsStore.gameMode)) return 'calm';
		const { fury, furyThreshold, maxFury } = useWorldStore.getState().resourceStore.dragon;
		return furyBandFor(fury, furyThreshold, maxFury);
	},
	calculatePopulationProgress: options => progressPopulation(options),
});
