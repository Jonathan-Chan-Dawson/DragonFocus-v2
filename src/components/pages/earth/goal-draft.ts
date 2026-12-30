import { WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import type { GoalInput, HabitGoal, SubGoal, Weekday } from '@/types/goals.types';

// A single selected weekday stays anchored even after a late check-in.
// The separate weekly and biweekly presets count from the actual completion.
export function repeatForDays(days: Weekday[]): HabitGoal['repeat'] {
	if (WEEKDAYS.every(day => days.includes(day))) return 'daily';
	if (days.length === 5 && WEEKDAYS.slice(0, 5).every(day => days.includes(day))) return 'weekdays';
	return 'custom';
}

export function quickGoal(title: string, daysOfWeek?: Weekday[]): GoalInput | undefined {
	if (!title.trim() || daysOfWeek?.length === 0) return;
	const base = { title: title.trim(), archetype: 'personal', category: 'custom' } as const;
	return daysOfWeek ? { ...base, type: 'habit', repeat: repeatForDays(daysOfWeek), daysOfWeek }
		: { ...base, type: 'task' };
}

export function checklistStep(title: string, index: number): SubGoal {
	return { id: `step-${Date.now()}-${index}`, title: title.trim() };
}
