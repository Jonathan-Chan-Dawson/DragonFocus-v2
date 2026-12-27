import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { DragonStage } from '@/types/world.types';
import { nexusLine } from './voice';

export function useCompanionName() {
	return useWorldStore(({ dragonStore, optionsStore, resourceStore }) =>
		optionsStore.gameMode !== 'lock-in' && dragonStore.dragonSpawned && resourceStore.dragon.isAlive && optionsStore.nexusSettings.showDragonQuotes
			? resourceStore.dragon.name : undefined);
}

export function useNexusLine(stage: DragonStage, focused: number) {
	const name = useCompanionName();
	const status = useProductivityStore(state => state.pomodoro.status);
	const lastDay = useProductivityStore(state => state.pomodoro.focusHistory[0]?.date);
	const surveys = useProductivityStore(state => state.surveys);
	const recovering = useProductivityStore(state => state.goals.incompleteHabits.some(habit =>
		habit.streakState === 'cracked' || habit.streakState === 'frozen'));
	const response = surveys.checkOutCompleted ? surveys.activeSession.checkOut : surveys.checkInCompleted ? surveys.activeSession.checkIn : undefined;
	return name && nexusLine({
		stage, status, focused, lastDay, recovering,
		mood: response?.mood,
		checkIns: surveys.checkInCompleted ? surveys.checkInStreak : 0,
	}, new Date());
}
