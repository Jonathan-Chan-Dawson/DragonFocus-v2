/** Player-facing rules. Keep these aligned with the stores rather than aspirational features. */
export const TUTORIAL_CHAPTERS = [
	{
		id: 'start',
		label: 'Start Here',
		title: 'Your first day',
		body: [
			'Start on Earth. Check in, pin a task and choose a timer. Complete the task in your session, review its rewards in Rewards, then check out.',
			'The Lair holds production and prestige, Earth holds goals and focus, The Scrolls hold records, and Options contains modes and accessibility settings.',
			'Your first five saved focus minutes help you reach 50 Energy. After that each full minute earns 1K Energy. Every full minute also earns 1 Dark Energy. Lock-In pauses these rewards.',
			'Tap your dragon in the Lair for Energy. Production opens at 50 lifetime Energy. A warning badge marks newly available pages until you visit them.',
		],
	},
	{
		id: 'milestones',
		label: 'Milestones',
		title: 'Lifetime Energy opens the world',
		body: [
			'The opening thresholds are 50, 200, 500, and 1,000 lifetime Energy. These appear as Milestones 1/4, 2/4, 3/4, and 1.',
			'Milestones automatically grant their listed Crimson Shards once. They also unlock pages, upgrades, modes, and declassified logs.',
			'There is a government log at every Milestone through 15, followed by major-era logs at 20, 30, 40, and 50.',
		],
	},
	{
		id: 'goals',
		label: 'Goals',
		title: 'Complete first, harvest when ready',
		body: [
			'Habits build Crimson Streaks; tasks use days-to-complete. Difficulty and completed subgoals increase Goal Power XP, while late goals receive the smaller late reward.',
			'Completed goals wait in Rewards. The displayed preview and the amount actually collected use the same live deity, spell, mode, Titanomachy, Premium, and shard-cap rules.',
			'Harvest Challenges double non-shard rewards and add difficulty-based cap-free Shards. Quantum Challenges add difficulty-based Quarks. Challenges require Premium and their listed Shard cost.',
			'Goals completed within 15 minutes of creation become Emergency Directives; after three in a day, further rapid completions are recorded without rewards.',
		],
	},
	{
		id: 'focus',
		label: 'Focus',
		title: 'Containment turns attention into production',
		body: [
			'Pomodoro and countdown timers use full containment. Stopwatch and quiet-focus sessions use the 50% focused target. Pause stops focus behavior until you resume.',
			'Hide or show the timer and controls at any time. Adjust countdowns by ±10 minutes, ±1 minute, or ±10 seconds, and complete pinned goals without leaving the session.',
			'The Heart waits five seconds before reacting. Session boosts begin at 30 seconds; Dual begins at 15 minutes with two selections; Trio begins at 30 minutes with three.',
			'After 25 total focus minutes, your dragon brings an extra 25K Energy for each full minute beyond ten in a session. The reward preview on Today includes this bonus.',
			'Every 50 saved focus minutes doubles fleet capacity. Production above capacity grows more slowly. The Heart and goal bonuses multiply the result.',
			'Daily Pomodoro rituals accumulate completed focus across sessions at 30 seconds, 15, 30, 45, and 60 minutes.',
		],
	},
	{
		id: 'heart',
		label: 'Crimson Heart',
		title: 'The Heart is the world clock',
		body: [
			'Crimson Activation starts the on-app target at 0.1%. The Heart gains 0.5 points per second up to its target. Above target it loses 5 points per second, or just 0.25 during focus and the first five minutes of a break.',
			'Pomodoro targets full containment; breaks and stopwatch focus target half. After five minutes of a break, the Heart returns to the normal foreground or offline target.',
			'Heart charge drives production and population ticks. Lock-In or blocked activity can pause output even when charge is visible.',
		],
	},
	{
		id: 'production',
		label: 'Production',
		title: 'Read the Energy equation',
		body: [
			'Energy combines producer output, amplification, Goal Multipliers, Pomodoro or offline boosts, spells, monuments, and eligible prestige effects.',
			'Producers retain base output because amplification starts at ×1. Buying five of the latest visible amplifier permanently reveals the next amplifier.',
			'Upgrade cards show every resource cost and unmet requirement. Disabled purchase buttons mean at least one displayed cost, unlock, or maximum-level rule is not satisfied.',
		],
	},
	{
		id: 'fury',
		label: 'Fury & Population',
		title: 'Keep the dragon below Supernova',
		body: [
			'Focus reduces Fury; idle, allowed-app, off-phone, and blocked-app activity raise it at different rates. Late and excess goals add pressure.',
			'Anger Shields absorb Fury and can make the display Calm. Angry and Critical states stop Energy and damage Population; Supernova kills the dragon.',
			'Game modes change Heart scaling, harvest scaling, Fury gain, and the Fury cap. Lock-In pauses production, population, Fury, focus rewards, and goal harvesting.',
		],
	},
	{
		id: 'prestige',
		label: 'Prestige',
		title: 'Trade a run for permanent depth',
		body: [
			'Armageddon unlocks at Milestone 5 and requires 100 saved focus minutes, 100M Energy and 1K Dark Energy each run, plus a living population. It converts the current Energy run into Plasma and applies the selected Apocalypse rules.',
			'At Milestone 8, save 1,000 focus minutes and earn 25K Dark Energy this era, complete two Armageddons and rebuild to 1T Energy after the last reset. It awards Dark Plasma from that run and new Anomalies from all-time Plasma and Quarks.',
			'Always read the reset preview. Transcension clears temporary production, Armageddon progress, active spells, monument fuel, and Heart charge while preserving explicitly permanent currencies and unlock records.',
		],
	},
	{
		id: 'pantheons',
		label: 'Deities',
		title: 'Forge only after the monument answers',
		body: [
			'Olympians require Gaia’s Olympian Pantheon; Titans require Gaia’s Titan Pantheon. A visible card can still be unforgeable until every listed prerequisite is met.',
			'Forging levels and respec refunds use the same cumulative cost rules shown on their buttons. Free first levels do not create refundable currency.',
			'Titanomachy requires its active prerequisites continuously and ends when they fail. Tartarus excludes Kronos from normal Titanomachy participation.',
		],
	},
	{
		id: 'records',
		label: 'Records',
		title: 'Statistics explain the run you actually played',
		body: [
			'Statistics track harvested goals, focus totals and records, surveys, prestige counts, best resource balances, goal distributions, and dragon memorials.',
			'Achievements use purpose-built targets for each statistic and award Shards automatically. Locked secret achievements hide their name, rule, and progress.',
			'Secret Government Logs are ordered by Milestone. The archive shows every declassified file even after its popup has been dismissed.',
		],
	},
	{
		id: 'snackboxes',
		label: 'Snackboxes',
		title: 'Know every spell chance',
		body: [
			'Each listed percentage is the chance for one roll. The Snackbox chooses its roll count, spell size, and then spell type using the disclosed tables.',
			'Hecate uses the separate Hecate odds table and improves access to high rarities. Divine I and Divine II remain Hecate-exclusive.',
			'You can hold three rewarded-ad charges. One returns every three real-time hours, including offline, and a verified ad awards 5 Crimson Shards.',
		],
	},
] as const;

export type TutorialChapter = (typeof TUTORIAL_CHAPTERS)[number]['id'];
