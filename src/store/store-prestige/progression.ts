import { WORLD_CONSTANTS as rules } from '@/constants/world.constants';
import { MILESTONES } from '@/data/world-data/milestones';
import { decimal, type Decimal, type DecimalSource } from '@/utils/decimal';
import type { ResourceStoreState } from '../store-world/createResourceSlice';
import type { PrestigeStoreState } from './prestige.types';
import type { StatsStoreState } from '../useStatsStore';

export const runMinutes = (stats: StatsStoreState) => Math.floor((stats.pomodoroSeconds - stats.runStartedAtFocusSeconds) / 60);
export const eraMinutes = (stats: StatsStoreState) => Math.floor((stats.pomodoroSeconds - stats.eraStartedAtFocusSeconds) / 60);

type Earnings = Pick<ResourceStoreState, 'totalAllTime' | 'totalThisArmageddon' | 'totalThisTranscension'>;
const eraEnergy = MILESTONES.find(milestone => milestone.id === rules.transcensionMilestone)!.energy;

function target(label: string, value: DecimalSource, required: DecimalSource) {
	const current = decimal(value);
	const goal = decimal(required);
	return { label, current, goal, met: current.gte(goal), percent: current.div(goal).min(1).max(0).times(100).toNumber() };
}

export type ResetTarget = ReturnType<typeof target>;

export function armageddonGate(resources: Earnings, payout: Decimal, minutes: number) {
	const run = resources.totalThisArmageddon;
	const targets = [
		target('Energy this run', run.energy, rules.armageddonEnergyPerRun),
		target('Dark Energy this run', run.darkEnergy, rules.armageddonDarkEnergyBase),
		target('Focus minutes this run', minutes, rules.armageddonFocusMinutes),
	];
	return { targets, ready: targets.every(item => item.met) && payout.gt(0) };
}

export function transcensionGate(resources: Earnings, progress: Pick<PrestigeStoreState, 'armageddonCount' | 'transcensionCount'>, minutes: number) {
	// Prior Transcensions keep their discovery even if an older save predates milestone 8.
	const discovered = progress.transcensionCount > 0 || resources.totalAllTime.energy.gte(eraEnergy);
	const targets = [
		...(!discovered ? [target('Lifetime Energy · M8', resources.totalAllTime.energy, eraEnergy)] : []),
		target('Armageddons this era', progress.armageddonCount, rules.transcensionArmageddons),
		target('Dark Energy this era', resources.totalThisTranscension.darkEnergy, rules.transcensionDarkEnergyBase),
		target('Focus minutes this era', minutes, rules.transcensionFocusMinutes),
	];
	// Run totals clear on Armageddon. Never present a rebuild as done before the last reset.
	if (progress.armageddonCount >= rules.transcensionArmageddons) {
		targets.push(target('Energy since last reset', resources.totalThisArmageddon.energy, rules.transcensionRebuildEnergy));
	}
	return { discovered, targets, ready: targets.every(item => item.met) };
}
