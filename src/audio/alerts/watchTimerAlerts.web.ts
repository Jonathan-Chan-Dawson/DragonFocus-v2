import { AppState } from 'react-native';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { timerAlert } from './schedule';

// Hidden tabs can be throttled or frozen. Try at the deadline and, if the
// browser suspended JS, ring once on return after the offline clock catches up.
export function watchTimerAlerts(ring: () => void) {
	let timeout: ReturnType<typeof setTimeout> | undefined;
	let deadline: number | undefined;
	const finish = () => {
		deadline = undefined;
		ring();
	};
	const subscription = AppState.addEventListener('change', state => {
		clearTimeout(timeout);
		const timer = appStoreSlices.productivity.getState().pomodoro;
		if (state === 'active') {
			if (deadline && timer.status === 'idle' && deadline <= Date.now()) finish();
			deadline = undefined;
			return;
		}
		deadline = timerAlert(timer, useAppStore.getState(), Date.now())?.at;
		if (deadline && deadline - Date.now() <= 2147483647) {
			timeout = setTimeout(finish, Math.max(0, deadline - Date.now()));
		}
	});
	return () => {
		clearTimeout(timeout);
		subscription.remove();
	};
}
