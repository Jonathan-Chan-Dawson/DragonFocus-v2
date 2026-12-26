import { Asset } from 'expo-asset';
import type { Output } from './output.types';

// A shared context makes a later timer bell possible without a second gesture.
// Decode each small effect once. Stream the two long tracks to bound memory.
export function createOutput(): Output {
	const context = new AudioContext();
	void context.resume().catch(() => {});
	return {
		voice(asset, loop) {
			const url = Asset.fromModule(asset).uri;
			const gain = context.createGain();
			gain.connect(context.destination);
			const setVolume = (value: number) => {
				gain.gain.setTargetAtTime(value, context.currentTime, loop ? 0.08 : 0.005);
			};
			gain.gain.value = 0;
			if (loop) {
				const track = new Audio(url);
				track.loop = true;
				const source = context.createMediaElementSource(track);
				source.connect(gain);
				return {
					play: () => { void track.play().catch(() => {}); },
					pause: () => track.pause(),
					setVolume,
					release() {
						track.pause();
						track.removeAttribute('src');
						track.load();
						source.disconnect();
						gain.disconnect();
					},
				};
			}
			let current: AudioBufferSourceNode | undefined;
			let buffer: Promise<AudioBuffer> | undefined;
			let request = 0;
			const pause = () => {
				request++;
				current?.stop();
				current?.disconnect();
				current = undefined;
			};
			return {
				play() {
					pause();
					const id = request;
					buffer ??= fetch(url).then(response => response.arrayBuffer()).then(data => context.decodeAudioData(data));
					void buffer.then(decoded => {
						if (request !== id) return;
						current = context.createBufferSource();
						current.buffer = decoded;
						current.connect(gain);
						current.start();
					}).catch(() => { buffer = undefined; });
				},
				pause,
				setVolume,
				release() { pause(); gain.disconnect(); },
			};
		},
		release() { void context.close().catch(() => {}); },
	};
}
