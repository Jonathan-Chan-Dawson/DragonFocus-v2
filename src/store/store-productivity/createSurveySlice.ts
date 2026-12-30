import { FUN_FACTS } from '@/data/productivity-data/funFact';
import { isFuryPaused, isHardMode } from '@/data/calculations/formula-resources';
import { GOAL_SUGGESTIONS, type GoalSuggestion } from '@/data/productivity-data/goalSuggestion';
import { QUOTES } from '@/data/productivity-data/quotes';
import type { GoalArchetype, GoalType } from '@/types/goals.types';
import { useProductionStore } from '../store-production/_useProductionStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import { useStatsStore } from '../useStatsStore';
import { scopeNestedSlice } from '../nested-slice';
import type { ProductivitySlice } from './_useProductivityStore';
import { localDay } from './focus-history';

export type SurveyKind = 'check-in' | 'check-out';
type QuoteTopic = 'focus' | 'habits' | 'growth' | 'rest';
type Suggestion = GoalSuggestion;

const moodFuryReduction = (mood: string) => {
	const high = new Set(['excited', 'surprised', 'shocked', 'enraged', 'disgusted']);
	const medium = new Set(['fulfilled', 'calm', 'content', 'uneasy', 'confused', 'anxious']);
	return high.has(mood) ? 5 : medium.has(mood) ? 3 : 1;
};

const select = <T>(items: readonly T[], count = 1) => [...items].sort(() => Math.random() - 0.5).slice(0, Math.max(1, count));
const surveyAdvice = ['Name the next action before making the plan.', 'Choose a task small enough to start now.'];

export interface SurveyResponse {
	mood?: string;
	moodFuryApplied?: number;
	priorityGoalId?: string;
	goalsAdded: number;
	goalsHarvested: number;
	reflection?: string;
	rewards?: SurveyRewardSummary;
	completedAt: string;
}

export interface SurveyRewardSummary {
	xp: string;
	darkEnergy: string;
	shards: string;
	quarks: string;
	furyReduction: string;
}

/** Unsaved responses are separate from Journal entries and expire at local midnight. */
export interface RitualDraft {
	mood: string;
	reflection: string;
	priority?: string;
	newTask: string;
	prioritizeNewTask: boolean;
	pillar?: GoalArchetype;
	completed: string[];
	undoIds: string[];
	goalsAdded: number;
	carry?: string;
}

export interface SurveySession {
	suggestedGoalId?: string;
	id: string;
	date: string;
	dateBasis?: 'local';
	checkIn?: SurveyResponse;
	checkOut?: SurveyResponse;
}

export interface SurveyStoreState {
	drafts: Partial<Record<SurveyKind, RitualDraft>>;
	saveDraft: (sessionId: string, kind: SurveyKind, draft?: RitualDraft) => void;
	checkInCompleted: boolean;
	checkOutCompleted: boolean;
	checkOutAvailable: boolean;
	checkInStreak: number;
	checkOutStreak: number;
	activeSession: SurveySession;
	archived: SurveySession[];
	completeCheckIn: (response?: Partial<SurveyResponse>) => void;
	completeCheckOut: (response?: Partial<SurveyResponse>, allowWithoutCheckIn?: boolean) => boolean;
	resetDaily: (now?: Date) => void;
	getSuggestions: (type: GoalType, count?: number) => Suggestion[];
	getAdvice: (count?: number) => string[];
	getQuote: (topic?: QuoteTopic, count?: number) => (typeof QUOTES)[number][];
	getFunFact: (count?: number) => string[];
	setGoalsAdded: (count: number) => void;
	setGoalsHarvested: (count: number) => void;
	reset: () => void;
}

const newSession = (date: string): SurveySession => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, date, dateBasis: 'local' });

// Older saves used the UTC day. Keep new date keys stable when travelling.
const sessionDay = (session: SurveySession) => {
	const completedAt = session.checkOut?.completedAt ?? session.checkIn?.completedAt;
	return session.dateBasis || !completedAt ? session.date : localDay(new Date(completedAt));
};

// Starting another cycle clears checkOutCompleted but keeps the finished cycle.
const checkedOutOn = (state: SurveyStoreState, date: string) => {
	const latest = state.archived[0];
	return state.checkOutCompleted || (latest?.checkOut && sessionDay(latest) === date);
};

const initialState = (date = localDay(new Date()), suggestedGoalId?: string) => ({
	drafts: {},
	checkInCompleted: false,
	checkOutCompleted: false,
	checkOutAvailable: false,
	checkInStreak: 0,
	checkOutStreak: 0,
	activeSession: { ...newSession(date), suggestedGoalId },
	archived: [] as SurveySession[],
});

export const createSurveySlice: ProductivitySlice<'surveys'> = (set, get) => {
	const { setSlice, getSlice, getRoot } = scopeNestedSlice<import('./_useProductivityStore').ProductivityStoreState, 'surveys', SurveyStoreState>('surveys', set, get);

	return {
		surveys: {
			...initialState(),
			saveDraft: (sessionId, kind, draft) => {
				const state = getSlice();
				if (state.activeSession.id !== sessionId || state.checkOutCompleted || (!draft && !state.drafts[kind])) return;
				setSlice({ drafts: { ...state.drafts, [kind]: draft } });
			},
			completeCheckIn: response => {
				const now = new Date();
				getSlice().resetDaily(now);
				const current = getSlice();
				const startsNewCycle = current.checkOutCompleted;
				const previousCheckIn = startsNewCycle ? undefined : current.activeSession.checkIn;
				const completedAt = now.toISOString();
				const mood = response?.mood;
				const world = useWorldStore.getState();
				const paused = isFuryPaused(world.optionsStore.gameMode);
				const previousReduction = previousCheckIn?.mood ? previousCheckIn.moodFuryApplied ?? moodFuryReduction(previousCheckIn.mood) : 0;
				const reduction = paused ? previousReduction : mood ? moodFuryReduction(mood) : 0;
				if (!paused) world.resourceStore.addResource('fury', previousReduction - reduction);
				if (!current.checkInCompleted || startsNewCycle) {
					useProductionStore.getState().updateUnlockState({ checkInCompleted: true });
					useStatsStore.getState().recordSurvey('check-in');
				}
				const checkIn: SurveyResponse = {
					mood,
					moodFuryApplied: reduction,
					priorityGoalId: response && 'priorityGoalId' in response ? response.priorityGoalId : previousCheckIn?.priorityGoalId,
					goalsAdded: response?.goalsAdded ?? previousCheckIn?.goalsAdded ?? 0,
					goalsHarvested: 0,
					reflection: response?.reflection,
					completedAt,
				};
				setSlice(state => ({
					drafts: { ...state.drafts, 'check-in': undefined },
					checkInCompleted: true,
					checkOutCompleted: false,
					checkOutAvailable: true,
					checkInStreak: state.checkInCompleted ? state.checkInStreak : state.checkInStreak + 1,
					activeSession: { ...(startsNewCycle ? newSession(state.activeSession.date) : state.activeSession), checkIn },
				}));
				getRoot().goals.completeSpecialHabit('survey-check-in', now);
			},
			completeCheckOut: (response, allowWithoutCheckIn = false) => {
				const now = new Date();
				getSlice().resetDaily(now);
				const world = useWorldStore.getState();
				if (isHardMode(world.optionsStore.gameMode) && !getSlice().checkInCompleted) return false;
				if ((!getSlice().checkOutAvailable && !allowWithoutCheckIn) || getSlice().checkOutCompleted) return false;
				const completedAt = now.toISOString();
				const mood = response?.mood;
				if (mood && !isFuryPaused(world.optionsStore.gameMode)) world.resourceStore.addResource('fury', -moodFuryReduction(mood));
				useProductionStore.getState().updateUnlockState({ checkOutCompleted: true });
				useStatsStore.getState().recordSurvey('check-out');
				setSlice(state => {
					const completedSession: SurveySession = {
						...state.activeSession,
						checkOut: { mood, priorityGoalId: response?.priorityGoalId, goalsAdded: 0, goalsHarvested: response?.goalsHarvested ?? state.activeSession.checkOut?.goalsHarvested ?? 0, reflection: response?.reflection, rewards: response?.rewards, completedAt },
					};
					return {
						drafts: {},
						checkOutCompleted: true,
						checkOutAvailable: false,
						checkOutStreak: checkedOutOn(state, state.activeSession.date) ? state.checkOutStreak : state.checkOutStreak + 1,
						activeSession: completedSession,
						archived: [completedSession, ...state.archived],
					};
				});
				getRoot().goals.completeSpecialHabit('survey-check-out', now);
				return true;
			},
			resetDaily: (now = new Date()) => {
				const state = getSlice();
				const today = localDay(now);
				const date = sessionDay(state.activeSession);
				const session: SurveySession = state.activeSession.dateBasis ? state.activeSession : { ...state.activeSession, date, dateBasis: 'local' };
				if (date === today) {
					if (session !== state.activeSession) setSlice({ activeSession: session });
					return;
				}
				const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
				setSlice({
					...initialState(today, date === yesterday ? session.checkOut?.priorityGoalId : undefined),
					checkInStreak: date === yesterday && state.checkInCompleted ? state.checkInStreak : 0,
					checkOutStreak: date === yesterday && checkedOutOn(state, date) ? state.checkOutStreak : 0,
					archived: state.checkInCompleted && !state.checkOutCompleted ? [session, ...state.archived] : state.archived,
				});
			},
			getSuggestions: (type, count = 1) =>
				select(
					GOAL_SUGGESTIONS.filter(suggestion => suggestion.type === type),
					count,
				),
			getAdvice: (count = 1) => select(surveyAdvice, count),
			getQuote: (_topic, count = 1) => select(QUOTES, count),
			getFunFact: (count = 1) => select(FUN_FACTS, count),
			setGoalsAdded: count => setSlice(({ activeSession }) => ({
				activeSession: { ...activeSession, checkIn: { goalsHarvested: 0, completedAt: new Date().toISOString(), ...activeSession.checkIn, goalsAdded: Math.max(0, count) } },
			})),
			setGoalsHarvested: count => setSlice(({ activeSession }) => ({
				activeSession: { ...activeSession, checkOut: { goalsAdded: 0, completedAt: new Date().toISOString(), ...activeSession.checkOut, goalsHarvested: Math.max(0, count) } },
			})),
			reset: () => setSlice(initialState()),
		},
	};
};
