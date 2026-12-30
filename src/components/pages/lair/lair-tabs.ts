/** The top-level notice covers its own unlock and all unvisited destinations below it. */
export const LAIR_TABS = [
	{ id: 'nexus', icon: 'lair', short: 'Nexus', label: 'Nexus', unlockMilestone: 0 },
	{ id: 'production', icon: 'forge', short: 'Production', label: 'Production', unlockMilestone: 0.25, noticeId: 'energy-production',
		childNoticeIds: ['producers', 'amplifiers', 'goal-multipliers', 'special-production', 'special-generation', 'incinerator', 'convertor'] },
	{ id: 'upgrades', icon: 'growth', short: 'Upgrades', label: 'Upgrades', unlockMilestone: 0.25, noticeId: 'energy-upgrades',
		childNoticeIds: ['crimson-heart', 'amplifier-efficiency', 'producer-upgrades-one', 'producer-upgrades-two', 'quantum-evolution', 'boost-upgrades'] },
	{ id: 'prestige', icon: 'crown', short: 'Prestige', label: 'Prestige', unlockMilestone: 5, noticeId: 'prestige-deities',
		childNoticeIds: ['armageddon', 'transcension', 'olympians', 'titans', 'respec', 'titanomachy'] },
] as const;

export const PRODUCTION_TABS = [
	{ id: 'producers', label: 'Producers', unlockMilestone: 0.25, noticeId: 'producers' },
	{ id: 'amplifiers', label: 'Amplifiers', unlockMilestone: 1, noticeId: 'amplifiers' },
	{ id: 'goals', label: 'Goal Multipliers', short: 'Multipliers', unlockMilestone: 3, noticeId: 'goal-multipliers' },
	{ id: 'special', label: 'Special', unlockMilestone: 5, noticeId: 'special-production', childNoticeIds: ['special-generation', 'incinerator', 'convertor'] },
] as const;

export const SPECIAL_PRODUCTION_TABS = [
	{ id: 'generation', label: 'Special Generation', short: 'Generation', unlockMilestone: 5, noticeId: 'special-generation' },
	{ id: 'incinerator', label: 'Incinerator', unlockMilestone: 5, noticeId: 'incinerator' },
	{ id: 'convertor', label: 'Convertor', unlockMilestone: 5, noticeId: 'convertor' },
] as const;

export const UPGRADE_TABS = [
	{ id: 'heart', label: 'Crimson Heart', short: 'Heart', unlockMilestone: 0.25, noticeId: 'crimson-heart' },
	{ id: 'amplifier', label: 'Amplifier Efficiency', short: 'Efficiency', unlockMilestone: 1, noticeId: 'amplifier-efficiency' },
	{ id: 'producer1', label: 'Producer Type I', short: 'Type I', unlockMilestone: 2, noticeId: 'producer-upgrades-one' },
	{ id: 'producer2', label: 'Producer Type II', short: 'Type II', unlockMilestone: 2, noticeId: 'producer-upgrades-two' },
	{ id: 'boosts', label: 'Boost Upgrades', short: 'Boosts', unlockMilestone: 3, noticeId: 'boost-upgrades' },
	{ id: 'evolution', label: 'Quantum & Evolution', short: 'Evolution', unlockMilestone: 5, noticeId: 'quantum-evolution' },
] as const;

export const PRESTIGE_TABS = [
	{ id: 'armageddon', unlockMilestone: 5, label: 'Armageddon', noticeId: 'armageddon' },
	{ id: 'respec', unlockMilestone: 5, label: 'Respec', noticeId: 'respec' },
	{ id: 'transcension', unlockMilestone: 8, label: 'Transcension', noticeId: 'transcension' },
	{ id: 'olympians', unlockMilestone: 8, label: 'Olympians', noticeId: 'olympians' },
	{ id: 'titans', unlockMilestone: 9, label: 'Titans', noticeId: 'titans' },
	{ id: 'tartarus', unlockMilestone: 10, label: 'Titanomachy', noticeId: 'titanomachy' },
] as const;

export type LairTab = (typeof LAIR_TABS)[number]['id'];
export type ProductionTab = (typeof PRODUCTION_TABS)[number]['id'];
export type SpecialProductionTab = (typeof SPECIAL_PRODUCTION_TABS)[number]['id'];
export type UpgradeTab = (typeof UPGRADE_TABS)[number]['id'];
export type PrestigeTab = (typeof PRESTIGE_TABS)[number]['id'];

/** Keep old bookmarks working while validating view names against the active section. */
export function lairDestination(tab?: string, view?: string) {
	if (tab === 'special') return lairDestinationFor('production', 'special');
	if (tab === 'heart') return lairDestinationFor('upgrades', 'heart');
	return lairDestinationFor(tab, view);
}

function lairDestinationFor(tab?: string, view?: string) {
	switch (tab) {
		case 'production': return { tab, view: PRODUCTION_TABS.find(item => item.id === view) ?? PRODUCTION_TABS[0] } as const;
		case 'upgrades': return { tab, view: UPGRADE_TABS.find(item => item.id === view) ?? UPGRADE_TABS[0] } as const;
		case 'prestige': return { tab, view: PRESTIGE_TABS.find(item => item.id === view) ?? PRESTIGE_TABS[0] } as const;
		default: return { tab: 'nexus' } as const;
	}
}
