import type { confirmAction } from '@/components/ui/confirmAction';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import type { WorldOptionsStoreState } from '@/store/store-world/createWorldOptionsSlice';
import type { GameMode } from '@/types/world.types';

export const modeLabels = {
	easy: 'Easy', medium: 'Normal', invincible: 'Invincible', hard: 'Hard', 'hard-plus': 'Hard+', 'lock-in': 'Lock-In',
} satisfies Record<GameMode, string>;

export const hardPlusRule = 'Until your dragon dies, you can only switch between Hard+ and Lock-In. This applies even after restarting the app.';
export const nuclearRule = 'You can’t switch modes or stop or replace this timer until it expires or your dragon dies.';
export const losses = 'You lose half your population and 90% of your Chaos Energy. Producers can be destroyed and Titanomachy ends.';
const cancel = { text: 'Cancel', style: 'cancel' } as const;

export function requestModeChange(world: WorldOptionsStoreState, mode: GameMode, confirm: typeof confirmAction) {
	if (world.gameModeTimerNuclear || mode === world.gameMode) return false;
	const select = () => world.setGameMode(mode);
	if (mode !== 'hard-plus' || world.lastNonLockInMode === 'hard-plus') return select();
	confirm('Commit to Hard+?', `Every day requires check-in and check-out. Shards can’t reduce Fury. ${hardPlusRule}`, [
		cancel, { text: 'Commit to Hard+', style: 'destructive', onPress: select },
	]);
}

export function modeTimerOptions(world: WorldOptionsStoreState, duration: string, nuclear: boolean) {
	const { gameMode, gameModeReturnMode } = world;
	const days = Number(duration.trim().replace(',', '.'));
	const limit = nuclear ? 7 : 365;
	const valid = /^\d*[.,]?\d+$/.test(duration.trim()) && Math.round(days * WORLD_CONSTANTS.secondsPerDay * 1000) > 0 && days <= limit;
	const target = modeLabels[gameModeReturnMode];
	const expiry = gameMode === gameModeReturnMode ? `You’ll stay in ${target} when time runs out.` : `You’ll return to ${target} when time runs out.`;
	const lockIn = gameMode === 'lock-in';
	const button = !nuclear ? 'Start timer' : lockIn ? 'Start Lock-In+' : 'Start Nuclear timer';
	const start = (confirm: typeof confirmAction) => {
		if (!valid || world.gameModeEndsAt) return false;
		if (!nuclear) return world.startGameModeTimer(days);
		const label = lockIn ? 'Lock-In+' : modeLabels[gameMode];
		confirm(`Lock ${label} for ${days} ${days === 1 ? 'day' : 'days'}?`, `${nuclearRule} ${expiry}`, [
			cancel,
			{ text: button, style: 'destructive', onPress: () => world.startGameModeTimer(days, true) },
		]);
	};
	return { valid, limit, expiry, button, start };
}

export function requestDragonDeath(world: WorldOptionsStoreState, confirm: typeof confirmAction) {
	if (world.lastNonLockInMode !== 'hard-plus' && !world.gameModeTimerNuclear) return false;
	const finalWarning = () => confirm('Kill your dragon now?', `${losses} You’ll return to Easy and need to revive your dragon manually. This cannot be undone.`, [
		cancel,
		{ text: 'Kill dragon', style: 'destructive', onPress: world.killDragonToExitMode },
	]);
	confirm('Kill your dragon to leave this mode?', losses, [
		cancel,
		{ text: 'Continue', style: 'destructive', onPress: finalWarning },
	]);
}
