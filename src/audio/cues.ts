import type { effects } from '../assets/audio';

export type Cue = keyof typeof effects;

type Listener = (cue: Cue) => void;
let listener: Listener | undefined;

/** Controls stay independent of playback, native modules and the game stores. */
export function playCue(cue: Cue) {
	listener?.(cue);
}

export function listenForCues(handle: Listener) {
	listener = handle;
	return () => { if (listener === handle) listener = undefined; };
}
