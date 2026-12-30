import type { Goal, HabitGoal, Weekday } from '@/types/goals.types';

export const WEEKDAYS: readonly Weekday[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// Each series has one live occurrence. Completion moves it to the schedule,
// while the snapshots awaiting harvest or in the archive are only history.
export function activeHabitStreakTotal(goals: { incompleteHabits: HabitGoal[]; scheduledHabits: HabitGoal[] }) {
	const addActiveDays = (total: number, habit: HabitGoal) => habit.streakState === 'active' ? total + habit.streak : total;
	return goals.incompleteHabits.reduce(addActiveDays, 0) + goals.scheduledHabits.reduce(addActiveDays, 0);
}

// A new cycle may already have its own check-ins. Undo must never clone it.
export const canUndoCompletion = (goal: Goal, scheduled: HabitGoal[]) =>
	goal.status === 'completed' && !(goal.type === 'special-habit' && goal.completedInLockIn) &&
	(goal.type !== 'habit' || !goal.seriesId || scheduled.some(item => item.previousId === goal.id));

// Local calendar arithmetic keeps the same weekday and clock time across DST changes.
export function nextHabitDate(habit: Pick<HabitGoal, 'repeat' | 'daysOfWeek'>, from: Date, includeToday = false) {
	const next = new Date(from);
	next.setHours(0, 0, 0, 0);
	const interval = habit.repeat === 'weekly' ? 7 : habit.repeat === 'biweekly' ? 14 : 1;
	if (!includeToday) next.setDate(next.getDate() + interval);
	const days = habit.repeat === 'weekdays' ? WEEKDAYS.slice(0, 5) : habit.repeat === 'custom' ? habit.daysOfWeek : [];
	if (days.length) {
		for (let offset = 0; offset < 7 && !days.includes(WEEKDAYS[(next.getDay() + 6) % 7]); offset++) {
			next.setDate(next.getDate() + 1);
		}
	}
	return next;
}

export function scheduleHabit(habit: HabitGoal, date: Date): HabitGoal {
	const due = habit.dueAt && new Date(habit.dueAt);
	const deadline = new Date(date);
	if (due) deadline.setHours(due.getHours(), due.getMinutes(), due.getSeconds(), due.getMilliseconds());
	const end = new Date(date);
	end.setHours(23, 59, 59, 999);
	return {
		...habit,
		scheduledFor: date.toISOString(),
		streakDueAt: end.toISOString(),
		dueAt: due ? deadline.toISOString() : undefined,
	};
}

export function nextOccurrence(completed: HabitGoal, id: string, now: Date): HabitGoal {
	return scheduleHabit({
		...completed, id, seriesId: completed.seriesId ?? completed.id, previousId: completed.id,
		status: 'incomplete', completedAt: undefined, completedInLockIn: undefined, streakBeforeCompletion: undefined,
		rewardBlocked: false, challenge: 'none', challengeFailed: false,
		subgoals: completed.subgoals.map(item => ({ ...item, completedAt: undefined })),
	}, nextHabitDate(completed, now));
}
