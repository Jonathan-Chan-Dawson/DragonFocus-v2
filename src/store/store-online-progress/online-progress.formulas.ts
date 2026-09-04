import type { AppActivity } from '@/types/world.types';
import { decimal } from '@/utils/decimal';
import { useOfflineProgressStore } from '../store-offline-progress/_useOfflineProgressStore';
import { useProductivityStore } from '../store-productivity/_useProductivityStore';
import { getDeityLevels } from '../store-production/_useProductionStore';

export const onlineLog10 = (value: ReturnType<typeof decimal>) => (value.lte(0) ? 0 : Math.max(0, value.log10()));

export const activeStreakCount = () =>
	useProductivityStore
		.getState()
		.goals
		.incompleteHabits.filter(goal => goal.streakState === 'active')
		.reduce((total, goal) => total + goal.streak, 0);

export const pomodoroMultiplier = (levels: Record<string, number>, activity: AppActivity, ...ids: string[]) => {
	const offline = activity === 'off-app' || activity === 'allowed-app';
	if (activity !== 'pomodoro' && !offline) return decimal(1);
	const selectedOfflineBoosts = useOfflineProgressStore.getState().activeBoostIds;
	const pomodoro = useProductivityStore.getState().pomodoro;
	const selectedBoosts = offline ? selectedOfflineBoosts : pomodoro.activeBoostIds;
	const eligibleIds = ids.filter(id => {
		if (id === 'dual-boost') return selectedBoosts.length >= 2 && (offline || pomodoro.elapsedSeconds >= 15 * 60);
		if (id === 'trio-boost') return selectedBoosts.length >= 3 && (offline || pomodoro.elapsedSeconds >= 30 * 60);
		return selectedBoosts.includes(id) && (offline || pomodoro.elapsedSeconds >= 30);
	});
	const apolloLevel = getDeityLevels(levels, activeStreakCount() > 0).apollo ?? 0;
	const apolloEffect = apolloLevel > 0 ? decimal(2).times(decimal(1.5).pow(apolloLevel - 1)) : decimal(1);
	return eligibleIds.reduce(
		(multiplier, id) =>
			multiplier.times((() => {
				const baseMultiplier = decimal(
					id === 'chaos-gambit' ? 10
					: id === 'chaos-boost' ? 2
					: id === 'age-boost' ? 1.1
					: id === 'armory-boost' ? 1.25
					: id === 'dual-boost' || id === 'trio-boost' ? 1.5
					: 1.25,
				).pow(levels[id] ?? 0);
				if (id === 'calm-dragon-boost' || apolloLevel <= 0) return baseMultiplier;
				return decimal(1).plus(baseMultiplier.minus(1).times(apolloEffect));
			})()),
		decimal(1),
	);
};
