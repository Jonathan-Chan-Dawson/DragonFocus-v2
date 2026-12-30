import type { ProducerDefinition } from '@/types/production.types';
import { decimal, type Decimal } from '@/utils/decimal';

export const specialInterval = 10;
const specialMilestone = (level: number) => decimal(2).pow(Math.floor(level / specialInterval));

export function specialCoefficient(item: ProducerDefinition, level: number) {
	return specialMilestone(level).times((item.statisticMultiplier ?? 0) + item.upgrades.specialEffectPerLevel * level);
}

export function producerBase(item: ProducerDefinition, statistic: Decimal, level: number) {
	const base = decimal(item.baseProduction);
	// Resonance already exponentiates Pantheon power. Apply milestone doubles outside that exponent.
	if (item.statistic === 'pantheon-members') return base.times(statistic.pow(1 + level)).times(specialMilestone(level));
	const bonus = specialCoefficient(item, level).times(statistic);
	return item.statistic === 'best-energy-ratio' ? base.times(bonus) : base.plus(bonus);
}

// Only the raw statistic and owned count contribute. Other multipliers never feed back into this term.
export const metamorphosisFactor = (item: ProducerDefinition, statistic: Decimal, owned: number) =>
	statistic.times(item.metamorphosis.globalPercent).times(owned).div(100).plus(1);

export const producerPatrons: Partial<Record<string, string>> = {
	'solar-panel': 'apollo',
	'lunar-panel': 'artemis',
	'lightning-rod': 'zeus',
};
