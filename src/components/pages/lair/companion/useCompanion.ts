import { canNameDragon, stageLabel } from '@/data/world-data/dragon-growth';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { DragonStage } from '@/types/world.types';
import { nexusLine } from './voice';

export function useCompanionName() {
	return useWorldStore(({ dragonStore, optionsStore, resourceStore }) =>
		optionsStore.gameMode !== 'lock-in' && dragonStore.dragonSpawned && resourceStore.dragon.isAlive && optionsStore.nexusSettings.showDragonQuotes
			? canNameDragon(resourceStore.dragon.stage) && resourceStore.dragon.name !== WORLD_CONSTANTS.dragon.defaultName
				? resourceStore.dragon.name : stageLabel(resourceStore.dragon.stage)
			: undefined);
}

export function useNexusLine(stage: DragonStage, focused: number, tapped = false) {
	const name = useCompanionName();
	const status = useProductivityStore(state => state.pomodoro.status);
	const latest = useProductivityStore(state => state.pomodoro.focusHistory[0]);
	const sessionCount = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const surveys = useProductivityStore(state => state.surveys);
	const recovering = useProductivityStore(state => state.goals.incompleteHabits.some(habit =>
		habit.streakState === 'cracked' || habit.streakState === 'frozen'));
	const response = surveys.checkOutCompleted ? surveys.activeSession.checkOut : surveys.checkInCompleted ? surveys.activeSession.checkIn : undefined;
	return name && nexusLine({
		stage, status, focused, lastDay: latest?.date, recovering,
		session: tapped && latest ? { record: latest, count: sessionCount } : undefined,
		mood: response?.mood,
		checkIns: surveys.checkInCompleted ? surveys.checkInStreak : 0,
	}, new Date());
}
