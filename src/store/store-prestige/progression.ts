import { WORLD_CONSTANTS as rules } from '@/constants/world.constants';
import { ageForDiscovery, MILESTONES, worldMilestone } from '@/data/world-data/milestones';
import { decimal, type Decimal, type DecimalSource } from '@/utils/decimal';
import type { ResourceStoreState } from '../store-world/createResourceSlice';
import type { PrestigeStoreState } from './prestige.types';

type Earnings = Pick<ResourceStoreState, 'legacyMilestone' | 'dragon' | 'totalAllTime' | 'totalThisArmageddon' | 'totalThisTranscension'>;
const eraEnergy = MILESTONES.find(milestone => milestone.id === rules.transcensionMilestone)!.energy;

function target(label: string, value: DecimalSource, required: DecimalSource) {
	const current = decimal(value);
	const goal = decimal(required);
	return { label, current, goal, met: current.gte(goal), percent: current.div(goal).min(1).max(0).times(100).toNumber() };
}

export type ResetTarget = ReturnType<typeof target>;

export function armageddonGate(resources: Earnings, payout: Decimal) {
	const run = resources.totalThisArmageddon;
	const growing = resources.legacyMilestone < 5 && resources.dragon.ageDays * 1440 + 1e-7 < ageForDiscovery(5);
	const targets = [
		target('Energy this run', run.energy, rules.armageddonEnergyPerRun),
		target('Dark Energy this run', run.darkEnergy, rules.armageddonDarkEnergyBase),
		...(growing ? [target('Dragon age in minutes', resources.dragon.ageDays * 1440, ageForDiscovery(5))] : []),
	];
	return { targets, ready: targets.every(item => item.met) && payout.gt(0) };
}

export function transcensionGate(resources: Earnings, progress: Pick<PrestigeStoreState, 'armageddonCount' | 'transcensionCount'>) {
	// Prior Transcensions keep their discovery even if an older save predates milestone 8.
	const discovered = progress.transcensionCount > 0 || worldMilestone({ resourceStore: resources }) >= rules.transcensionMilestone;
	const targets = [
		...(!discovered ? [
			target('Lifetime Energy · M8', resources.totalAllTime.energy, eraEnergy),
			...(resources.dragon.ageDays * 1440 < ageForDiscovery(8) ? [target('Dragon age in minutes', resources.dragon.ageDays * 1440, ageForDiscovery(8))] : []),
		] : []),
		target('Armageddons this era', progress.armageddonCount, rules.transcensionArmageddons),
		target('Dark Energy this era', resources.totalThisTranscension.darkEnergy, rules.transcensionDarkEnergyBase),
	];
	// Run totals clear on Armageddon. Never present a rebuild as done before the last reset.
	if (progress.armageddonCount >= rules.transcensionArmageddons) {
		targets.push(target('Energy since last reset', resources.totalThisArmageddon.energy, rules.transcensionRebuildEnergy));
	}
	return { discovered, targets, ready: targets.every(item => item.met) };
}
