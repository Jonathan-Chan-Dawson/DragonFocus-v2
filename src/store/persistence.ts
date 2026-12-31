import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, type PersistStorage, type StorageValue } from 'zustand/middleware';
import type { ProductivityStoreState } from './store-productivity/_useProductivityStore';

import { afterRecovery, TIMER_KEY } from './save-journal';
export { TIMER_KEY };

let restoring = false;
let saveFailed = false;
const listeners = new Set<() => void>();
export const hasSaveError = () => saveFailed;
export function watchSaveErrors(listener: () => void) {
	listeners.add(listener);
	return () => { listeners.delete(listener); };
}
function reportFailure(value: boolean) {
	if (saveFailed === value) return;
	saveFailed = value;
	listeners.forEach(fn => fn());
}

export async function stopForRestore() {
	if (restoring) throw Error('Restore already in progress.');
	restoring = true;
	await beforeStorageReset();
}
export function resumeSaving() { restoring = false; }
const interval = 1000;
const pending = new Map<string, () => string>();
let lastFlush = Date.now();
let depth = 0;
let queued = false;
let inFlight: Promise<void> | undefined;
let retry: ReturnType<typeof setTimeout> | undefined;
let generation = 0;

// A reset must wait for the native write already in progress, drop queued
// retries and force the first subsequent timer update to include a new base.
export async function beforeStorageReset() {
	await inFlight;
	if (retry) clearTimeout(retry);
	retry = undefined;
	pending.clear();
	restoredAt = undefined;
	generation++;
}

// Retain immutable snapshots, not JSON strings. Only the last state of each
// store in a simulation interval ever reaches JSON.stringify.
function enqueue(key: string, encode: () => string) {
	if (restoring) return;
	pending.set(key, encode);
	if (!depth && !queued) {
		queued = true;
		// A synchronous purchase can touch several stores. Commit them together.
		queueMicrotask(() => {
			queued = false;
			void flushSaves();
		});
	}
}

export function flushSaves(): Promise<void> {
	if (inFlight) return inFlight.then(() => pending.size && !retry ? flushSaves() : undefined);
	if (!pending.size) return Promise.resolve();
	if (retry) clearTimeout(retry);
	retry = undefined;
	lastFlush = Date.now();
	const batch = new Map(pending);
	pending.clear();
	const failed = (error: unknown) => {
		for (const [key, encode] of batch) if (!pending.has(key)) pending.set(key, encode);
		reportFailure(true);
		console.warn('Could not save Dragon Focus. Retrying.', error);
		retry = setTimeout(() => { void flushSaves(); }, interval);
	};
	try {
		const entries = Array.from(batch, ([key, encode]): [string, string] => [key, encode()]);
		const request = AsyncStorage.multiSet(entries);
		if (request) {
			inFlight = request.then(() => reportFailure(false), failed).finally(() => { inFlight = undefined; });
			return inFlight;
		}
	} catch (error) {
		failed(error);
	}
	return Promise.resolve();
}

// Only simulation writes are throttled. UI actions flush at the end of their
// synchronous transaction. Offline replay wraps all segments in one boundary.
export function simulation<T>(advance: () => T, critical: () => boolean): T {
	depth++;
	try {
		return advance();
	} finally {
		depth--;
		if (!depth && (Date.now() - lastFlush >= interval || Date.now() < lastFlush || critical())) void flushSaves();
	}
}

export function saveStorage<T>(): PersistStorage<T> {
	const json = createJSONStorage<T>(() => AsyncStorage)!;
	return {
		getItem: key => afterRecovery(() => json.getItem(key)),
		setItem: (key, value) => enqueue(key, () => JSON.stringify(value)),
		removeItem: async key => {
			await flushSaves();
			await AsyncStorage.removeItem(key);
		},
	};
}

type Snapshot = StorageValue<ProductivityStoreState> & { revision?: string; savedAt?: number };
type Clock = Omit<ProductivityStoreState['pomodoro'], 'focusHistory' | 'earthHistory' | 'priorFocus'>;
type Checkpoint = { revision: string; savedAt: number; timer: Clock };
let restoredAt: number | undefined;

export function takeTimerSavedAt() {
	const time = restoredAt;
	restoredAt = undefined;
	return time;
}

// The original key stays a complete, backwards-readable fallback. Bind the
// small live overlay to its exact base so a stale timer cannot replay a reward.
export function productivityStorage(): PersistStorage<ProductivityStoreState> {
	const json = createJSONStorage<ProductivityStoreState>(() => AsyncStorage)!;
	let base: ProductivityStoreState | undefined;
	let revision = '';
	let baseGeneration = generation;
	function restore(snapshot: Snapshot | null, raw: string | null) {
		base = undefined;
		restoredAt = snapshot?.savedAt;
		if (!snapshot?.revision || !raw) return snapshot;
		let clock: Checkpoint;
		try { clock = JSON.parse(raw); } catch { return snapshot; }
		if (clock?.revision !== snapshot.revision || !Number.isFinite(clock.savedAt) ||
			!Number.isFinite(clock.timer?.elapsedSeconds) || !Number.isFinite(clock.timer?.secondsRemaining) ||
			typeof clock.timer?.isPaused !== 'boolean' ||
			!['idle', 'countdown-active', 'countdown-break', 'count-up', 'crimson-heart'].includes(clock.timer.status)) return snapshot;
		const { focusHistory, earthHistory, priorFocus } = snapshot.state.pomodoro;
		restoredAt = clock.savedAt;
		snapshot.state.pomodoro = { ...clock.timer, focusHistory, earthHistory, priorFocus };
		return snapshot;
	}
	return {
		getItem: key => afterRecovery(() => {
			const snapshot = json.getItem(key);
			const raw = AsyncStorage.getItem(TIMER_KEY);
			if (snapshot instanceof Promise || raw instanceof Promise)
				return Promise.all([snapshot, raw]).then(([saved, timer]) => restore(saved, timer));
			return restore(snapshot, raw);
		}),
		setItem(key, value) {
			const state = value.state;
			const { focusHistory, earthHistory, priorFocus, ...timer } = state.pomodoro;
			const savedAt = Date.now();
			if (!base || baseGeneration !== generation || base.goals !== state.goals || base.surveys !== state.surveys ||
				base.surveyPreferences !== state.surveyPreferences || base.pomodoro.focusHistory !== focusHistory ||
				base.pomodoro.earthHistory !== earthHistory || base.pomodoro.priorFocus !== priorFocus) {
				base = state;
				baseGeneration = generation;
				revision = savedAt + '-' + Math.random().toString(36).slice(2);
				const snapshot = { ...value, revision, savedAt };
				enqueue(key, () => JSON.stringify(snapshot));
			}
			const checkpoint: Checkpoint = { revision, savedAt, timer };
			enqueue(TIMER_KEY, () => JSON.stringify(checkpoint));
		},
		async removeItem(key) {
			await flushSaves();
			base = undefined;
			await AsyncStorage.multiRemove([key, TIMER_KEY]);
		},
	};
}
