import { useAppStore, appStoreSlices } from '@/store/useAppStore';

/** New saves only. Never relax a returning player's daily commitments. */
export function beginJourney(name: string) {
	const app = useAppStore.getState();
	const { dragonStore, optionsStore } = appStoreSlices.world.getState();
	if (app.hasEntered) return false;
	if (!dragonStore.dragonSpawned) {
		dragonStore.spawnDragon(name.trim() || 'Ember');
		app.dismissGovernmentLog('nexus-directive');
		if (optionsStore.gameMode === 'easy') {
			app.setRequireDailyCheckIn(false);
			appStoreSlices.productivity.getState().surveyPreferences.startSimple();
		}
	}
	app.startGame();
	return true;
}
