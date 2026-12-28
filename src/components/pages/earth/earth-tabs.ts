import { PAGE_UNLOCK_NOTICE_BY_ID } from '@/data/world-data/page-unlocks';

export function earthAccess(milestone: number) {
	return {
		world: milestone >= PAGE_UNLOCK_NOTICE_BY_ID['command-center'].milestone,
		hoard: milestone >= PAGE_UNLOCK_NOTICE_BY_ID['hoards-cave'].milestone,
	};
}

export const EARTH_TABS = [
	{ id: 'command', icon: 'earth', label: 'Command Center', noticeId: 'command-center' },
	{ id: 'active', icon: 'tasks', label: 'Goals', noticeId: 'active-goals' },
	{ id: 'focus', icon: 'timer', label: 'Focus', noticeId: 'pomodoro-cave' },
] as const;

export type EarthTab = (typeof EARTH_TABS)[number]['id'];
export type EarthDestination = EarthTab | 'finished' | 'surveys' | 'hoard' | 'today';

/** Old routes remain usable without turning them into extra navigation tabs. */
export function earthSection(tab?: string): EarthTab {
	if (tab === 'finished' || tab === 'active') return 'active';
	if (tab === 'hoard' || tab === 'focus') return 'focus';
	return 'command';
}
