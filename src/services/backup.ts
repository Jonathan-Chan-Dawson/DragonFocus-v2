import { isProgressUpdateFrequency } from '@/constants/update-frequency.constants';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { previousSave, replaceSave, sections, type SaveRows } from '@/store/save-journal';
import { resumeSaving, stopForRestore } from '@/store/persistence';
import { settleProgress } from '@/store/progress-clock';

const { world, productivity, production, productionSpecial, offline, prestige, stats } = appStoreSlices;
const stores = { app: useAppStore, world, productivity, production, 'production-special': productionSpecial, offline, prestige, stats };
export const maxBytes = 12 * 1024 * 1024;
const format = 'dragon-focus/1';
const invalid = 'This backup is damaged or uses a different version.';
function check(ok: unknown): asserts ok {
	if (!ok) throw Error(invalid);
}

// A portable save is one synchronous snapshot. Never include entitlements,
// account details, developer switches or a live timer overlay.
export function snapshot(): SaveRows {
	settleProgress();
	if (productivity.getState().pomodoro.status !== 'idle') throw Error('Finish your session or break first.');
	const rows = {} as SaveRows;
	for (const id of sections) {
		const store = stores[id];
		const { partialize, version } = store.persist.getOptions();
		const state = partialize ? partialize(store.getState() as never) : store.getState();
		rows[id] = JSON.stringify({ state, version: version ?? 0 });
	}
	return rows;
}

// Accidental file damage only. A backup is private, editable local data.
function fingerprint(text: string) {
	let n = 2166136261;
	for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
	return (n >>> 0).toString(16);
}

export function encodeBackup(rows = snapshot(), stamp = new Date().toISOString()) {
	const body = JSON.stringify({ format, stamp, rows });
	return JSON.stringify({ body, checksum: fingerprint(body) });
}

function validateShape(value: unknown, template: unknown, depth = 0) {
	check(depth < 60);
	if (template && typeof template === 'object' && 'mantissa' in template && 'exponent' in template) {
		check(typeof value === 'string' && /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(value));
		return;
	}
	if (typeof template === 'function') check(false);
	if (!value || typeof value !== 'object') {
		check(typeof value !== 'number' || Number.isFinite(value));
		if (template !== undefined && template !== null) check(typeof value === typeof template && value !== null);
		return;
	}
	check(template == null || typeof template === 'object');
	if (template != null) check(Array.isArray(template) === Array.isArray(value));
	for (const [key, child] of Object.entries(value)) {
		check(!['constructor', 'prototype', '__proto__'].includes(key));
		const expected = template && Object.hasOwn(template, key) ? (template as Record<string, unknown>)[key] : undefined;
		validateShape(child, expected, depth + 1);
	}
}

function inspect(rows: SaveRows, stamp: string) {
	check(typeof stamp === 'string' && Number.isFinite(Date.parse(stamp)));
	check(Object.keys(rows).length === sections.length);
	for (const id of sections) {
		const store = stores[id];
		const { merge, version } = store.persist.getOptions();
		const entry = JSON.parse(rows[id]);
		check(entry.version === (version ?? 0) && entry.state && typeof entry.state === 'object');
		const initial = store.getInitialState();
		validateShape(entry.state, initial);
		merge?.(entry.state, initial as never);
	}
	const app = JSON.parse(rows.app).state;
	const game = JSON.parse(rows.world).state;
	const work = JSON.parse(rows.productivity).state;
	check(app.version === 5 && app.hasEntered === true && isProgressUpdateFrequency(app.progressUpdateFrequencyHz));
	check(game.optionsStore && game.dragonStore && Array.isArray(game.claimedMilestones));
	const energy = game.resourceStore.totalAllTime.energy;
	check(typeof energy === 'string' && /^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(energy));
	check(work.pomodoro.status === 'idle' && Array.isArray(work.pomodoro.focusHistory));
	check(work.surveys && work.surveyPreferences && Array.isArray(work.goals.incompleteTasks) && Array.isArray(work.goals.incompleteHabits));
	return { stamp, rows, energy: energy as string, sessions: Number(work.pomodoro.completedSessionCount ?? 0) };
}

export function readBackup(text: string) {
	try {
		check(text.length <= maxBytes);
		const { body, checksum } = JSON.parse(text);
		check(typeof body === 'string' && checksum === fingerprint(body));
		const data = JSON.parse(body);
		check(data.format === format);
		return inspect(data.rows, data.stamp);
	} catch { throw Error(invalid); }
}

export async function undoPreview() {
	const old = await previousSave();
	return old && inspect(old.rows, old.stamp);
}

export async function restoreBackup(review: ReturnType<typeof readBackup>) {
	const options = world.getState().optionsStore;
	if (options.gameMode === 'lock-in' || options.gameMode === 'hard-plus' || options.gameModeTimerNuclear)
		throw Error('Leave your commitment before restoring.');
	const current = snapshot();
	const rows = { ...review.rows };
	const away = JSON.parse(rows.offline);
	delete away.state.lastBackgroundAt;
	rows.offline = JSON.stringify(away);
	// Keep this device's mute preference even when transferring a save.
	const app = JSON.parse(rows.app);
	app.state.audioMuted = useAppStore.getState().audioMuted;
	rows.app = JSON.stringify(app);
	await stopForRestore();
	try {
		await replaceSave(current, rows);
	} catch {
		resumeSaving();
		throw Error('Restore failed. Check free space and restart Dragon Focus.');
	}
}
