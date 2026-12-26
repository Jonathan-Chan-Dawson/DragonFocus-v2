/** Navigation metadata for the Earth route. */
export const EARTH_TABS = [
	{ id: 'today', icon: 'sun', short: 'Today', label: 'Today', unlockMilestone: 0, noticeId: undefined },
	{ id: 'active', icon: 'tasks', short: 'Planner', label: 'Tasks & habits', unlockMilestone: 0, noticeId: 'active-goals' },
	{ id: 'focus', icon: 'timer', short: 'Focus', label: 'Focus', unlockMilestone: 0, noticeId: 'pomodoro-cave' },
	{ id: 'finished', icon: 'gem', short: 'Rewards', label: 'Rewards', unlockMilestone: 0, noticeId: 'finished-goals' },
	{ id: 'surveys', icon: 'scrolls', short: 'Surveys', label: 'Surveys', unlockMilestone: 0, noticeId: 'surveys' },
	{ id: 'command', icon: 'earth', short: 'World', label: 'Command Center', unlockMilestone: 0.25, noticeId: 'command-center' },
	{ id: 'hoard', icon: 'backpack', short: 'Hoard', label: "Hoard's Cave", unlockMilestone: 0.75, noticeId: 'hoards-cave' },
] as const;

export type EarthTab = (typeof EARTH_TABS)[number]['id'];
