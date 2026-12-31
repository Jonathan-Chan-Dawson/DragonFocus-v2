import { isHardMode } from '@/data/calculations/formula-resources';
import { collectRewards } from '@/features/goals/collect-rewards';
import { createTask } from '@/features/goals/create-task';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SurveyPreferencesStoreState, SurveyQuestionId } from '@/store/store-productivity/createSurveyPreferencesSlice';
import type { SurveyKind, SurveyRewardSummary } from '@/store/store-productivity/createSurveySlice';
import { canUndoCompletion } from '@/store/store-productivity/habit-schedule';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import type { GoalArchetype } from '@/types/goals.types';
import { decimal } from '@/utils/decimal';

const rewardTotal = (rewards: SurveyRewardSummary[]): SurveyRewardSummary => ({
	xp: rewards.reduce((total, reward) => total.plus(reward.xp), decimal(0)).toString(),
	darkEnergy: rewards.reduce((total, reward) => total.plus(reward.darkEnergy), decimal(0)).toString(),
	shards: rewards.reduce((total, reward) => total.plus(reward.shards), decimal(0)).toString(),
	quarks: rewards.reduce((total, reward) => total.plus(reward.quarks), decimal(0)).toString(),
	furyReduction: rewards.reduce((total, reward) => total.plus(reward.furyReduction), decimal(0)).toString(),
});

export function surveyQuestions(kind: SurveyKind, preferences: SurveyPreferencesStoreState, expanded: boolean) {
	return preferences.questionOrder.filter(question => {
		if (!preferences.enabledQuestions[question]) return false;
		if (kind === 'check-out' && (question === 'create-habit' || question === 'create-task')) return false;
		return expanded || (question !== 'advice' && question !== 'create-habit');
	});
}

/** Keep adjacent goal prompts together and never require a separate tap for advice. */
export function surveySteps(kind: SurveyKind, preferences: SurveyPreferencesStoreState, expanded: boolean, hasGoals: boolean) {
	const questions = surveyQuestions(kind, preferences, expanded).filter(question =>
		(question !== 'mood' || preferences.emotions.length > 0) && (question !== 'review-goals' || hasGoals));
	if (preferences.layout === 'scroll') return [questions];

	const steps: SurveyQuestionId[][] = [[]];
	let previous: SurveyQuestionId | undefined;
	for (const question of questions) {
		if (question !== 'advice') {
			if (previous && (question === 'mood' || question === 'journal' || previous === 'mood' || previous === 'journal')) {
				steps.push([]);
			}
			previous = question;
		}
		steps[steps.length - 1].push(question);
	}
	return steps;
}

// A blank prompt can always be passed. Only the final button submits the day.
export function surveyStepAction(questions: SurveyQuestionId[], answers: {
	mood: string; reflection: string; newTask: string; priority?: string; goalsAdded: number;
	completed: string[]; undoIds: string[]; carry?: string;
}) {
	const answered = questions.some(question => {
		switch (question) {
			case 'mood': return answers.mood;
			case 'journal': return answers.reflection.trim();
			case 'create-task': return answers.newTask.trim() || answers.goalsAdded;
			case 'create-habit': return answers.goalsAdded;
			case 'review-goals': return answers.priority || answers.completed.length || answers.undoIds.length || answers.carry;
			default: return false;
		}
	});
	return answered ? 'Next' : 'Skip';
}

interface SurveyDraft {
	kind: SurveyKind;
	sessionId: string;
	mood?: string;
	reflection?: string;
	priorityGoalId?: string;
	newTask?: string;
	prioritizeNewTask?: boolean;
	pillar?: GoalArchetype;
	goalsAdded?: number;
	completedIds?: string[];
	undoIds?: string[];
	carry?: string;
}

// Check the entire draft before committing the priority, completions or undos.
export function submitSurvey(draft: SurveyDraft): string | undefined {
	const now = new Date();
	useProductivityStore.getState().surveys.resetDaily(now);
	const { goals, surveys } = useProductivityStore.getState();
	if (surveys.activeSession.id !== draft.sessionId) return 'Your day has changed. Please reopen the survey.';
	const mode = useWorldStore.getState().optionsStore.gameMode;
	const answers = { mood: draft.mood || undefined, reflection: draft.reflection?.trim() };
	const active = [...goals.incompleteHabits, ...goals.incompleteTasks];
	if (draft.kind === 'check-in') {
		const title = draft.newTask?.trim();
		const added = title ? createTask({ title, archetype: draft.pillar }) : undefined;
		if (title && !added) return useProductivityStore.getState().goals.lastWarning || 'Could not add this task.';
		const existing = surveys.checkOutCompleted ? 0 : surveys.activeSession.checkIn?.goalsAdded ?? 0;
		surveys.completeCheckIn({
			...answers, goalsAdded: existing + (draft.goalsAdded ?? 0) + (added ? 1 : 0),
			priorityGoalId: added && draft.prioritizeNewTask !== false ? added.id : active.find(goal => goal.id === draft.priorityGoalId)?.id,
		});
		return;
	}

	const required = isHardMode(mode) || useAppStore.getState().requireDailyCheckIn;
	if (surveys.checkOutCompleted) return 'You’ve already checked out.';
	if (required && (!surveys.checkInCompleted || !surveys.checkOutAvailable)) return 'Please check in first.';
	const undos = [...new Set(draft.undoIds)];
	for (const id of undos) {
		const goal = goals.completed.find(item => item.id === id);
		if (!goal || !canUndoCompletion(goal, goals.scheduledHabits)) return 'A completion has changed. Please review your goals.';
	}
	const ids = [...new Set(draft.completedIds)];
	const carry = draft.carry && !ids.includes(draft.carry)
		? goals.incompleteTasks.find(task => task.id === draft.carry)?.id : undefined;
	if (draft.carry && !carry) return 'That task changed. Choose another task for tomorrow.';
	for (const id of ids) {
		const goal = active.find(item => item.id === id);
		if (!goal) return 'Your goals changed. Please review your selection.';
		if (goal.subgoals.some(item => !item.completedAt)) return 'Finish the checklist for “' + goal.title + '” first.';
	}
	if (!goals.canCompleteBatch(ids.length, now)) return 'Give it a moment before completing more goals.';
	for (const id of undos) {
		if (!goals.restoreGoal(id)) return 'Unable to undo completion. Please review your goals.';
	}
	for (const id of ids) {
		if (!goals.completeGoal(id, now)) return useProductivityStore.getState().goals.lastWarning || 'Review your goals and try again.';
	}
	const rewards = collectRewards();
	if (!surveys.completeCheckOut({ ...answers, priorityGoalId: carry, goalsHarvested: rewards.length, rewards: rewardTotal(rewards) }, !required)) {
		return 'Please reopen check-out.';
	}
}
