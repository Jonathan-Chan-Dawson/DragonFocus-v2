export interface PageUnlockNoticeDefinition {
	id: string;
	title: string;
	destination: string;
	milestone: number;
	requiresDragon?: boolean;
}

/** User-facing destinations that become available as the world progresses. */
export const PAGE_UNLOCK_NOTICES: readonly PageUnlockNoticeDefinition[] = [
	{ id: 'earth', title: 'Population', destination: 'Tap Earth in Command Center to grow the population.', milestone: 0.25, requiresDragon: true },
	{ id: 'scrolls', title: 'Archives', destination: 'Open Archives for your journal, records and classified files.', milestone: 1, requiresDragon: true },
	{ id: 'crimson-heart', title: 'Crimson Heart', destination: 'Open Upgrades in the Lair to inspect your Heart and tick speed.', milestone: 0.25, requiresDragon: true },
	{ id: 'energy-production', title: 'Production', destination: 'Buy producers in the Lair.', milestone: 0.25, requiresDragon: true },
	{ id: 'producers', title: 'Producers', destination: 'Open Production in the Lair to build your first Solar Panel.', milestone: 0.25, requiresDragon: true },
	{ id: 'command-center', title: 'Earth upgrades', destination: 'Tap Earth for population. Scroll down to strengthen each tap.', milestone: 0.25, requiresDragon: true },
	{ id: 'surveys', title: 'Daily check-in', destination: 'Check in or out beneath the globe in Command Center.', milestone: 0 },
	{ id: 'energy-upgrades', title: 'Upgrades', destination: 'Open Upgrades in the Lair to strengthen the Heart.', milestone: 0.25, requiresDragon: true },
	{ id: 'amplifier-efficiency', title: 'Amplifier Efficiency', destination: 'Open Upgrades, then choose Amplifier Efficiency.', milestone: 1, requiresDragon: true },
	{ id: 'producer-upgrades-one', title: 'Producer Type I', destination: 'Open Upgrades, then choose Producer Type I.', milestone: 2, requiresDragon: true },
	{ id: 'producer-upgrades-two', title: 'Producer Type II', destination: 'Open Upgrades, then choose Producer Type II.', milestone: 2, requiresDragon: true },
	{ id: 'quantum-evolution', title: 'Quantum & Evolution', destination: 'Open Upgrades after Armageddon, then choose Quantum & Evolution.', milestone: 5, requiresDragon: true },
	{ id: 'boost-upgrades', title: 'Boost Upgrades', destination: 'Open Upgrades, then choose Boost Upgrades.', milestone: 3, requiresDragon: true },
	{ id: 'active-goals', title: 'Goals', destination: 'Use Goals on Earth to add tasks and habits.', milestone: 0 },
	{ id: 'finished-goals', title: 'Completed goals', destination: 'Choose Completed in Goals to review your work and collect rewards.', milestone: 0 },
	{ id: 'pomodoro-cave', title: 'Focus', destination: 'On Earth, choose a task and start a focus session.', milestone: 0 },
	{ id: 'hoards-cave', title: 'Hoard’s Cave', destination: 'Open Earth → Focus → Hoard’s Cave for offline progress.', milestone: 0.75, requiresDragon: true },
	{ id: 'amplifiers', title: 'Amplifiers', destination: 'Open Production, then choose Amplifiers.', milestone: 1, requiresDragon: true },
	{ id: 'records', title: 'Records', destination: 'Open Records in Archives for achievements and statistics.', milestone: 1, requiresDragon: true },
	{ id: 'secret-logs', title: 'Secrets', destination: 'Open Secrets in Archives to inspect Ministry files.', milestone: 1, requiresDragon: true },
	{ id: 'goal-multipliers', title: 'Goal Multipliers', destination: 'Open Production, then choose Goal Multipliers.', milestone: 3, requiresDragon: true },
	{ id: 'dragon-pact', title: 'Dragon Pact', destination: 'Open Records in Archives and choose Pact.', milestone: 2, requiresDragon: true },
	{ id: 'activity-logs', title: 'Journal', destination: 'Open Journal in Archives to revisit check-ins, check-outs and notes.', milestone: 1, requiresDragon: true },
	{ id: 'black-market', title: 'Market', destination: 'Open Market in Archives for spell bundles and Snackboxes.', milestone: 3, requiresDragon: true },
	{ id: 'prestige-deities', title: 'Prestige & Deities', destination: "Open it from the Dragon's Lair to preview Armageddon.", milestone: 5, requiresDragon: true },
	{ id: 'armageddon', title: 'Armageddon', destination: 'Open Prestige, then choose Armageddon.', milestone: 5, requiresDragon: true },
	{ id: 'transcension', title: 'Transcension', destination: 'Open Prestige, then choose Transcension.', milestone: 8, requiresDragon: true },
	{ id: 'olympians', title: 'Olympians', destination: 'Open Prestige, then choose Olympians.', milestone: 8, requiresDragon: true },
	{ id: 'titans', title: 'Titans', destination: 'Open Prestige, then choose Titans.', milestone: 9, requiresDragon: true },
	{ id: 'respec', title: 'Respec', destination: 'Open Prestige, then choose Respec.', milestone: 5, requiresDragon: true },
	{ id: 'titanomachy', title: 'Titanomachy', destination: 'Open Prestige, then choose Titanomachy.', milestone: 10, requiresDragon: true },
	{ id: 'special-production', title: 'Special production', destination: 'Choose Special under Production for generators, the Incinerator and the Convertor.', milestone: 5, requiresDragon: true },
	{ id: 'special-generation', title: 'Special Generation', destination: 'Open Special under Production, then choose Special Generation.', milestone: 5, requiresDragon: true },
	{ id: 'incinerator', title: 'Incinerator', destination: 'Open Special under Production, then choose Incinerator.', milestone: 5, requiresDragon: true },
	{ id: 'convertor', title: 'Convertor', destination: 'Open Special under Production, then choose Convertor.', milestone: 5, requiresDragon: true },
];

export const PAGE_UNLOCK_NOTICE_BY_ID = Object.fromEntries(PAGE_UNLOCK_NOTICES.map(notice => [notice.id, notice])) as Readonly<Record<string, PageUnlockNoticeDefinition>>;

export const unlockedPageNoticeIds = (milestone: number, dragonSpawned: boolean) =>
	PAGE_UNLOCK_NOTICES.filter(notice => milestone >= notice.milestone && (!notice.requiresDragon || dragonSpawned)).map(notice => notice.id);

export type PageUnlockSection = 'earth' | 'lair' | 'archives';

export const PAGE_UNLOCK_NOTICE_IDS_BY_SECTION: Record<PageUnlockSection, readonly string[]> = {
	earth: ['earth', 'command-center', 'surveys', 'active-goals', 'finished-goals', 'pomodoro-cave', 'hoards-cave'],
	lair: ['crimson-heart', 'energy-production', 'producers', 'energy-upgrades', 'amplifier-efficiency', 'producer-upgrades-one', 'producer-upgrades-two', 'quantum-evolution', 'boost-upgrades', 'amplifiers', 'goal-multipliers', 'prestige-deities', 'armageddon', 'transcension', 'olympians', 'titans', 'respec', 'titanomachy', 'special-production', 'special-generation', 'incinerator', 'convertor'],
	archives: ['scrolls', 'records', 'secret-logs', 'dragon-pact', 'activity-logs', 'black-market'],
};

export const hasUnvisitedPageInSection = (section: PageUnlockSection, milestone: number, dragonSpawned: boolean, seenIds: readonly string[]) => {
	const sectionIds = new Set(PAGE_UNLOCK_NOTICE_IDS_BY_SECTION[section]);
	return PAGE_UNLOCK_NOTICES.some(notice => sectionIds.has(notice.id) && milestone >= notice.milestone && (!notice.requiresDragon || dragonSpawned) && !seenIds.includes(notice.id));
};
