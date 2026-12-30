const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { useAppStore } = require('@/store/useAppStore');
const { DEFAULT_AUDIO_PREFERENCES: defaults } = require('@/audio/preferences');
const { createCueGate, trackFor, cueVolume, timerCue, screenAudio } = require('@/audio/policy');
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

test('timer mute survives a reload independently of master mute and resets with preferences', async () => {
	const storage = require('@react-native-async-storage/async-storage');
	const { flushSaves } = require('@/store/persistence');
	const { getItem, setItem } = storage;
	const app = useAppStore.getState();
	try {
		let save;
		storage.setItem = (key, value) => { if (key === 'dragonfocus:app') save = value; };
		app.setTimerMuted(true);
		await flushSaves();
		assert.equal(JSON.parse(save).state.audioMuted, false);
		storage.getItem = () => save;
		storage.setItem = setItem;
		app.setTimerMuted(false);
		await useAppStore.persist.rehydrate();
		assert.equal(useAppStore.getState().timerMuted, true);
		app.setAudioMuted(true);
		app.setTimerMuted(false);
		assert.equal(useAppStore.getState().audioMuted, true);
		app.setTimerMuted(true);
		app.setAudioMuted(false);
		assert.equal(useAppStore.getState().timerMuted, true);
	} finally {
		Object.assign(storage, { getItem, setItem });
		await app.resetEverything();
	}
	assert.equal(useAppStore.getState().timerMuted, false);
});

test('a muted session silences all timer sounds while app audio and previews return on minimize', () => {
	const settings = { ...defaults, timerMuted: true };
	assert.equal(trackFor(settings, idle), 'sanctuary');
	for (const timer of [working, resting, { ...working, status: 'count-up' }, { ...working, isPaused: true }]) {
		assert.equal(trackFor(settings, timer, true), null);
		assert.equal(trackFor(settings, timer, false), 'sanctuary');
	}
	for (const cue of ['start', 'pause', 'bell']) assert.equal(cueVolume(settings, cue), 0);
	assert.equal(cueVolume(screenAudio(settings, true), 'tap'), 0);
	assert.ok(cueVolume(screenAudio(settings, false), 'tap') > 0);
	assert.ok(cueVolume(screenAudio(settings, false), 'bell') > 0);
	const master = { ...settings, audioMuted: true };
	assert.equal(trackFor(master, working, false), null);
	assert.equal(cueVolume(screenAudio(master, false), 'bell'), 0);
	assert.equal(cueVolume(screenAudio(master, true), 'reward'), 0);
	assert.equal(trackFor({ ...settings, musicEnabled: false }, working, false), null);
	assert.deepEqual(settings, { ...defaults, timerMuted: true });
});

test('music starts quietly and follows work, pause and break independently of navigation', () => {
	assert.equal(defaults.musicVolume, 0.2);
	assert.equal(trackFor(defaults, idle), 'sanctuary');
	assert.equal(trackFor({ ...defaults, musicEnabled: false }, idle), null);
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

test('pause and resume are quieter than the unchanged completion bell', () => {
	const full = { ...defaults, chimeVolume: 1 };
	const paused = { ...working, isPaused: true };
	for (const cue of [timerCue(working, paused), timerCue(paused, working)]) {
		assert.ok(cueVolume(full, cue) > 0 && cueVolume(full, cue) <= 0.25);
	}
	assert.equal(cueVolume(full, 'bell'), 0.9);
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

const { chimeSettingChanged, createAlertQueue, deadlineChanged, timerAlert } = require('@/audio/alerts/schedule');

test('only audible, running countdowns receive a lock-screen deadline', () => {
	const now = 1_000_000;
	assert.deepEqual(timerAlert(working, defaults, now), { at: now + 12_000, isBreak: false });
	assert.deepEqual(timerAlert(resting, { ...defaults, effectsEnabled: false }, now), { at: now + 12_000, isBreak: true });
	for (const timer of [idle, { ...working, status: 'count-up' }, { ...working, isPaused: true }, { ...working, secondsRemaining: 0 }]) {
		assert.equal(timerAlert(timer, defaults, now), null);
	}
	for (const change of [{ audioMuted: true }, { timerMuted: true }, { chimeVolume: 0 }, { chimesEnabled: false }]) {
		const next = { ...defaults, ...change };
		assert.ok(chimeSettingChanged(defaults, next));
		assert.ok(chimeSettingChanged(next, defaults));
		assert.equal(timerAlert(working, next, now), null);
		assert.equal(timerAlert(resting, next, now), null);
	}
	assert.equal(chimeSettingChanged(defaults, { ...defaults, musicVolume: 0 }), false);
});

test('real session ticks keep one alert, pause, adjustment, resume and discard replace it', () => {
	const timer = () => require('@/store/useAppStore').appStoreSlices.productivity.getState().pomodoro;
	const alerts = [];
	const stop = require('@/store/useAppStore').appStoreSlices.productivity.subscribe((next, prev) => {
		if (deadlineChanged(prev.pomodoro, next.pomodoro)) alerts.push(timerAlert(next.pomodoro, defaults, 0)?.at ?? null);
	});
	try {
		timer().startCountdown(5);
		timer().tick(10);
		timer().setControlsHidden(true);
		timer().adjustTime(-60);
		timer().pause();
		timer().tick(60);
		timer().resume();
		timer().endSession(false);
		timer().startBreak('short');
		timer().tick(300);
		assert.deepEqual(alerts, [300000, 230000, null, 230000, null, 300000, null]);
	} finally { stop(); }
});

test('muting during authorization invalidates the outstanding schedule request', async () => {
	let grant;
	const permission = new Promise(resolve => { grant = resolve; });
	const events = [];
	const update = createAlertQueue({
		async authorize(ask) { events.push(ask); return permission; },
		async schedule() { events.push('scheduled'); },
		async cancel() { events.push('cancelled'); },
		failed: assert.fail,
	});
	const start = update({ at: Date.now() + 5000, isBreak: false }, true);
	await Promise.resolve();
	const mute = update(null);
	grant(true);
	await Promise.all([start, mute]);
	assert.deepEqual(events, [true, 'cancelled']);
});

test('expired and denied alerts are cleared, and the last rapid adjustment wins', async () => {
	let allowed = false;
	const events = [];
	const update = createAlertQueue({
		async authorize() { return allowed; },
		async schedule(alert) { events.push(alert.at); },
		async cancel() { events.push('cancelled'); },
		failed: assert.fail,
	});
	const at = Date.now() + 60000;
	await update({ at, isBreak: false });
	allowed = true;
	await update({ at: Date.now() - 1, isBreak: false });
	await Promise.all([update({ at, isBreak: false }), update({ at: at + 5000, isBreak: false })]);
	assert.deepEqual(events, ['cancelled', 'cancelled', at + 5000]);
});

test('native alerts use the bundled bell and replace only the Dragon Focus deadline', async () => {
	const { registerHooks } = require('node:module');
	const fs = require('node:fs');
	const hooks = registerHooks({
		resolve(id, context, next) {
			if (id === 'expo-notifications' || id === 'react-native') return { shortCircuit: true, url: 'test:' + id };
			return next(id, context);
		},
		load(url, context, next) {
			if (url === 'test:expo-notifications' || url === 'test:react-native') {
				return { shortCircuit: true, format: 'commonjs', source: 'module.exports = {};' };
			}
			return next(url, context);
		},
	});
	try {
		const scheduled = [];
		let cancelled;
		let prompted = 0;
		let channel;
		const platform = { OS: 'android', Version: 35 };
		require('react-native').Platform = platform;
		Object.assign(require('expo-notifications'), {
			AndroidImportance: { DEFAULT: 5, HIGH: 6 },
			IosAuthorizationStatus: { PROVISIONAL: 3 },
			SchedulableTriggerInputTypes: { DATE: 'date' },
			async setNotificationChannelAsync(id, config) { channel = { id, ...config }; return channel; },
			async getPermissionsAsync() {
				return prompted ? { granted: true } : { granted: false, status: 'denied', canAskAgain: true };
			},
			async requestPermissionsAsync() { prompted++; return { granted: true }; },
			async scheduleNotificationAsync(request) { scheduled.push(request); },
			async cancelScheduledNotificationAsync(id) { cancelled = id; },
		});
		const { updateAlert, readAccess } = require('@/audio/alerts/notifications');
		const at = Date.now() + 30_000;
		await updateAlert({ at, isBreak: false }, true);
		assert.equal(prompted, 1);
		assert.equal(readAccess(), 'ready');
		assert.equal(scheduled[0].trigger.channelId, channel.id);
		assert.equal(scheduled[0].trigger.date.getTime(), at);
		assert.equal(scheduled[0].content.sound, channel.sound);
		const plugin = require('../app.json').expo.plugins.find(item => item[0] === 'expo-notifications');
		const wav = plugin[1].sounds[0];
		assert.ok(wav.endsWith('/' + channel.sound));
		assert.equal(fs.readFileSync(wav).toString('ascii', 0, 4), 'RIFF');
		platform.OS = 'ios';
		await updateAlert({ at: at + 5000, isBreak: true }, true);
		await updateAlert(null);
		assert.equal(prompted, 1);
		assert.equal(scheduled[1].content.title, 'Break complete');
		assert.equal(scheduled[1].content.sound, channel.sound);
		assert.equal(scheduled[0].identifier, scheduled[1].identifier);
		assert.equal(cancelled, scheduled[0].identifier);
	} finally { hooks.deregister(); }
});
