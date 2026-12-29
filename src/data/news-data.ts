export type NewsKind = 'news' | 'tip';

export interface NewsItem {
	id: string;
	kind: NewsKind;
	text: string;
	minimumMilestone: number;
}

/**
 * News and tips become available as the user's all-time Energy reaches each
 * milestone. The bar chooses randomly from the entries currently unlocked.
 */
export const NEWS_DATA: readonly NewsItem[] = [
	{ id: 'welcome', kind: 'news', text: 'The night watch heard a heartbeat in the power station.', minimumMilestone: 0 },
	{ id: 'dragon-click-tip', kind: 'tip', text: 'Tap the egg or dragon in the Nexus for Energy.', minimumMilestone: 0 },
	{ id: 'earth-click-tip', kind: 'tip', text: 'Tap Earth in Command Center to grow your population.', minimumMilestone: 0.25 },
	{ id: 'first-shard', kind: 'news', text: 'The first Solar Panel lit a kitchen across the river.', minimumMilestone: 0.25 },
	{ id: 'survey-tip', kind: 'tip', text: 'Check in to power Solar Panels. Check out to power Lunar Panels.', minimumMilestone: 0.5 },
	{ id: 'heart-news', kind: 'news', text: 'The city lights now pulse with the Crimson Heart.', minimumMilestone: 0.25 },
	{ id: 'fury-tip', kind: 'tip', text: 'Focus lowers Fury. Missed goals can raise it.', minimumMilestone: 0.25 },
	{ id: 'converter-news', kind: 'news', text: 'The Convertor is accepting Quarks under the old bridge.', minimumMilestone: 5 },
	{ id: 'spell-tip', kind: 'tip', text: 'Open your backpack to activate a spell.', minimumMilestone: 3 },
	{ id: 'milestone-one', kind: 'news', text: 'The night watch has opened its files in Archives.', minimumMilestone: 1 },
	{ id: 'pomodoro-tip', kind: 'tip', text: 'Wind Turbines double their output during a Pomodoro.', minimumMilestone: 0.75 },
	{ id: 'command-center', kind: 'tip', text: 'Use the sliders beside Energy to switch between population, production and dragon stats.', minimumMilestone: 0.25 },
	{ id: 'anger-shields', kind: 'tip', text: 'Shields absorb Fury until they run out.', minimumMilestone: 2 },
	{ id: 'hard-modes', kind: 'news', text: 'Hard mode raises the stakes. Missed goals cost more Fury.', minimumMilestone: 2 },
	{ id: 'offline-tip', kind: 'tip', text: 'Check the Hoard for rewards when you return.', minimumMilestone: 0.75 },
	{ id: 'dark-energy', kind: 'news', text: 'The workshop now takes Dark Energy for upgrades.', minimumMilestone: 0.5 },
	{ id: 'late-game', kind: 'tip', text: 'Each different Olympian or Titan doubles the Fuser’s base output.', minimumMilestone: 10 },
];

export const getUnlockedNews = (milestone: number) => NEWS_DATA.filter(item => item.minimumMilestone <= milestone);
