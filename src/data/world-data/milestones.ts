import type { ResourceStoreState } from '@/store/store-world/createResourceSlice';
import { decimal, type DecimalSource } from '@/utils/decimal';

export interface MilestoneDefinition {
	id: number;
	energy: string;
	shards: number;
}

const earlyThresholds: readonly [number, DecimalSource][] = [
	[0, 0],
	[0.25, 50],
	[0.5, 200],
	[0.75, 500],
	[1, '1e3'],
	[2, '1e4'],
	[3, '1e5'],
	[4, '1e6'],
	[5, '1e8'],
	[6, '1e10'],
	[7, '1e12'],
	[8, '1e15'],
	[9, '1e18'],
	[10, '1e21'],
];

/** Human-readable names for the fractional opening milestones. */
export const milestoneLabel = (milestone: number) =>
	milestone === 0.25 ? '1/4'
	: milestone === 0.5 ? '2/4'
	: milestone === 0.75 ? '3/4'
	: `${milestone}`;

/**
 * Post-M10 pacing deliberately changes by era: x100 through M20, x1000
 * through M35, then x10,000 through M51 and x1,000,000 beyond the Void. This removes the old blanket x1000 curve and
 * lines the major unlocks up with the three late amplifier phases.
 */
const exponentForLateMilestone = (milestone: number) => {
	if (milestone <= 20) return 21 + (milestone - 10) * 2;
	if (milestone <= 35) return 41 + (milestone - 20) * 3;
	if (milestone <= 51) return 86 + (milestone - 35) * 4;
	return 150 + (milestone - 51) * 6;
};

const shardReward = (milestone: number) => {
	if (milestone <= 4) return milestone * 5;
	if (milestone === 5) return 32;
	if (milestone === 7) return 100;
	if (milestone < 10) return 64;
	if (milestone === 100) return 1_000;
	if (milestone === 50) return 500;
	if (milestone > 10 && milestone % 10 === 0) return 256;
	return milestone % 5 === 0 ? 128 : 32;
};

export const MILESTONES: readonly MilestoneDefinition[] = [
	...earlyThresholds.map(([id, energy]) => ({ id, energy: decimal(energy).toString(), shards: id < 1 ? 5 : shardReward(id) })),
	...Array.from({ length: 90 }, (_, index) => {
		const id = index + 11;
		return { id, energy: `1e${exponentForLateMilestone(id)}`, shards: shardReward(id) };
	}),
];

// Compare pre-parsed thresholds. This lookup runs on every world tick and wallet update.
const thresholds = MILESTONES.map(item => decimal(item.energy));

export const milestoneForEnergy = (totalEnergy: DecimalSource) => {
	const energy = decimal(totalEnergy);
	let low = 0;
	let high = thresholds.length;
	while (low + 1 < high) {
		const middle = Math.floor((low + high) / 2);
		if (energy.gte(thresholds[middle])) low = middle;
		else high = middle;
	}
	return MILESTONES[low].id;
};

// Measure the distance between adjacent thresholds in orders of magnitude.
// Keep the opening stretch linear so one tap is still 1/50 of the first unlock.
export function milestoneProgress(total: DecimalSource, next: MilestoneDefinition) {
	const start = thresholds[MILESTONES.indexOf(next) - 1];
	const energy = decimal(total);
	if (!start || start.lte(0)) return Math.min(100, Math.max(0, energy.div(next.energy).toNumber() * 100));
	if (energy.lte(start)) return 0;
	if (energy.gte(next.energy)) return 100;
	return 100 * (energy.log10() - start.log10()) / (decimal(next.energy).log10() - start.log10());
}

type DiscoveryState = Pick<ResourceStoreState, 'totalAllTime'>;
export function worldMilestone({ resourceStore }: { resourceStore: DiscoveryState }) {
	return milestoneForEnergy(resourceStore.totalAllTime.energy);
}

export function discoveryProgress(resources: DiscoveryState, next: MilestoneDefinition) {
	return milestoneProgress(resources.totalAllTime.energy, next);
}
