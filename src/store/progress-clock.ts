import type { AppStoreSlices } from './useAppStore';
import { setTestSpeed, testInterval } from './store-development/test-clock';

// Settle the fractional foreground interval under the old timer state before
// a user action changes it. Tests and simulations can still tick explicitly.
let settle: (() => void) | undefined;
export const settleProgress = () => settle?.();

export function createProgressClock({ productivity, online, offline, world }: AppStoreSlices, savedAt?: number) {
	let previous: number | undefined;
	const timer = productivity.getState().pomodoro;
	const background = offline.getState();
	// A process kill may skip the background event. An explicit background
	// marker already covers that interval and always takes precedence.
	if (!background.lastBackgroundAt && timer.status !== 'idle' && !timer.isPaused &&
		savedAt !== undefined && Number.isFinite(savedAt) && savedAt > 0 && savedAt <= Date.now()) {
		background.markBackgrounded(new Date(savedAt));
	}

	function advance(now = Date.now()) {
		if (previous === undefined) return;
		const elapsed = now - previous;
		previous = now;
		if (elapsed > 0) online.getState().tickWorld(testInterval(elapsed / 1000, productivity.getState().pomodoro));
	}
	function suspend() {
		const now = Date.now();
		advance(now);
		setTestSpeed(1);
		previous = undefined;
		if (!offline.getState().lastBackgroundAt) offline.getState().markBackgrounded(new Date(now));
		world.getState().optionsStore.setActivity('off-app');
	}
	function resume() {
		if (previous !== undefined) return;
		const now = Date.now();
		online.getState().giveOfflineProgress();
		if (world.getState().optionsStore.activity === 'off-app') world.getState().optionsStore.setActivity('idle');
		previous = now;
	}
	settle = advance;
	return {
		advance, suspend, resume,
		stop() {
			if (settle === advance) settle = undefined;
		},
	};
}
