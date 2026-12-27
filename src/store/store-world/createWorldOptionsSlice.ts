import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { milestoneForEnergy } from '@/data/world-data/milestones';
import type { AppActivity, GameMode, NexusSettingKey, NexusSettings } from '@/types/world.types';
import { useProductionStore } from '../store-production/_useProductionStore';
import { useProductivityStore } from '../store-productivity/_useProductivityStore';
import { scopeNestedSlice } from '../nested-slice';
import type { WorldSlice, WorldStoreState } from './_useWorldStore';
import { triggerDragonDeath } from './createDragonSlice';

const initialNexusSettings = (): NexusSettings => ({
	showFury: true,
	showAge: true,
	showSurveyPreviews: true,
	showGoalPreviews: true,
	showPomodoroPreview: true,
	showDragonQuotes: true,
	showSpawnNarrative: true,
});

export interface WorldOptionsStoreState {
	activity: AppActivity;
	gameMode: GameMode;
	lastNonLockInMode: GameMode;
	gameModeEndsAt?: string;
	gameModeTimerNuclear: boolean;
	gameModeReturnMode: GameMode;
	lockInMinimalist: boolean;
	nexusSettings: NexusSettings;
	setActivity: (activity: AppActivity) => void;
	setGameMode: (mode: GameMode) => boolean;
	setLockInMinimalist: (enabled: boolean) => void;
	killDragonToExitMode: () => boolean;
	startGameModeTimer: (days: number, nuclear?: boolean) => boolean;
	stopGameModeTimer: () => boolean;
	processGameModeTimer: (now?: Date) => boolean;
	setNexusSetting: (setting: NexusSettingKey, enabled: boolean) => void;
	reset: () => void;
}

const clearTimer = {
	gameModeEndsAt: undefined as string | undefined,
	gameModeTimerNuclear: false,
};

const modeState = (gameMode: GameMode, previous: GameMode = 'easy') => {
	const lastNonLockInMode = gameMode === 'lock-in' ? previous : gameMode;
	const gameModeReturnMode: GameMode = lastNonLockInMode === 'hard-plus' ? 'hard-plus' : 'medium';
	return { gameMode, lastNonLockInMode, gameModeReturnMode, ...clearTimer };
};

const committed = (state: WorldOptionsStoreState) => state.lastNonLockInMode === 'hard-plus' || state.gameModeTimerNuclear;

export const afterDragonDeath = (state: WorldOptionsStoreState): WorldOptionsStoreState =>
	({ ...state, ...modeState(committed(state) ? 'easy' : state.gameMode, state.lastNonLockInMode) });

const initialState = () => ({
	activity: 'idle' as AppActivity,
	...modeState('easy'),
	lockInMinimalist: true,
	nexusSettings: initialNexusSettings(),
});

const validMode = (mode?: GameMode): mode is GameMode => Boolean(mode && Object.prototype.hasOwnProperty.call(WORLD_CONSTANTS.gameModes.milestone, mode));

/** Repair legacy timer targets without losing a Hard+ commitment through Lock-In.
 * Expired timers are settled by the clock after it accounts for time offline. */
export const hydrateWorldOptions = (stored: Partial<WorldOptionsStoreState> | undefined, current: WorldOptionsStoreState, alive: boolean) => {
	const gameMode = validMode(stored?.gameMode) ? stored.gameMode : 'easy';
	const previous = validMode(stored?.lastNonLockInMode) && stored.lastNonLockInMode !== 'lock-in' ? stored.lastNonLockInMode : 'easy';
	const state = { ...current, ...stored, ...modeState(gameMode, previous) };
	if (stored?.gameModeEndsAt && Number.isFinite(Date.parse(stored.gameModeEndsAt))) {
		state.gameModeEndsAt = stored.gameModeEndsAt;
		state.gameModeTimerNuclear = stored.gameModeTimerNuclear === true;
	}
	return alive ? state : afterDragonDeath(state);
};

/** User-controlled world settings are isolated from volatile simulation state. */
export const createWorldOptionsSlice: WorldSlice<'optionsStore'> = (set, get) => {
	const { setSlice, getSlice, getRoot } = scopeNestedSlice<WorldStoreState, 'optionsStore', WorldOptionsStoreState>('optionsStore', set, get);
	const milestone = () => Math.max(useProductionStore.getState().unlockState.milestone, milestoneForEnergy(getRoot().resourceStore.totalAllTime.energy));

	return {
		optionsStore: {
			...initialState(),
			setActivity: activity => setSlice({ activity }),
			setLockInMinimalist: lockInMinimalist => setSlice({ lockInMinimalist }),
			setGameMode: gameMode => {
				getSlice().processGameModeTimer();
				const state = getSlice();
				if (!validMode(gameMode) || milestone() < WORLD_CONSTANTS.gameModes.milestone[gameMode]) return false;
				if (!getRoot().resourceStore.dragon.isAlive || state.gameModeTimerNuclear) return false;
				if (state.lastNonLockInMode === 'hard-plus' && gameMode !== 'hard-plus' && gameMode !== 'lock-in') return false;
				if (state.gameMode !== gameMode) {
					if (gameMode === 'lock-in') useProductivityStore.getState().goals.clearWarning();
					setSlice(modeState(gameMode, state.lastNonLockInMode));
				}
				return true;
			},
			killDragonToExitMode: () => {
				getSlice().processGameModeTimer();
				return committed(getSlice()) && triggerDragonDeath(getRoot(), 'manual');
			},
			startGameModeTimer: (days, nuclear = false) => {
				getSlice().processGameModeTimer();
				if (!Number.isFinite(days) || days <= 0 || getSlice().gameModeTimerNuclear || !getRoot().resourceStore.dragon.isAlive) return false;
				if (milestone() < WORLD_CONSTANTS.gameModes.milestone.medium) return false;
				const durationDays = nuclear ? Math.min(7, days) : Math.min(365, days);
				const durationMs = Math.round(durationDays * WORLD_CONSTANTS.secondsPerDay * 1000);
				if (!durationMs) return false;
				setSlice({ gameModeEndsAt: new Date(Date.now() + durationMs).toISOString(), gameModeTimerNuclear: nuclear });
				return true;
			},
			stopGameModeTimer: () => {
				getSlice().processGameModeTimer();
				const state = getSlice();
				if (!state.gameModeEndsAt || state.gameModeTimerNuclear) return false;
				setSlice(clearTimer);
				return true;
			},
			processGameModeTimer: (now = new Date()) => {
				const state = getSlice();
				if (!state.gameModeEndsAt || !Number.isFinite(now.getTime()) || Date.parse(state.gameModeEndsAt) > now.getTime()) return false;
				setSlice(modeState(state.gameModeReturnMode));
				return true;
			},
			setNexusSetting: (setting, enabled) => setSlice(state => ({ nexusSettings: { ...state.nexusSettings, [setting]: enabled } })),
			reset: () => {
				if (!getRoot().dragonStore.dragonSpawned || !committed(getSlice())) setSlice(initialState());
			},
		},
	};
};
