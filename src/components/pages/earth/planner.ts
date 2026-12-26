import { localDay } from '@/store/store-productivity/focus-history';
import { nextHabitDate } from '@/store/store-productivity/habit-schedule';
import type { Goal, HabitGoal, TaskGoal } from '@/types/goals.types';

const twoDigits = (n: number) => String(n).padStart(2, '0');
export const localDate = localDay;
const localTime = (date: Date) => `${localDate(date)} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
const endOfDay = (date: Date) => date.getHours() === 23 && date.getMinutes() === 59 && date.getSeconds() === 59;
export const deadlineInput = (date: Date) => endOfDay(date) ? localDate(date) : localTime(date);

export function parseDeadline(input: string) {
	const match = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(input);
	if (!match) return;
	const [, year, month, date, hour = '23', minute = '59'] = match;
	const value = new Date(+year, +month - 1, +date, +hour, +minute, match[4] ? 0 : 59, match[4] ? 0 : 999);
	if (localTime(value) === `${year}-${month}-${date} ${hour}:${minute}`) return value.toISOString();
}

export function shiftDate(now: Date, offset: number) {
	const date = new Date(now);
	date.setDate(date.getDate() + offset);
	return date;
}

export const dateOptions = [
	{ label: 'Today', offset: 0 }, { label: 'Tomorrow', offset: 1 }, { label: 'In a week', offset: 7 },
];

export function rescheduleTask(goal: TaskGoal, now: Date, offset: number): Partial<TaskGoal> {
	const day = localDate(shiftDate(now, offset));
	const due = goal.dueAt ? new Date(goal.dueAt) : undefined;
	if ((due && due <= now) || goal.challenge !== 'none' || goal.challengeFailed) {
		if (due && due > now && day > localDate(due)) return {};
		return { plannedFor: parseDeadline(day) };
	}
	const time = due ? deadlineInput(due).slice(10) : '';
	const moved = parseDeadline(day + time);
	return { dueAt: moved && Date.parse(moved) > now.getTime() ? moved : parseDeadline(day), plannedFor: undefined };
}

export function shortDate(value: string, now: Date) {
	const date = new Date(value);
	const day = localDate(date) === localDate(now) ? 'today'
		: localDate(date) === localDate(shiftDate(now, 1)) ? 'tomorrow'
		: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
	return day;
}

export function deadlineLabel(value: string, now: Date) {
	const date = new Date(value);
	const time = endOfDay(date) ? '' : ' · ' + date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
	return (date < now ? 'Overdue · ' : 'Due ') + shortDate(value, now) + time;
}

export const plannerSections = ['Overdue', 'Today', 'Upcoming', 'Anytime'] as const;
type Section = typeof plannerSections[number];
const importance = { 'important-plus': 0, important: 1, 'not-important': 2 };

function planDate(goal: Goal, now: Date) {
	if (goal.type === 'habit' && goal.scheduledFor) return goal.scheduledFor;
	if (goal.type === 'task' && goal.plannedFor) {
		// A plan for the day of a challenge must still respect its exact cutoff.
		if (goal.dueAt && Date.parse(goal.dueAt) > now.getTime() && Date.parse(goal.dueAt) < Date.parse(goal.plannedFor)) return goal.dueAt;
		return goal.plannedFor;
	}
	return goal.dueAt;
}

export function plannerSection(goal: Goal, now: Date): Section {
	const value = planDate(goal, now);
	if (goal.type === 'habit' && !goal.scheduledFor && nextHabitDate(goal, now, true) > now) return 'Upcoming';
	if (value && Date.parse(value) < now.getTime()) return 'Overdue';
	if (goal.type === 'habit' && !goal.scheduledFor) return 'Today';
	if (!value) return 'Anytime';
	return localDate(new Date(value)) === localDate(now) ? 'Today' : 'Upcoming';
}

export function rankGoals(goals: Goal[], pinnedIds: string[], now: Date): Goal[] {
	const pins = new Set(pinnedIds);
	return goals.map(goal => ({
		goal, pinned: Number(pins.has(goal.id)), section: plannerSections.indexOf(plannerSection(goal, now)),
		time: Date.parse(planDate(goal, now) ?? '') || Infinity,
	})).sort((a, b) => b.pinned - a.pinned || a.section - b.section || a.time - b.time ||
		importance[a.goal.importance] - importance[b.goal.importance]).map(item => item.goal);
}

type DayStatus = 'completed' | 'rest' | 'missed' | 'due' | 'before start';

// Interval habits restart from the actual check-in. A missed weekly occurrence stays
// open until completed, so the following days aren't additional missed check-ins.
export function habitWeek(habit: HabitGoal, history: Goal[], now: Date) {
	const series = habit.seriesId ?? habit.id;
	const checks = history.filter((item): item is HabitGoal =>
		item.type === 'habit' && (item.seriesId ?? item.id) === series && Boolean(item.completedAt))
		.sort((a, b) => Date.parse(a.completedAt!) - Date.parse(b.completedAt!));
	const first = localDate(new Date(habit.createdAt));
	let cursor = 0;
	return Array.from({ length: 7 }, (_, index) => {
		const date = shiftDate(now, index - 6);
		const key = localDate(date);
		while (cursor < checks.length && localDate(new Date(checks[cursor].completedAt!)) < key) cursor++;
		const current = checks[cursor] ?? habit;
		const previous = checks[cursor - 1];
		let status: DayStatus;
		if (current.completedAt && localDate(new Date(current.completedAt)) === key) status = 'completed';
		else if (key < first) status = 'before start';
		else {
			const interval = current.repeat === 'weekly' || current.repeat === 'biweekly';
			const next = interval
				? previous ? nextHabitDate(current, new Date(previous.completedAt!)) : new Date(current.createdAt)
				: nextHabitDate(current, date, true);
			const due = localDate(next) === key || (interval && index === 6 && next <= now);
			if (!due || (index === 6 && habit.scheduledFor)) status = 'rest';
			else status = index === 6 ? 'due' : 'missed';
		}
		return { date, status };
	});
}
