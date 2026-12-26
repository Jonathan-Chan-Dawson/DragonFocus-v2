/** Navigation metadata for the Earth route. */
export const EARTH_TABS = [
	{ id: 'today', label: 'Today', unlockMilestone: 0, noticeId: undefined },
	{ id: 'surveys', label: 'Surveys', unlockMilestone: 0, noticeId: 'surveys' },
	{ id: 'active', label: 'Active Goals', unlockMilestone: 0, noticeId: 'active-goals' },
	{ id: 'finished', label: 'Harvest Goals', unlockMilestone: 0, noticeId: 'finished-goals' },
	{ id: 'focus', label: 'Focus', unlockMilestone: 0, noticeId: 'pomodoro-cave' },
	{ id: 'command', label: 'Command Center', unlockMilestone: 0.25, noticeId: 'command-center' },
	{ id: 'hoard', label: "Hoard's Cave", unlockMilestone: 0.75, noticeId: 'hoards-cave' },
] as const;

export type EarthTab = (typeof EARTH_TABS)[number]['id'];
