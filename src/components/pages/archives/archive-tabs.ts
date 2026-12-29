/** Navigation metadata for the Archives route. */
export const ARCHIVE_TABS = [
	{ id: 'journal', icon: 'book', label: 'Journal', unlockMilestone: 1, noticeId: 'activity-logs' },
	{ id: 'records', icon: 'trophy', label: 'Records', unlockMilestone: 1, noticeId: 'records', childNoticeIds: ['dragon-pact'] },
	{ id: 'secrets', icon: 'scrolls', label: 'Secrets', unlockMilestone: 1, noticeId: 'secret-logs' },
	{ id: 'market', icon: 'gem', label: 'Market', unlockMilestone: 3, noticeId: 'black-market' },
] as const;

export const RECORD_TABS = [
	{ id: 'achievements', label: 'Achievements', short: 'Awards', unlockMilestone: 1 },
	{ id: 'statistics', label: 'Statistics', short: 'Stats', unlockMilestone: 1 },
	{ id: 'pact', label: 'Pact', unlockMilestone: 2, noticeId: 'dragon-pact' },
	{ id: 'graveyard', label: 'Graveyard', unlockMilestone: 3 },
] as const;

export type RecordTab = (typeof RECORD_TABS)[number]['id'];

/** Older links use logs, secret, or pact. Resolve them before checking access. */
export function archiveRoute(requested?: string) {
	const record = RECORD_TABS.find(item => item.id === requested);
	const id = record ? 'records' : requested === 'logs' ? 'journal' : requested === 'secret' ? 'secrets' : requested;
	const tab = ARCHIVE_TABS.find(item => item.id === id) ?? ARCHIVE_TABS[0];
	return { tab: tab.id, record: record ?? RECORD_TABS[0], unlockMilestone: tab.unlockMilestone };
}
