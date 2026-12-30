import { decimal } from '@/utils/decimal';
import { advanceHistory, type EarthHistory } from '@/features/earth/history';
import { POMODORO_BOOST_UPGRADES } from '@/data/production-data';
import { useProductionStore } from '../store-production/_useProductionStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import { useStatsStore } from '../useStatsStore';
import { scopeNestedSlice } from '../nested-slice';
import { settleProgress } from '../progress-clock';
import type { ProductivitySlice } from './_useProductivityStore';
import type { AppActivity } from '@/types/world.types';
import type { GoalArchetype } from '@/types/goals.types';
import { finishFocus, FOCUS_HISTORY_LIMIT, localDay, startFocus, type ActiveFocus, type FocusRecord } from './focus-history';

export type PomodoroStatus = 'idle' | 'countdown-active' | 'countdown-break' | 'count-up' | 'crimson-heart';
export type FocusSessionMode = 'pomodoro' | 'stopwatch' | 'timer' | 'wall' | 'break';

export interface SessionResourceGains {
	energy: string;
	darkEnergy: string;
	plasma: string;
	chaosEnergy: string;
	shards: string;
	population: string;
}

export interface CompletedPomodoroSession {
	breakTaken?: boolean;
	seconds: number;
	completed: boolean;
	mode: FocusSessionMode;
	gains: SessionResourceGains;
	bonusGoals: string[];
}

export interface PomodoroStoreState {
	status: PomodoroStatus;
	sessionMode: FocusSessionMode;
	isPaused: boolean;
	timerHidden: boolean;
	controlsHidden: boolean;
	secondsRemaining: number;
	elapsedSeconds: number;
	activeDurationSeconds: number;
	preferredMinutes: number;
	setPreferredMinutes: (minutes: number) => void;
	shortBreakSeconds: number;
	longBreakSeconds: number;
	pinnedGoalIds: string[];
	expedition?: { goalId: string; startedAt: number };
	setExpedition: (goalId?: string) => void;
	activeFocus?: ActiveFocus;
	focusHistory: FocusRecord[];
	earthHistory?: EarthHistory;
	priorFocus?: { date: string; seconds: number };
	activeBoostIds: string[];
	completedSessionCount: number;
	pomodoroHabitStreak: number;
	lastCompletedSessionSeconds: number;
	dailyFocusedSeconds: number;
	dailyFocusDate: string;
	sessionStartResources: SessionResourceGains;
	lastSessionReward?: CompletedPomodoroSession;
	startCountdown: (minutes: number, mode?: Extract<FocusSessionMode, 'pomodoro' | 'timer' | 'wall'>, goalIds?: string[], pillar?: GoalArchetype) => boolean;
	startCountUp: (mode?: Extract<FocusSessionMode, 'stopwatch' | 'wall'>, goalIds?: string[], pillar?: GoalArchetype) => boolean;
	pause: () => void;
	resume: () => void;
	tick: (seconds?: number) => CompletedPomodoroSession | undefined;
	endSession: (completed?: boolean) => CompletedPomodoroSession | undefined;
	startBreak: (kind: 'short' | 'long') => boolean;
	adjustTime: (seconds: number) => void;
	setBreakDurations: (shortMinutes: number, longMinutes: number) => boolean;
	pinGoal: (goalId: string) => void;
	unpinGoal: (goalId: string) => void;
	setActiveBoosts: (boostIds: string[]) => void;
	setTimerHidden: (hidden: boolean) => void;
	setControlsHidden: (hidden: boolean) => void;
	clearLastSessionReward: () => void;
	reset: () => void;
}

const emptyGains = (): SessionResourceGains => ({ energy: '0', darkEnergy: '0', plasma: '0', chaosEnergy: '0', shards: '0', population: '0' });

const resourceSnapshot = (): SessionResourceGains => {
	const resources = useWorldStore.getState().resourceStore.resources;
	return {
		energy: resources.energy.toString(),
		darkEnergy: resources.darkEnergy.toString(),
		plasma: resources.plasma.toString(),
		chaosEnergy: resources.chaosEnergy.toString(),
		shards: resources.shards.toString(),
		population: resources.population.toString(),
	};
};

const resourceGainsSince = (start: SessionResourceGains): SessionResourceGains => {
	const current = resourceSnapshot();
	return Object.fromEntries(Object.keys(current).map(key => [key, decimal(current[key as keyof SessionResourceGains]).minus(start[key as keyof SessionResourceGains]).max(0).toString()])) as unknown as SessionResourceGains;
};

const initialState = () => ({
	preferredMinutes: 25,
	status: 'idle' as PomodoroStatus,
	sessionMode: 'pomodoro' as FocusSessionMode,
	isPaused: false,
	timerHidden: false,
	controlsHidden: false,
	secondsRemaining: 0,
	elapsedSeconds: 0,
	activeDurationSeconds: 25 * 60,
	shortBreakSeconds: 5 * 60,
	longBreakSeconds: 15 * 60,
	pinnedGoalIds: [] as string[],
	expedition: undefined as PomodoroStoreState['expedition'],
	activeFocus: undefined as ActiveFocus | undefined,
	focusHistory: [] as FocusRecord[],
	earthHistory: undefined as EarthHistory | undefined,
	priorFocus: undefined as PomodoroStoreState['priorFocus'],
	activeBoostIds: [] as string[],
	completedSessionCount: 0,
	pomodoroHabitStreak: 0,
	lastCompletedSessionSeconds: 0,
	dailyFocusedSeconds: 0,
	dailyFocusDate: localDay(new Date()),
	sessionStartResources: emptyGains(),
	lastSessionReward: undefined as CompletedPomodoroSession | undefined,
});

const applySessionReward = (session: CompletedPomodoroSession) => {
	if (!session.completed || !session.seconds) return;
	useStatsStore.getState().recordPomodoro(session.seconds);
	useProductionStore.getState().updateUnlockState({ pomodoroMinutes: useProductionStore.getState().unlockState.pomodoroMinutes + session.seconds / 60 });
};

const selectableBoostIds = new Set(POMODORO_BOOST_UPGRADES.filter(boost => boost.id !== 'dual-boost' && boost.id !== 'trio-boost').map(boost => boost.id));

// Wall-clock deltas are integral milliseconds. Strip floating-point noise
// without truncating shorter intervals from a split world tick.
function cleanSeconds(value: number) {
	const rounded = Math.round(value * 1000) / 1000;
	return Math.abs(value - rounded) < 1e-9 ? rounded : value;
}

/** Resolves anti-cheat and focused-mode Heart behavior for the current interval. */
export const pomodoroActivity = (state: Pick<PomodoroStoreState, 'status' | 'sessionMode' | 'isPaused' | 'elapsedSeconds'>, fallback: AppActivity): AppActivity => {
	if (state.status === 'idle' || state.isPaused || state.elapsedSeconds < 5) return fallback;
	if (state.status === 'countdown-break') return state.elapsedSeconds < 5 * 60 ? 'pomodoro-break' : fallback;
	if (state.status === 'count-up' || state.sessionMode === 'stopwatch' || state.sessionMode === 'wall') return 'pomodoro-break';
	return 'pomodoro';
};

export const createPomodoroSlice: ProductivitySlice<'pomodoro'> = (set, get) => {
	const { setSlice, getSlice, getRoot } = scopeNestedSlice<import('./_useProductivityStore').ProductivityStoreState, 'pomodoro', PomodoroStoreState>('pomodoro', set, get);

	return {
		pomodoro: {
			...initialState(),
			startCountdown: (minutes, mode = 'pomodoro', goalIds = getSlice().pinnedGoalIds, pillar) => {
				if (!Number.isFinite(minutes) || minutes <= 0 || getSlice().status !== 'idle') return false;
				const seconds = Math.round(minutes * 60);
				if (!Number.isSafeInteger(seconds) || seconds < 1) return false;
				settleProgress();
				const activeFocus = startFocus(goalIds, getRoot().goals, seconds, pillar);
				setSlice({ activeFocus, lastSessionReward: undefined, status: 'countdown-active', sessionMode: mode, isPaused: false, timerHidden: mode === 'wall', controlsHidden: false, secondsRemaining: seconds, elapsedSeconds: 0, activeDurationSeconds: seconds, sessionStartResources: resourceSnapshot() });
				return true;
			},
			startCountUp: (mode = 'stopwatch', goalIds = getSlice().pinnedGoalIds, pillar) => {
				if (getSlice().status !== 'idle') return false;
				settleProgress();
				const activeFocus = startFocus(goalIds, getRoot().goals, undefined, pillar);
				setSlice({ activeFocus, lastSessionReward: undefined, status: 'count-up', sessionMode: mode, isPaused: false, timerHidden: mode === 'wall', controlsHidden: false, secondsRemaining: 0, elapsedSeconds: 0, sessionStartResources: resourceSnapshot() });
				return true;
			},
			pause: () => {
				if (getSlice().status === 'idle' || getSlice().isPaused) return;
				settleProgress();
				if (getSlice().status !== 'idle') setSlice({ isPaused: true });
			},
			resume: () => {
				if (!getSlice().isPaused || getSlice().status === 'idle') return;
				settleProgress();
				const state = getSlice();
				const activeFocus = state.status === 'countdown-active' && state.activeFocus
					? { ...state.activeFocus, deadlineMs: Date.now() + state.secondsRemaining * 1000 } : state.activeFocus;
				setSlice({ isPaused: false, activeFocus });
			},
			tick: (seconds = 1) => {
				const state = getSlice();
				if (state.status === 'idle' || state.isPaused || !Number.isFinite(seconds) || seconds <= 0) return undefined;
				if (state.status === 'countdown-active' || state.status === 'countdown-break') {
					const remaining = cleanSeconds(Math.max(0, state.secondsRemaining - seconds));
					setSlice({ secondsRemaining: remaining, elapsedSeconds: cleanSeconds(state.elapsedSeconds + Math.min(seconds, state.secondsRemaining)) });
					if (remaining > 0) return undefined;
					return getSlice().endSession(state.status === 'countdown-active');
				}
				setSlice({ elapsedSeconds: cleanSeconds(state.elapsedSeconds + seconds) });
				return undefined;
			},
			endSession: (completed = false) => {
				// Automatic expiry is already inside the world tick.
				const before = getSlice();
				if (before.secondsRemaining > 0 || before.status === 'count-up' || before.status === 'crimson-heart') settleProgress();
				const state = getSlice();
				if (state.status === 'idle') return undefined;
				const isFocusSession = state.status === 'countdown-active' || state.status === 'count-up' || state.status === 'crimson-heart';
				// Offline progress can be split into multiple ticks, all processed at the same wall time.
				const now = Date.now();
				const expired = state.status === 'countdown-active' && state.secondsRemaining === 0;
				const completedAt = new Date(expired ? Math.min(now, state.activeFocus?.deadlineMs ?? now) : now);
				const goals = getRoot().goals;
				// A running timer from an older save has no checklist baseline.
				const record = completed && isFocusSession && state.elapsedSeconds > 0
					? finishFocus(state.activeFocus ?? startFocus(state.pinnedGoalIds, goals), goals.getGoal, state.elapsedSeconds, state.sessionMode, completedAt)
					: undefined;
				// Bridge the first five minutes of real work to the first production unlock.
				// Lifetime Energy makes this a one-time catch-up, even after spending or prestige.
				const world = useWorldStore.getState();
				if (completed && isFocusSession && world.dragonStore.dragonSpawned && world.resourceStore.dragon.isAlive && world.optionsStore.gameMode !== 'lock-in') {
					const remaining = decimal(50).minus(world.resourceStore.totalAllTime.energy);
					const earned = remaining.min(10 * Math.floor(state.elapsedSeconds / 60));
					if (earned.gt(0)) world.resourceStore.addResource('energy', earned);
				}
				const session: CompletedPomodoroSession = { seconds: state.elapsedSeconds, completed: !!record, mode: state.sessionMode, gains: resourceGainsSince(state.sessionStartResources), bonusGoals: [] };
				applySessionReward(session);
				// The enclosing offline segment still owns the activity after expiry.
				if (world.optionsStore.activity === 'pomodoro' || world.optionsStore.activity === 'pomodoro-break') world.optionsStore.setActivity('idle');
				const focusDate = localDay(new Date(now));
				const previousSeconds = state.dailyFocusDate === focusDate ? state.dailyFocusedSeconds
					: state.focusHistory.reduce((total, item) => item.date === focusDate ? total + item.seconds : total, state.priorFocus?.date === focusDate ? state.priorFocus.seconds : 0);
				setSlice(current => ({
					...initialState(),
					preferredMinutes: current.preferredMinutes,
					expedition: current.expedition,
					priorFocus: current.priorFocus,
					focusHistory: record ? [record, ...current.focusHistory.slice(0, FOCUS_HISTORY_LIMIT - 1)] : current.focusHistory,
					earthHistory: record ? advanceHistory(current.earthHistory, record, current.focusHistory) : current.earthHistory,
					pinnedGoalIds: current.pinnedGoalIds,
					activeBoostIds: current.activeBoostIds,
					shortBreakSeconds: current.shortBreakSeconds,
					longBreakSeconds: current.longBreakSeconds,
					completedSessionCount: current.completedSessionCount + (session.completed ? 1 : 0),
					pomodoroHabitStreak: session.completed ? current.pomodoroHabitStreak + 1 : current.pomodoroHabitStreak,
					lastCompletedSessionSeconds: session.completed ? session.seconds : current.lastCompletedSessionSeconds,
					dailyFocusedSeconds: previousSeconds + (record?.date === focusDate ? record.seconds : 0),
					dailyFocusDate: focusDate,
					lastSessionReward: session.completed ? session : current.lastSessionReward,
				}));
				if (session.completed) {
					const completedBonusGoals: string[] = [];
					(['pomodoro-30-seconds', 'pomodoro-15-minutes', 'pomodoro-30-minutes', 'pomodoro-45-minutes', 'pomodoro-60-minutes'] as const).forEach(kind => {
						if (getRoot().goals.completeSpecialHabit(kind)) completedBonusGoals.push(specialHabitLabel(kind));
					});
					session.bonusGoals = completedBonusGoals;
					setSlice({ lastSessionReward: session });
				}
				return session;
			},
			startBreak: kind => {
				if (getSlice().status !== 'idle') return false;
				settleProgress();
				const state = getSlice();
				const seconds = kind === 'short' ? state.shortBreakSeconds : state.longBreakSeconds;
				const lastSessionReward = state.lastSessionReward && { ...state.lastSessionReward, breakTaken: true };
				setSlice({ status: 'countdown-break', sessionMode: 'break', lastSessionReward, isPaused: false, timerHidden: false, controlsHidden: false, secondsRemaining: seconds, elapsedSeconds: 0, activeDurationSeconds: seconds, sessionStartResources: resourceSnapshot() });
				return true;
			},
			adjustTime: seconds => {
				if (!Number.isFinite(seconds) || !Math.round(seconds)) return;
				settleProgress();
				const state = getSlice();
				if (state.status !== 'countdown-active' && state.status !== 'countdown-break') return;
				const secondsRemaining = cleanSeconds(Math.max(1, state.secondsRemaining + Math.round(seconds)));
				const activeFocus = state.activeFocus && { ...state.activeFocus, deadlineMs: Date.now() + secondsRemaining * 1000 };
				setSlice({ secondsRemaining, activeDurationSeconds: cleanSeconds(state.elapsedSeconds + secondsRemaining), activeFocus });
			},
			setPreferredMinutes: minutes => {
				if (Number.isFinite(minutes)) setSlice({ preferredMinutes: Math.max(1, Math.round(minutes)) });
			},
			setBreakDurations: (shortMinutes, longMinutes) => {
				if (!Number.isFinite(shortMinutes) || !Number.isFinite(longMinutes) || shortMinutes <= 0 || longMinutes < 15 || longMinutes <= shortMinutes) return false;
				setSlice({ shortBreakSeconds: Math.round(shortMinutes * 60), longBreakSeconds: Math.round(longMinutes * 60) });
				return true;
			},
			setExpedition: goalId => setSlice({ expedition: goalId ? { goalId, startedAt: Date.now() } : undefined }),
			pinGoal: goalId => setSlice(state => (state.pinnedGoalIds.includes(goalId) ? state : { pinnedGoalIds: [...state.pinnedGoalIds, goalId] })),
			unpinGoal: goalId => setSlice(state => ({ pinnedGoalIds: state.pinnedGoalIds.filter(id => id !== goalId) })),
			setActiveBoosts: boostIds => {
				if (getSlice().status !== 'idle') return;
				const levels = useProductionStore.getState().levels;
				setSlice({ activeBoostIds: [...new Set(boostIds)].filter(id => selectableBoostIds.has(id) && (levels[id] ?? 0) > 0).slice(0, 3) });
			},
			setTimerHidden: hidden => setSlice({ timerHidden: hidden }),
			setControlsHidden: hidden => setSlice({ controlsHidden: hidden }),
			clearLastSessionReward: () => setSlice({ lastSessionReward: undefined }),
			reset: () => setSlice(initialState()),
		},
	};
};

const specialHabitLabel = (kind: string) =>
	kind === 'pomodoro-30-seconds' ? '30-second ritual'
	: kind.replace('pomodoro-', '').replaceAll('-', ' ');
