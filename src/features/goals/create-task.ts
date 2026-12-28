import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { GoalArchetype } from '@/types/goals.types';

export function createTask({ title, archetype, estimatedMinutes, pin }: {
	title: string; archetype?: GoalArchetype; estimatedMinutes?: number; pin?: boolean;
}) {
	const { goals, pomodoro } = useProductivityStore.getState();
	if (!title.trim()) return;
	const task = goals.addGoal({ title: title.trim(), type: 'task', archetype, estimatedMinutes });
	if (task && pin) pomodoro.pinGoal(task.id);
	return task;
}
