import AsyncStorage from '@react-native-async-storage/async-storage';

export const TIMER_KEY = 'dragonfocus:live-timer';
const marker = 'dragonfocus:restore-pending';
const undo = 'dragonfocus:undo';
export const sections = ['app', 'world', 'production', 'production-special', 'productivity', 'offline', 'prestige', 'stats'] as const;
export type Section = typeof sections[number];
export type SaveRows = Record<Section, string>;
const key = (section: Section) => 'dragonfocus:' + section;
const copy = (section: Section) => undo + ':' + section;
export const recoveryKeys = [marker, undo, ...sections.map(copy)];

async function writeAndCheck(rows: SaveRows, name: typeof key) {
	const entries = sections.map((s): [string, string] => [name(s), rows[s]]);
	await AsyncStorage.multiSet(entries);
	for (const [id, value] of entries) {
		if (await AsyncStorage.getItem(id) !== value) throw Error('Save verification failed.');
	}
}

export async function previousSave() {
	const stamp = await AsyncStorage.getItem(undo);
	if (!stamp) return;
	const rows = {} as SaveRows;
	for (const s of sections) {
		const value = await AsyncStorage.getItem(copy(s));
		if (!value) throw Error('Incomplete recovery copy.');
		rows[s] = value;
	}
	return { rows, stamp };
}

async function rollback() {
	const previous = await previousSave();
	if (!previous) throw Error('Missing recovery copy.');
	await writeAndCheck(previous.rows, key);
	await AsyncStorage.removeItem(TIMER_KEY);
	await AsyncStorage.removeItem(marker);
}

// Check once before *any* slice hydrates. A kill halfway through multiSet
// must not combine old progression with new goals on the next launch.
let boot: Promise<void> | undefined;
export function afterRecovery<T>(read: () => T): T | Promise<Awaited<T>> {
	if (!boot) {
		const pending = AsyncStorage.getItem(marker);
		if (!pending) return read();
		boot = Promise.resolve(pending).then(value => value ? rollback() : undefined)
			.catch(error => { boot = undefined; throw error; });
	}
	return boot.then(read) as Promise<Awaited<T>>;
}

export async function replaceSave(current: SaveRows, incoming: SaveRows) {
	await AsyncStorage.removeItem(undo);
	await writeAndCheck(current, copy);
	await AsyncStorage.setItem(undo, new Date().toISOString());
	await AsyncStorage.setItem(marker, '1');
	try {
		await writeAndCheck(incoming, key);
		await AsyncStorage.removeItem(TIMER_KEY);
		await AsyncStorage.removeItem(marker);
	} catch (error) {
		await rollback();
		throw error;
	}
}
