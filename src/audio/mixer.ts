import { effects, music } from '../assets/audio';
import type { Cue } from './cues';
import { createOutput } from './output';
import type { Output, Voice } from './output.types';
import { createCueGate, cueVolume, type Track } from './policy';
import type { AudioPreferences } from './preferences';

export function createMixer(open: () => Output = createOutput) {
	const voices = new Map<Cue, Voice>();
	const tracks = new Map<Track, Voice>();
	const allow = createCueGate();
	let output: Output | undefined;
	let active: Track | null = null;
	let volume = 0;

	function getVoice<K extends string>(bank: Map<K, Voice>, id: K, asset: number, loop: boolean) {
		let voice = bank.get(id);
		if (!voice) {
			output ??= open();
			voice = output.voice(asset, loop);
			bank.set(id, voice);
		}
		return voice;
	}

	function changeMusic(track: Track | null, level: number) {
		if (active !== track && active) tracks.get(active)?.pause();
		if (track && (track !== active || level !== volume)) {
			const voice = getVoice(tracks, track, music[track], true);
			voice.setVolume(level);
			if (active !== track) voice.play();
		}
		active = track;
		volume = level;
	}

	return {
		cue(cue: Cue, settings: AudioPreferences) {
			const level = cueVolume(settings, cue);
			if (!level || !allow(cue, Date.now())) return;
			const voice = getVoice(voices, cue, effects[cue], false);
			voice.setVolume(level);
			voice.play();
		},
		update(settings: AudioPreferences, track: Track | null, visible: boolean) {
			changeMusic(visible ? track : null, settings.musicVolume);
			voices.forEach((voice, cue) => {
				const level = visible ? cueVolume(settings, cue) : 0;
				if (level) voice.setVolume(level);
				else voice.pause();
			});
		},
		release() {
			voices.forEach(voice => voice.release());
			tracks.forEach(voice => voice.release());
			output?.release();
		},
	};
}
