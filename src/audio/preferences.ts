export type AudioPreferences = {
	audioMuted: boolean;
	musicEnabled: boolean;
	effectsEnabled: boolean;
	focusMusicEnabled: boolean;
	chimesEnabled: boolean;
	musicVolume: number;
	soundEffectsVolume: number;
	chimeVolume: number;
};

// Keep volume keys flat so previous saves retain their levels, including zero.
export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
	audioMuted: false,
	musicEnabled: false,
	effectsEnabled: true,
	focusMusicEnabled: true,
	chimesEnabled: true,
	musicVolume: 0.5,
	soundEffectsVolume: 0.8,
	chimeVolume: 0.8,
};

export function clampVolume(value: number) {
	return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}
