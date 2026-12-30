import { WORLD_CONSTANTS } from '@/constants/world.constants';
import type { DragonStage } from '@/types/world.types';
import { decimal, type DecimalSource } from '@/utils/decimal';
import { MILESTONES } from './milestones';

export const growthStages = WORLD_CONSTANTS.dragonStages.map(stage => ({
	...stage, energy: decimal(MILESTONES.find(item => item.id === stage.milestone)!.energy),
}));

const indexOf = (stage: DragonStage) => growthStages.findIndex(item => item.id === stage);

// Preserve stages already reached on older saves, even after a reset.
export function dragonStageForEnergy(total: DecimalSource, current: DragonStage = 'egg'): DragonStage {
	const energy = decimal(total);
	let index = Math.max(0, indexOf(current));
	while (index + 1 < growthStages.length && energy.gte(growthStages[index + 1].energy)) index++;
	return growthStages[index].id;
}

export const canNameDragon = (stage: DragonStage) => indexOf(stage) >= indexOf('great-wyrm');
export const stageLabel = (stage: DragonStage) => growthStages[indexOf(stage)]?.label ?? 'Egg';
