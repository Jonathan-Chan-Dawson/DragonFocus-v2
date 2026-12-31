import { AppState } from 'react-native';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { cancelTestAlert, updateAlert } from './notifications';
import { chimeSettingChanged, deadlineChanged, timerAlert } from './schedule';

const { productivity } = appStoreSlices;

export function watchTimerAlerts(_webBell: () => void) {
	const sync = (ask = false) => {
		void updateAlert(timerAlert(productivity.getState().pomodoro, useAppStore.getState(), Date.now()), ask);
	};
	const timer = productivity.subscribe(({ pomodoro: next }, { pomodoro: prev }) => {
		if (deadlineChanged(prev, next)) sync(true);
	});
	const settings = useAppStore.subscribe((next, prev) => {
		if (chimeSettingChanged(prev, next)) {
			void cancelTestAlert().catch(() => {});
			sync(true);
		}
	});
	const lifecycle = AppState.addEventListener('change', state => {
		if (state === 'active') sync();
	});
	sync();
	return () => {
		timer();
		settings();
		lifecycle.remove();
	};
}
