import { create } from 'zustand';
import { createEnergyOnlineSlice } from './createEnergyOnlineSlice';
import { createOnlineTickSlice } from './createOnlineTickSlice';
import { createPopulationOnlineSlice } from './createPopulationOnlineSlice';
import { type OnlineProgressStoreState } from './online-progress.types';

export type { OnlineProgressStoreState } from './online-progress.types';

/** Canonical progression engine for live ticks and closed-form offline intervals. */
export const useOnlineProgressStore = create<OnlineProgressStoreState>()((...store) => ({
	...createEnergyOnlineSlice(...store),
	...createPopulationOnlineSlice(...store),
	...createOnlineTickSlice(...store),
}));
