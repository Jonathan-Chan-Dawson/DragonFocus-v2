const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { useAppStore } = require('@/store/useAppStore');
const { DEFAULT_AUDIO_PREFERENCES: defaults } = require('@/audio/preferences');
const { createCueGate, trackFor, cueVolume, timerCue } = require('@/audio/policy');
const { createMixer } = require('@/audio/mixer');
const { listenForCues, playCue } = require('@/audio/cues');
const music = { ...defaults, musicEnabled: true };
const idle = { status: 'idle', isPaused: false, completedSessionCount: 0, secondsRemaining: 0 };
const working = { ...idle, status: 'countdown-active', secondsRemaining: 12 };
const resting = { ...working, status: 'countdown-break' };

test('audio preferences keep stored levels through mute, clamp input and reset cleanly', async () => {
	const app = useAppStore.getState();
	app.setMusicVolume(0.23);
	app.setSoundEffectsVolume(2);
	app.setChimeVolume(-1);
	app.setAudioMuted(true);
	app.setAudioMuted(false);
	const saved = useAppStore.getState();
	assert.deepEqual([saved.musicVolume, saved.soundEffectsVolume, saved.chimeVolume], [0.23, 1, 0]);
	await app.resetEverything();
	for (const [key, value] of Object.entries(defaults)) assert.equal(useAppStore.getState()[key], value);
});

test('music is opt-in and follows work, pause and break independently of navigation', () => {
	assert.equal(trackFor(defaults, idle), null);
	assert.equal(trackFor(music, idle), 'sanctuary');
	assert.equal(trackFor(music, resting), 'sanctuary');
	for (const status of ['count-up', 'countdown-active', 'crimson-heart']) {
		assert.equal(trackFor(music, { ...working, status }), 'stillwater');
	}
	assert.equal(trackFor(music, { ...working, isPaused: true }), null);
	assert.equal(trackFor({ ...music, focusMusicEnabled: false }, working), null);
	assert.equal(trackFor({ ...music, musicVolume: 0 }, idle), null);
});

test('chimes can remain enabled alone, master mute silences all channels', () => {
	const quiet = { ...music, effectsEnabled: false };
	assert.equal(cueVolume(quiet, 'reward'), 0);
	assert.ok(cueVolume(quiet, 'bell') > 0);
	assert.equal(cueVolume({ ...music, chimesEnabled: false }, 'start'), 0);
	const muted = { ...music, audioMuted: true };
	assert.equal(cueVolume(muted, 'gather'), 0);
	assert.equal(cueVolume(muted, 'bell'), 0);
	assert.equal(trackFor(muted, idle), null);
});

test('a timer rings on expiry or save, never on a tick or discard', () => {
	assert.equal(timerCue(idle, working), 'start');
	assert.equal(timerCue(working, { ...working, secondsRemaining: 11 }), null);
	assert.equal(timerCue(working, { ...working, isPaused: true }), 'pause');
	assert.equal(timerCue({ ...working, isPaused: true }, working), 'start');
	assert.equal(timerCue(working, idle), null);
	assert.equal(timerCue(resting, idle), null);
	assert.equal(timerCue(working, { ...idle, completedSessionCount: 1 }), 'bell');
	for (const state of [working, resting]) assert.equal(timerCue({ ...state, secondsRemaining: 0 }, idle), 'bell');
});

test('rapid gathering and overlapping transitions only sound once', () => {
	const gate = createCueGate();
	assert.ok(gate('gather', 100));
	assert.equal(gate('gather', 200), false);
	assert.ok(gate('gather', 240));
	assert.ok(gate('awaken', 245));
	assert.equal(gate('tap', 247), false);
	assert.ok(gate('bell', 249));
	assert.equal(gate('start', 250), false);
});

test('root teardown and remount never leave duplicate cue listeners', () => {
	const events = [];
	const old = listenForCues(() => events.push('old'));
	const stop = listenForCues(cue => events.push(cue));
	old();
	playCue('select');
	stop();
	playCue('reward');
	assert.deepEqual(events, ['select']);
});

test('mixer reuses voices, stops when hidden and releases every player', () => {
	const voices = [];
	const mixer = createMixer(() => ({
		voice() {
			const voice = {
				plays: 0, paused: false, released: false,
				play() { this.plays++; this.paused = false; },
				pause() { this.paused = true; },
				setVolume(value) { this.level = value; },
				release() { this.released = true; },
			};
			voices.push(voice);
			return voice;
		},
		release() {},
	}));
	mixer.update(defaults, null, true);
	assert.equal(voices.length, 0);
	mixer.update(music, 'sanctuary', true);
	mixer.update({ ...music, musicVolume: 0.1 }, 'sanctuary', true);
	assert.equal(voices[0].plays, 1);
	assert.equal(voices[0].level, 0.1);
	mixer.update(music, 'stillwater', true);
	assert.ok(voices[0].paused);
	mixer.cue('bell', music);
	mixer.update(music, 'stillwater', false);
	assert.ok(voices.every(v => v.paused));
	mixer.update(music, 'stillwater', true);
	assert.equal(voices.length, 3);
	assert.equal(voices[1].plays, 2);
	assert.equal(voices[2].plays, 1);
	mixer.release();
	assert.ok(voices.every(v => v.released));
});
