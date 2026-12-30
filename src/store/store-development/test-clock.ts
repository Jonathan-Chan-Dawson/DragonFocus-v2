import { create } from 'zustand';
import { localTestingEnabled } from './local-testing';
import { useDevelopmentStore } from './_useDevelopmentStore';

export const speeds = [1, 5, 30, 60, 300] as const;
const zero = { real: 0, played: 0, focused: 0 };
export const useTestClock = create(() => ({ ...zero, speed: 1 }));
export function setTestSpeed(speed: number) {
	if (speed === 1 || (localTestingEnabled() && useDevelopmentStore.getState().temporaryCheats.enabled && speeds.some(x => x === speed))) {
		useTestClock.setState({ speed });
	}
}
export function clearTestClock() {
	useTestClock.setState({ ...zero, speed: 1 });
}
useDevelopmentStore.subscribe(state => {
	if (!state.temporaryCheats.enabled) clearTestClock();
});

type Timer = { status: string; isPaused: boolean; secondsRemaining: number };
export function testInterval(seconds: number, timer: Timer) {
	const speed = useTestClock.getState().speed;
	if (speed === 1 || !localTestingEnabled() || !useDevelopmentStore.getState().temporaryCheats.enabled) return seconds;
	const played = seconds * speed;
	const focused = timer.isPaused ? 0 : timer.status === 'countdown-active' ? Math.min(played, timer.secondsRemaining)
		: timer.status === 'count-up' || timer.status === 'crimson-heart' ? played : 0;
	useTestClock.setState(state => ({ real: state.real + seconds, played: state.played + played, focused: state.focused + focused }));
	return played;
}
