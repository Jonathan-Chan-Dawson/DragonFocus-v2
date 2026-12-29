import type { GoalStoreState } from '@/store/store-productivity/createGoalSlice';
import type { FocusRecord } from '@/store/store-productivity/focus-history';
import type { TaskGoal } from '@/types/goals.types';

export const NOTE_LIMIT = 140;

// Use the saved session's links, even when pins or today's priority have changed.
export function noteTargets(record: FocusRecord | undefined, tasks: TaskGoal[]) {
	return (record?.goalIds ?? []).flatMap(id => tasks.find(task => task.id === id) ?? []);
}

export function saveNextNote(goals: GoalStoreState, id: string, value: string) {
	const task = goals.incompleteTasks.find(item => item.id === id);
	const nextFocusNote = value.trim().slice(0, NOTE_LIMIT).trimEnd() || undefined;
	if (task && task.nextFocusNote !== nextFocusNote) goals.updateGoal(id, { nextFocusNote });
}
