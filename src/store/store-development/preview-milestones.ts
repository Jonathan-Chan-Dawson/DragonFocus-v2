import { ageForDiscovery, MILESTONES, worldMilestone } from '@/data/world-data/milestones';
import { dragonStageForAge } from '@/store/store-online-progress/createPopulationOnlineSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal } from '@/utils/decimal';
import { useDevelopmentStore } from './_useDevelopmentStore';
import { localTestingEnabled } from './local-testing';

export function previewMilestones() {
	if (!localTestingEnabled() || !useDevelopmentStore.getState().temporaryCheats.enabled) return false;
	const world = useWorldStore.getState();
	const { dragonStore, resourceStore, optionsStore } = world;
	if (optionsStore.gameMode === 'lock-in' || !dragonStore.dragonSpawned || !resourceStore.dragon.isAlive) return false;
	const target = MILESTONES[MILESTONES.length - 1];
	if (worldMilestone(world) >= target.id) return true;
	const ageDays = ageForDiscovery(target.id) / 1440;
	if (resourceStore.dragon.ageDays < ageDays) {
		resourceStore.setDragon({ ageDays, stage: dragonStageForAge(ageDays) });
		dragonStore.recordDragonAge(ageDays);
	}
	// Earned Energy keeps the normal milestone lookup and save migration in sync.
	const difference = decimal(target.energy).minus(resourceStore.totalAllTime.energy);
	if (difference.gt(0)) resourceStore.addResource('energy', difference);
	return worldMilestone(useWorldStore.getState()) >= target.id;
}
