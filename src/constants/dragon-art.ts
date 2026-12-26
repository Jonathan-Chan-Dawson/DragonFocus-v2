import type { DragonStage } from '@/types/world.types';

// Normalized atlas windows. The hand-painted rows have different gutters.
type Window = readonly [sheet: 'base' | 'ascended', x: number, y: number, width: number, height: number];
export const dragonArt = {
	egg: ['base', 0, 0, .333, .32],
	hatchling: ['base', .329, 0, .333, .32],
	dragonet: ['base', .666, 0, .334, .32],
	juvenile: ['base', 0, .322, .315, .33],
	'young-adult': ['base', .322, .322, .35, .33],
	'grown-adult': ['ascended', 0, 0, .5, .451],
	'apex-adult': ['ascended', .5, 0, .5, .451],
	'elder-dragon': ['base', .672, .322, .328, .33],
	'sovereign-dragon': ['ascended', 0, .452, .485, .548],
	'great-wyrm': ['base', 0, .655, .34, .345],
	'heart-of-chaos': ['base', .34, .655, .32, .345],
	'absolute-chaos-overlord': ['ascended', .485, .452, .515, .548],
	sun: ['base', .665, .655, .335, .345],
} as const satisfies Record<DragonStage | 'sun', Window>;
