import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { FocusSessionMode } from '@/store/store-productivity/createPomodoroSlice';
import type { GoalArchetype } from '@/types/goals.types';
import { router } from 'expo-router';

type Launch = {
	goalIds: string[];
	mode?: Exclude<FocusSessionMode, 'break'>;
	pillar?: GoalArchetype;
	wallCountdown?: boolean;
	replace?: boolean;
	beforeOpen?: () => void;
};

/** Every shortcut uses the duration shown in Focus and resumes a running session. */
export function launchFocus({ goalIds, pillar, mode = 'pomodoro', wallCountdown = false, replace = false, beforeOpen }: Launch) {
	const timer = useProductivityStore.getState().pomodoro;
	if (timer.status !== 'idle') {
		beforeOpen?.();
		router.navigate('/focus-session');
		return true;
	}
	const started = mode === 'stopwatch' || (mode === 'wall' && !wallCountdown)
		? timer.startCountUp(mode, goalIds, pillar)
		: timer.startCountdown(timer.preferredMinutes, mode, goalIds, pillar);
	if (!started) return false;
	beforeOpen?.();
	const route = { pathname: '/focus-session' as const, params: { mode, wallCountdown: String(wallCountdown) } };
	if (replace) router.replace(route);
	else router.push(route);
	return true;
}
