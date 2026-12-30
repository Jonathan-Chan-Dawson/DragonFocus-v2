import { saveStorage } from '@/store/persistence';
import { MILESTONES, worldMilestone } from '@/data/world-data/milestones';
import { create, type StateCreator } from 'zustand';
import { persist } from 'zustand/middleware';
import { createDestructionSlice, type DestructionStoreState } from './createDestructionSlice';
import { createDragonSlice, type DragonStoreState } from './createDragonSlice';
import { createPopulationSlice, hydratePopulationState, serializePopulationState, type PopulationStoreState } from './createPopulationSlice';
import { createResourceSlice, hydrateResourceState, serializeResourceState, type ResourceStoreState } from './createResourceSlice';
import { createWorldOptionsSlice, hydrateWorldOptions, type WorldOptionsStoreState } from './createWorldOptionsSlice';

export interface WorldStoreState {
	resourceStore: ResourceStoreState;
	populationStore: PopulationStoreState;
	destructionStore: DestructionStoreState;
	dragonStore: DragonStoreState;
	optionsStore: WorldOptionsStoreState;
	claimedMilestones: number[];
	claimMilestone: (milestone: number) => boolean;
	reset: () => void;
}

type WorldCoreState = Pick<WorldStoreState, 'claimedMilestones' | 'claimMilestone' | 'reset'>;
export type WorldSlice<Keys extends keyof WorldStoreState> = StateCreator<WorldStoreState, [], [], Pick<WorldStoreState, Keys>>;

const initialWorldState = () => ({ claimedMilestones: [0] as number[] });

const hydrateDragonState = (stored: Partial<DragonStoreState> | undefined, current: DragonStoreState): DragonStoreState => {
	const { clickRest: _removedClickRest, ...persisted } = (stored ?? {}) as Partial<DragonStoreState> & { clickRest?: unknown };
	return { ...current, ...persisted };
};

const createWorldCoreSlice: StateCreator<WorldStoreState, [], [], WorldCoreState> = (set, get) => ({
	...initialWorldState(),
	claimMilestone: milestoneId => {
		const milestone = MILESTONES.find(candidate => candidate.id === milestoneId);
		if (!milestone || get().claimedMilestones.includes(milestoneId) || worldMilestone(get()) < milestoneId) return false;
		get().resourceStore.addResource('shards', milestone.shards);
		set(state => ({ claimedMilestones: [...state.claimedMilestones, milestoneId] }));
		return true;
	},
	reset: () => {
		get().resourceStore.reset();
		get().populationStore.reset();
		get().destructionStore.reset();
		get().dragonStore.reset();
		get().optionsStore.reset();
		set(initialWorldState());
	},
});

/** World is now only the world-domain composition point; progression lives online. */
export const useWorldStore = create<WorldStoreState>()(
	persist(
		(...store) => ({
			...createWorldCoreSlice(...store),
			...createResourceSlice(...store),
			...createPopulationSlice(...store),
			...createDestructionSlice(...store),
			...createDragonSlice(...store),
			...createWorldOptionsSlice(...store),
		}),
		{
			name: 'dragonfocus:world',
			storage: saveStorage(),
			partialize: state => ({
				claimedMilestones: state.claimedMilestones,
				// Defer Decimal conversion until the winning checkpoint is encoded.
				get resourceStore() { return serializeResourceState(state.resourceStore); },
				get populationStore() { return serializePopulationState(state.populationStore); },
				destructionStore: state.destructionStore,
				dragonStore: state.dragonStore,
				optionsStore: state.optionsStore,
			}),
			merge: (persisted, current) => {
				if (persisted == null) return current;
				const stored = persisted as Partial<WorldStoreState>;
				const resourceStore = hydrateResourceState(stored.resourceStore, current.resourceStore);
				return {
					...current,
					claimedMilestones: Array.isArray(stored.claimedMilestones) ? [...new Set(stored.claimedMilestones.filter(Number.isFinite))] : current.claimedMilestones,
					resourceStore,
					populationStore: hydratePopulationState(stored.populationStore, current.populationStore),
					destructionStore: { ...current.destructionStore, ...stored.destructionStore },
					dragonStore: hydrateDragonState(stored.dragonStore, current.dragonStore),
					optionsStore: hydrateWorldOptions(stored.optionsStore, current.optionsStore, resourceStore.dragon.isAlive),
				};
			},
		},
	),
);
