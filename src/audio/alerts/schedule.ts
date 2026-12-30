import type { PomodoroStoreState } from '@/store/store-productivity/createPomodoroSlice';
import type { AudioPreferences } from '../preferences';

type Timer = Pick<PomodoroStoreState, 'status' | 'secondsRemaining' | 'isPaused' | 'activeDurationSeconds'>;
export type TimerAlert = { at: number; isBreak: boolean };

export function timerAlert(timer: Timer, settings: AudioPreferences, now: number): TimerAlert | null {
	if (timer.isPaused || (timer.status !== 'countdown-active' && timer.status !== 'countdown-break')) return null;
	if (settings.audioMuted || !settings.chimesEnabled || !settings.chimeVolume || !(timer.secondsRemaining > 0)) return null;
	return { at: now + Math.ceil(timer.secondsRemaining * 1000), isBreak: timer.status === 'countdown-break' };
}

// Remaining time changes every frame. Only changes to the deadline need a replacement.
export function deadlineChanged(prev: Timer, next: Timer) {
	return prev.status !== next.status || prev.isPaused !== next.isPaused ||
		prev.activeDurationSeconds !== next.activeDurationSeconds;
}

export function chimeSettingChanged(prev: AudioPreferences, next: AudioPreferences) {
	return prev.audioMuted !== next.audioMuted || prev.chimesEnabled !== next.chimesEnabled ||
		!!prev.chimeVolume !== !!next.chimeVolume;
}

type Driver = {
	cancel: () => Promise<void>;
	authorize: (ask: boolean) => Promise<boolean>;
	schedule: (alert: TimerAlert) => Promise<void>;
	failed: (error: unknown) => void;
};

// A permission prompt or slow OS request may outlive the session. Serialize
// operations on our one identifier so a late result cannot re-arm a muted timer.
export function createAlertQueue(driver: Driver) {
	let generation = 0;
	let pending = Promise.resolve();
	return (alert: TimerAlert | null, ask = false) => {
		const id = ++generation;
		pending = pending.then(async () => {
			if (id !== generation) return;
			if (!alert) return driver.cancel();
			try {
				const allowed = await driver.authorize(ask);
				if (id !== generation) return;
				if (!allowed || alert.at <= Date.now()) return driver.cancel();
				await driver.schedule(alert);
			} catch (error) {
				// A failed replacement must not leave the old deadline armed.
				driver.failed(error);
				if (id === generation) await driver.cancel();
			}
		}).catch(driver.failed);
		return pending;
	};
}
