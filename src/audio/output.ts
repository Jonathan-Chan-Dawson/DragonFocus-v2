import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { Output } from './output.types';

export function createOutput(): Output {
	void setAudioModeAsync({
		playsInSilentMode: false,
		shouldPlayInBackground: false,
		interruptionMode: 'mixWithOthers',
	}).catch(() => {});
	return {
		voice(asset, loop) {
			const player = createAudioPlayer(asset, { updateInterval: 1000 });
			player.loop = loop;
			return {
				play() {
					if (!loop && player.currentTime > 0) void player.seekTo(0).catch(() => {});
					player.play();
				},
				pause: () => player.pause(),
				setVolume: level => { player.volume = level; },
				release: () => player.release(),
			};
		},
		release() {},
	};
}
