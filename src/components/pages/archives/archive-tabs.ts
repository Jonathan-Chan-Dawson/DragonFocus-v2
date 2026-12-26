/** Navigation metadata for the Archives route. */
export const ARCHIVE_TABS = [
	{ id: 'records', icon: 'trophy', short: 'Records', label: 'Achievements & Statistics', unlockMilestone: 1, noticeId: 'records' },
	{ id: 'secret', icon: 'lock', short: 'Secrets', label: 'Secret Logs', unlockMilestone: 1, noticeId: 'secret-logs' },
	{ id: 'pact', icon: 'shield', short: 'Pact', label: 'Dragon Pact', unlockMilestone: 2, noticeId: 'dragon-pact' },
	{ id: 'market', icon: 'gem', short: 'Market', label: 'Black Market', unlockMilestone: 3, noticeId: 'black-market' },
	{ id: 'logs', icon: 'book', short: 'Logs', label: 'Logs', unlockMilestone: 2, noticeId: 'activity-logs' },
] as const;

export type ArchiveTab = (typeof ARCHIVE_TABS)[number]['id'];
