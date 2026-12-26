import type { GoalStoreState } from '@/store/store-productivity/createGoalSlice';
import type { PomodoroStoreState } from '@/store/store-productivity/createPomodoroSlice';
import type { FocusRecord } from '@/store/store-productivity/focus-history';
import type { Goal } from '@/types/goals.types';

export const chapters = [
	'At low tide you find a bronze bell half buried in the sand. Three claw marks cross its rim.',
	'You hang the bell in the old tower. Before you can ring it, something stirs beneath the bay.',
	'At the first chime, a dragon rises from the water. The little ones follow its wake all the way home.',
];

export const expeditionId = (goal: Goal) => goal.type === 'habit' ? goal.seriesId ?? goal.id : goal.id;

export function journey(goals: GoalStoreState, timer: Pick<PomodoroStoreState, 'expedition' | 'focusHistory'>) {
	const { expedition, focusHistory } = timer;
	if (!expedition) return;
	const matches = (goal: Goal) => expeditionId(goal) === expedition.goalId;
	const active = goals.incompleteTasks.find(matches) ?? goals.incompleteHabits.find(matches);
	const scheduled = goals.scheduledHabits.find(matches);
	const past = [...goals.archived, ...goals.completed].filter(matches);
	const goal = active ?? scheduled ?? past.at(-1);
	// A new habit occurrence has its own focus ID. Keep the link even after harvest.
	const ids = new Set([expedition.goalId]);
	for (const item of [...past, active, scheduled]) {
		if (!item) continue;
		ids.add(item.id);
		if (item.type === 'habit' && item.previousId) ids.add(item.previousId);
	}

	// History is newest first. Keep the original chapters when more sessions arrive.
	const sessions: FocusRecord[] = [];
	for (let i = focusHistory.length - 1; i >= 0 && sessions.length < chapters.length; i--) {
		const entry = focusHistory[i];
		if (entry.mode === 'break' || !(entry.seconds > 0) || !(Date.parse(entry.completedAt) > expedition.startedAt)) continue;
		if (entry.goalIds.some(id => ids.has(id)) && !sessions.some(saved => saved.id === entry.id)) sessions.push(entry);
	}
	return { active, scheduled, goal, sessions, complete: sessions.length === chapters.length };
}
