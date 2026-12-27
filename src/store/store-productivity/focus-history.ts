import type { GoalArchetype } from '@/types/goals.types';
import type { GoalStoreState } from './createGoalSlice';
import type { FocusSessionMode } from './createPomodoroSlice';

// The productivity store is serialized on every tick. Lifetime totals live in useStatsStore.
export const FOCUS_HISTORY_LIMIT = 1024;

export interface FocusRecord {
	id: string;
	date: string;
	completedAt: string;
	seconds: number;
	mode: FocusSessionMode;
	goalIds: string[];
	/** Snapshot at start so later edits and deletions never rewrite time spent. */
	pillars?: GoalArchetype[];
	completedSteps?: number;
}

export interface ActiveFocus {
	id: string;
	goalIds: string[];
	/** Snapshot at start so later edits and deletions never rewrite time spent. */
	pillars?: GoalArchetype[];
	checkedAtStart: Record<string, string[]>;
	deadlineMs?: number;
}

// Persist the calendar key separately so travelling cannot move a previous session.
export const localDay = (date: Date) =>
	[date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

const checkedSteps = (getGoal: GoalStoreState['getGoal'], id: string) =>
	getGoal(id)?.subgoals.filter(step => step.completedAt).map(step => step.id) ?? [];

export function startFocus(ids: string[], goals: GoalStoreState, seconds?: number, pillar?: GoalArchetype): ActiveFocus {
	const active = new Set([...goals.incompleteHabits, ...goals.incompleteTasks].map(goal => goal.id));
	const goalIds = [...new Set(ids)].filter(id => active.has(id));
	const now = Date.now();
	return {
		id: `focus-${now}-${Math.random().toString(36).slice(2, 10)}`,
		goalIds,
		pillars: !goalIds.length && pillar && pillar !== 'balanced' ? [pillar] : goalIds.flatMap(id => goals.getGoal(id)?.archetype ?? []),
		checkedAtStart: Object.fromEntries(goalIds.map(id => [id, checkedSteps(goals.getGoal, id)])),
		deadlineMs: seconds === undefined ? undefined : now + seconds * 1000,
	};
}

export function finishFocus(active: ActiveFocus, getGoal: GoalStoreState['getGoal'], seconds: number, mode: FocusSessionMode, completedAt: Date): FocusRecord {
	const completedSteps = active.goalIds.reduce((count, id) => {
		const before = active.checkedAtStart[id];
		return count + checkedSteps(getGoal, id).filter(step => !before.includes(step)).length;
	}, 0);
	return {
		id: active.id,
		date: localDay(completedAt),
		completedAt: completedAt.toISOString(),
		seconds,
		mode,
		goalIds: active.goalIds,
		pillars: active.pillars,
		completedSteps,
	};
}
