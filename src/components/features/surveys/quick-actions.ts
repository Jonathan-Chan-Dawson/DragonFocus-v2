import { isHardMode } from '@/data/calculations/formula-resources';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SurveyKind, SurveyRewardSummary } from '@/store/store-productivity/createSurveySlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import type { GoalArchetype } from '@/types/goals.types';
import { decimal } from '@/utils/decimal';

export const rewardTotal = (rewards: SurveyRewardSummary[]): SurveyRewardSummary => ({
	xp: rewards.reduce((total, reward) => total.plus(reward.xp), decimal(0)).toString(),
	darkEnergy: rewards.reduce((total, reward) => total.plus(reward.darkEnergy), decimal(0)).toString(),
	shards: rewards.reduce((total, reward) => total.plus(reward.shards), decimal(0)).toString(),
	quarks: rewards.reduce((total, reward) => total.plus(reward.quarks), decimal(0)).toString(),
	furyReduction: rewards.reduce((total, reward) => total.plus(reward.furyReduction), decimal(0)).toString(),
});

interface QuickResponse {
	kind: SurveyKind;
	sessionId: string;
	mood?: string;
	reflection?: string;
	priorityGoalId?: string;
	newTask?: string;
	pillar?: GoalArchetype;
	completedIds?: string[];
}

// Keep the form provisional until submit, including task creation and checkboxes.
export function submitQuickSurvey(draft: QuickResponse): string | undefined {
	const now = new Date();
	useProductivityStore.getState().surveys.resetDaily(now);
	const { goals, surveys } = useProductivityStore.getState();
	if (surveys.activeSession.id !== draft.sessionId) return 'Your day has changed. Please reopen the survey.';
	const mode = useWorldStore.getState().optionsStore.gameMode;
	const answers = { mood: draft.mood || undefined, reflection: draft.reflection?.trim() };
	const active = [...goals.incompleteHabits, ...goals.incompleteTasks];
	if (draft.kind === 'check-in') {
		const title = draft.newTask?.trim();
		const added = title ? goals.addGoal({ title, type: 'task', archetype: draft.pillar }) : undefined;
		if (title && !added) return useProductivityStore.getState().goals.lastWarning || 'Could not add this task.';
		const existing = surveys.checkOutCompleted ? 0 : surveys.activeSession.checkIn?.goalsAdded ?? 0;
		surveys.completeCheckIn({
			...answers, goalsAdded: existing + (added ? 1 : 0),
			priorityGoalId: added?.id ?? active.find(goal => goal.id === draft.priorityGoalId)?.id,
		});
		return;
	}

	const required = isHardMode(mode) || useAppStore.getState().requireDailyCheckIn;
	if (surveys.checkOutCompleted) return 'You’ve already checked out.';
	if (required && (!surveys.checkInCompleted || !surveys.checkOutAvailable)) return 'Please check in first.';
	const ids = [...new Set(draft.completedIds)];
	for (const id of ids) {
		const goal = active.find(item => item.id === id);
		if (!goal) return 'Your goals changed. Please review your selection.';
		if (goal.subgoals.some(item => !item.completedAt)) return 'Finish the checklist for “' + goal.title + '” first.';
	}
	if (!goals.canCompleteBatch(ids.length, now)) return 'Give it a moment before completing more goals.';
	for (const id of ids) {
		if (!goals.completeGoal(id, now)) return useProductivityStore.getState().goals.lastWarning || 'Review your goals and try again.';
	}
	const rewards = mode === 'lock-in' ? [] : goals.harvestAllPending(mode);
	if (!surveys.completeCheckOut({ ...answers, goalsHarvested: rewards.length, rewards: rewardTotal(rewards) }, !required)) {
		return 'Please reopen check-out.';
	}
}
