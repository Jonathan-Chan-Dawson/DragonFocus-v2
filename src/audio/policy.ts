import type { PomodoroStoreState } from '@/store/store-productivity/createPomodoroSlice';
import type { music } from '../assets/audio';
import { timerChimesEnabled, type AudioPreferences } from './preferences';
import type { Cue } from './cues';

export type Track = keyof typeof music;
type Timer = Pick<PomodoroStoreState, 'status' | 'isPaused' | 'secondsRemaining' | 'completedSessionCount'>;

// Automatic timer cues always use the saved preferences. Screen audio includes
// UI feedback and explicit previews, which follow the app when the timer hides.
export function screenAudio(settings: AudioPreferences, inTimer: boolean): AudioPreferences {
	if (!settings.timerMuted) return settings;
	return inTimer ? { ...settings, audioMuted: true } : { ...settings, timerMuted: false };
}

export function trackFor(settings: AudioPreferences, timer: Timer, inTimer = timer.status !== 'idle'): Track | null {
	if (settings.audioMuted || !settings.musicEnabled || !settings.musicVolume) return null;
	if (settings.timerMuted) return inTimer ? null : 'sanctuary';
	if (timer.isPaused) return null;
	if (timer.status === 'idle' || timer.status === 'countdown-break') return 'sanctuary';
	return settings.focusMusicEnabled ? 'stillwater' : null;
}

export function timerCue(before: Timer, after: Timer): Cue | null {
	if (after.status === 'idle') {
		if (before.status === 'idle') return null;
		const expired = before.status.startsWith('countdown-') && before.secondsRemaining === 0;
		return expired || after.completedSessionCount > before.completedSessionCount ? 'bell' : null;
	}
	if (before.status === 'idle') return 'start';
	if (before.isPaused !== after.isPaused) return after.isPaused ? 'pause' : 'start';
	return null;
}

const levels: Record<Cue, number> = {
	tap: 0.32, select: 0.45, gather: 0.4, purchase: 0.55, reward: 0.65,
	awaken: 0.85, start: 0.22, pause: 0.18, bell: 0.9,
};

export function cueVolume(settings: AudioPreferences, cue: Cue) {
	if (settings.audioMuted) return 0;
	const timer = cue === 'bell' || cue === 'start' || cue === 'pause';
	if (timer ? !timerChimesEnabled(settings) : !settings.effectsEnabled) return 0;
	return levels[cue] * (timer ? settings.chimeVolume : settings.soundEffectsVolume);
}

// Prevent duplicate child/parent feedback, rapid gathering noise and a second
// chime when a saved session transitions directly to a break.
export function createCueGate() {
	let previous: Cue | undefined;
	let last = -Infinity;
	return (cue: Cue, now: number) => {
		const elapsed = now - last;
		if (elapsed >= 0 && (
			(previous === 'bell' && elapsed < 450) ||
			(previous === 'awaken' && elapsed < 350 && cue !== 'bell') ||
			(cue === previous && elapsed < (cue === 'gather' ? 140 : 80)) ||
			(elapsed < 50 && cue !== 'bell' && cue !== 'awaken')
		)) return false;
		previous = cue;
		last = now;
		return true;
	};
}
