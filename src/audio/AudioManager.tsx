import { usePathname } from 'expo-router';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { listenForCues, playCue } from './cues';
import { createMixer } from './mixer';
import { screenAudio, timerCue, trackFor } from './policy';
import { watchTimerAlerts } from './alerts/watchTimerAlerts';

const { productivity, world, production } = appStoreSlices;

// Mount once, after hydration. A restored reward must not play again.
export function AudioManager() {
	const inTimer = usePathname() === '/focus-session';
	const timerScreen = useRef(inTimer);
	const refresh = useRef<(() => void) | undefined>(undefined);
	useLayoutEffect(() => {
		timerScreen.current = inTimer;
		refresh.current?.();
	}, [inTimer]);

	useEffect(() => {
		const mixer = createMixer();
		let unlocked = Platform.OS !== 'web';
		let visible = AppState.currentState === 'active';
		let failed = false;
		const safely = (action: () => void) => {
			if (failed) return;
			try { action(); }
			catch (error) {
				failed = true;
				console.warn('Audio is unavailable on this device.', error);
				mixer.release();
			}
		};
		const update = () => {
			const settings = useAppStore.getState();
			const track = trackFor(settings, productivity.getState().pomodoro, timerScreen.current);
			safely(() => mixer.update(screenAudio(settings, timerScreen.current), track, unlocked && visible));
		};
		refresh.current = update;
		const unlock = () => {
			if (unlocked) return;
			unlocked = true;
			update();
		};
		if (Platform.OS === 'web') {
			document.addEventListener('click', unlock, true);
			document.addEventListener('keydown', unlock, true);
		}
		// Offline catch-up runs first (AppManagers mounts before us). Keep the
		// mixer hidden during that replay so a lock-screen bell never rings twice.
		const lifecycle = AppState.addEventListener('change', state => {
			visible = state === 'active';
			update();
		});
		const stop = [
			watchTimerAlerts(() => {
				if (unlocked) safely(() => mixer.cue('bell', useAppStore.getState()));
			}),
			listenForCues(cue => {
				if (visible && unlocked) safely(() => mixer.cue(cue, screenAudio(useAppStore.getState(), timerScreen.current)));
			}),
			useAppStore.subscribe(update),
			productivity.subscribe(({ pomodoro: next }, { pomodoro: prev }) => {
				if (next.status === prev.status && next.isPaused === prev.isPaused) return;
				const cue = timerCue(prev, next);
				// Starts precede navigation, and expiry can occur while minimized.
				if (cue && visible && unlocked) safely(() => mixer.cue(cue, useAppStore.getState()));
				update();
			}),
			production.subscribe((next, prev) => {
				if (next.unlockState.milestone > prev.unlockState.milestone) playCue('awaken');
			}),
			world.subscribe((next, prev) => {
				const dragon = next.resourceStore.dragon;
				const old = prev.resourceStore.dragon;
				if (next.dragonStore.dragonSpawned && dragon.isAlive &&
					(!prev.dragonStore.dragonSpawned || !old.isAlive || old.stage !== dragon.stage)) playCue('awaken');
			}),
		];
		update();
		return () => {
			refresh.current = undefined;
			lifecycle.remove();
			stop.forEach(unsubscribe => unsubscribe());
			if (Platform.OS === 'web') {
				document.removeEventListener('click', unlock, true);
				document.removeEventListener('keydown', unlock, true);
			}
			if (!failed) mixer.release();
		};
	}, []);
	return null;
}
