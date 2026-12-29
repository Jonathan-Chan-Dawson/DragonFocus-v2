import type { FocusRecord } from '@/store/store-productivity/focus-history';

export const districts = {
	personal: { name: 'Sun gardens', x: 28, y: 43 },
	scholar: { name: 'Star library', x: 57, y: 28 },
	athlete: { name: 'Summit trail', x: 40, y: 62 },
	entrepreneur: { name: 'Ember forge', x: 68, y: 49 },
	fellowship: { name: 'Lantern quay', x: 53, y: 73 },
} as const;
export type District = keyof typeof districts;
export const districtIds = Object.keys(districts) as District[];

export type Epoch = {
	seconds: number;
	sessions: number;
	byPillar: Record<District, number>;
};
export type EarthHistory = Epoch & { moments: (Epoch & { date: string; hours: number })[] };
const hours = [1, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

/** Record the world at the end of the session that crossed each threshold.
 * Store no task text. Snapshots survive eviction from the detailed session log.
 */
function append(history: EarthHistory, record: FocusRecord): EarthHistory {
	if (!(record.seconds > 0) || record.mode === 'break') return history;
	const byPillar = { ...history.byPillar };
	const links = record.pillars ?? [];
	for (const id of links) {
		if (id !== 'balanced' && Object.hasOwn(districts, id)) byPillar[id] += record.seconds / links.length;
	}
	const next = { byPillar, seconds: history.seconds + record.seconds, sessions: history.sessions + 1 };
	const crossed = hours.filter(hour => history.seconds < hour * 3600 && next.seconds >= hour * 3600);
	return { ...next, moments: crossed.length
		? [...history.moments, ...crossed.map(hour => ({ ...next, hours: hour, date: record.date }))]
		: history.moments };
}

// Older saves can reconstruct only recorded sessions. Never infer dates or districts from anonymous totals.
export function recordedHistory(newestFirst: FocusRecord[]): EarthHistory {
	return newestFirst.reduceRight<EarthHistory>(append, {
		seconds: 0, sessions: 0, moments: [],
		byPillar: { personal: 0, scholar: 0, athlete: 0, entrepreneur: 0, fellowship: 0 },
	});
}

export function advanceHistory(previous: EarthHistory | undefined, record: FocusRecord, recent: FocusRecord[]) {
	return append(previous ?? recordedHistory(recent), record);
}

export function districtLevel(seconds: number) {
	if (seconds <= 0) return 0;
	return 1 + [15, 60, 300, 1500, 6000, 30000].filter(minutes => seconds >= minutes * 60).length;
}
