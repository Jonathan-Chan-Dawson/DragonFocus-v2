import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';

export function collectRewards() {
	const mode = useWorldStore.getState().optionsStore.gameMode;
	return useProductivityStore.getState().goals.harvestAllPending(mode);
}
