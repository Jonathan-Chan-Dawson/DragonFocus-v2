import { WORLD_CONSTANTS } from '@/constants/world.constants';
import type { DragonStage } from '@/types/world.types';
export const growthStages = WORLD_CONSTANTS.dragonStages;
const indexOf = (stage: DragonStage) => growthStages.findIndex(item => item.id === stage);

// Preserve stages already reached on older saves, even after a reset.
export function dragonStageForAge(days: number, current: DragonStage = 'egg'): DragonStage {
	let index = Math.max(0, indexOf(current));
	// Age accrues in fractional ticks. Allow sub-millisecond drift at a threshold.
	while (index + 1 < growthStages.length && days + 1e-10 >= growthStages[index + 1].minimumAgeDays) index++;
	return growthStages[index].id;
}

export function formatDragonAge(days: number) {
	const seconds = Math.max(0, Math.floor(days * WORLD_CONSTANTS.secondsPerDay + 0.00001));
	const minutes = Math.floor(seconds / 60);
	const hours = Math.floor(minutes / 60);
	if (hours >= 24) return Math.floor(hours / 24) + 'd' + (hours % 24 ? ' ' + hours % 24 + 'h' : '');
	if (hours) return hours + 'h' + (minutes % 60 ? ' ' + minutes % 60 + 'm' : '');
	return minutes + 'm' + (seconds % 60 ? ' ' + seconds % 60 + 's' : '');
}

export const canNameDragon = (stage: DragonStage) => indexOf(stage) >= indexOf('great-wyrm');
export const stageLabel = (stage: DragonStage) => growthStages[indexOf(stage)]?.label ?? 'Egg';
