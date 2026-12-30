import { AppState } from 'react-native';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { chimeSettingChanged, deadlineChanged, timerAlert } from './schedule';

// Hidden tabs can be throttled or frozen. Try at the deadline and, if the
// browser suspended JS, ring once on return after the offline clock catches up.
export function watchTimerAlerts(ring: () => void) {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	let deadline: number | undefined;
	const finish = () => {
		deadline = undefined;
		ring();
	};
	const sync = () => {
		clearTimeout(timeout);
		const timer = appStoreSlices.productivity.getState().pomodoro;
		if (AppState.currentState === 'active') {
			if (deadline && timer.status === 'idle' && deadline <= Date.now()) finish();
			deadline = undefined;
			return;
		}
		deadline = timerAlert(timer, useAppStore.getState(), Date.now())?.at;
		if (deadline && deadline - Date.now() <= 2147483647) {
			timeout = setTimeout(finish, Math.max(0, deadline - Date.now()));
		}
	};
	const subscription = AppState.addEventListener('change', sync);
	const settings = useAppStore.subscribe((next, previous) => {
		if (AppState.currentState !== 'active' && chimeSettingChanged(previous, next)) sync();
	});
	const timer = appStoreSlices.productivity.subscribe((next, previous) => {
		if (AppState.currentState !== 'active' && deadlineChanged(previous.pomodoro, next.pomodoro)) sync();
	});
	if (AppState.currentState !== 'active') sync();
	return () => {
		clearTimeout(timeout);
		subscription.remove();
		settings();
		timer();
	};
}
