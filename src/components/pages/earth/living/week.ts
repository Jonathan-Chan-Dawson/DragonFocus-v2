import { localDay, type FocusRecord } from '@/store/store-productivity/focus-history';
import type { Goal } from '@/types/goals.types';

export function focusTime(seconds: number) {
	const minutes = Math.floor(seconds / 60);
	if (!minutes) return seconds ? Math.max(1, Math.floor(seconds)) + ' sec' : '0 min';
	const hours = Math.floor(minutes / 60);
	return hours ? hours + 'h' + (minutes % 60 ? ' ' + minutes % 60 + 'm' : '') : minutes + ' min';
}

export function focusWeek(today: Date, weeksBack: number, records: FocusRecord[], goals: Goal[], prior?: { date: string; seconds: number }) {
	const days = Array.from({ length: 7 }, (_, index) => {
		const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index - 6 - 7 * weeksBack, 12);
		return { date, key: localDay(date), seconds: 0, priorSeconds: 0, sessions: [] as FocusRecord[], finished: [] as Goal[] };
	});
	const lookup = new Map(days.map(day => [day.key, day]));
	const earlier = prior && lookup.get(prior.date);
	if (earlier && prior) {
		earlier.priorSeconds = prior.seconds;
		earlier.seconds += prior.seconds;
	}
	for (const record of records) {
		const day = lookup.get(record.date);
		if (day) {
			day.seconds += record.seconds;
			day.sessions.push(record);
		}
	}
	for (const goal of goals) {
		if (goal.completedAt && goal.type !== 'special-habit') lookup.get(localDay(new Date(goal.completedAt)))?.finished.push(goal);
	}
	return days;
}

export function nextStep(goal: Goal) {
	const step = goal.subgoals.find(item => !item.completedAt);
	if (step) return 'Next · ' + step.title;
	return goal.subgoals.length ? 'All steps checked · Ready to finish' : undefined;
}

// Cosmetic only. Landmarks belong to the player across world resets.
export const lights = [
	{ at: 1, name: 'Observatory', x: 84, y: 39 },
	{ at: 2, name: 'Riverside', x: 72.7, y: 72.6 },
	{ at: 3, name: 'Bell tower', x: 18, y: 52 },
	{ at: 5, name: 'East terrace', x: 93.5, y: 61 },
	{ at: 8, name: 'Old town', x: 13.9, y: 57 },
	{ at: 12, name: 'Cliffside', x: 56.7, y: 87.3 },
	{ at: 18, name: 'The arcade', x: 73.6, y: 54 },
	{ at: 25, name: 'High spire', x: 88, y: 5.4 },
];
