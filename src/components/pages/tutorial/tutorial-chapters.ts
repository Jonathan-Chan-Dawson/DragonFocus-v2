import type { ShellIconName } from '@/components/app-shell/ShellIcon';

type Chapter = {
	id: string;
	icon: ShellIconName;
	label: string;
	title: string;
	steps: readonly (readonly [string, string])[];
	detail?: readonly [string, string];
};

export const TUTORIAL_CHAPTERS: readonly Chapter[] = [
	{
		id: 'start', icon: 'sun', label: 'First steps', title: 'Your first 50 Energy',
		steps: [
			['Pick one task', 'Choose a priority at check-in beneath Earth or go straight to Focus. Switch to a one-page survey in Settings → Surveys.'],
			['Focus for five minutes', 'Start a timer and save your time. Each full minute earns 10 Energy until you reach 50.'],
			['Build a Solar Panel', 'Check in, then open Production in the Lair. Spend 10 Energy on a panel and focus again to power it.'],
		],
		detail: ['When does my dragon hatch?', 'The egg hatches after 25 minutes of active play. You can already tap the egg in the Nexus for Energy.'],
	},
	{
		id: 'goals', icon: 'tasks', label: 'Tasks & habits', title: 'Plan a small win',
		steps: [
			['Choose a rhythm', 'In Goals, use a task for a one-time job or a habit for something you repeat.'],
			['Break it down', 'Add a checklist. Finish each step before marking the goal done. Habit steps reset each time it repeats.'],
			['Collect your reward', 'In Goals, open Completed. Undo a mistake here or collect your XP and any Dark Energy you earned.'],
		],
		detail: ['Why was a reward skipped?', 'Only the first three goals finished within 15 minutes of creation each day earn rewards. Later quick completions still count in your history. Lock-In pauses harvesting.'],
	},
	{
		id: 'focus', icon: 'timer', label: 'Focus timers', title: 'Choose a timer',
		steps: [
			['Set a finish line', 'Use a Pomodoro or countdown for a fixed session. Both let the Heart reach full charge.'],
			['Work at your own pace', 'Use the stopwatch or quiet focus for an open session. Both aim for half charge.'],
			['Step away', 'Hide keeps time running. Pause stops it. Save before leaving, and add a note to remind yourself where to resume a task.'],
		],
		detail: ['When do boosts start?', 'Buy boosts in the Lair under Upgrades. Select them before starting. They kick in at 30 seconds, Dual at 15 minutes with two selected and Trio at 30 minutes with three.'],
	},
	{
		id: 'pillars', icon: 'book', label: 'Pillars', title: 'Where did your week go?',
		steps: [
			['Give the work a home', 'Reading lights the Star library if you choose Scholar. A call under Fellowship lights Lantern quay. Linked tasks share time equally.'],
			['Stay on track', 'Use Capture during focus to save a new thought in Goals without switching tasks.'],
			['Visit a district', 'Open Week & pillars. Tap a pillar to plan work, or open Earth through time to see which districts you’ve lit.'],
		],
	},
	{
		id: 'modes', icon: 'sliders', label: 'Game modes', title: 'Choose your commitment',
		steps: [
			['Change the pace', 'Open Modes in Settings. Normal and Invincible open at M1. Hard and Lock-In open at M2. Hard+ opens at M3.'],
			['Check in and out', 'Hard and Hard+ need both surveys to open the Lair. Hard+ only lets you switch to Lock-In and back until your dragon dies.'],
			['Set an end date', 'A standard timer can be stopped. A Nuclear timer locks the mode for up to seven days. Lock-In with a Nuclear timer is Lock-In+.'],
		],
		detail: ['Where do I return?', 'Timers return you to Normal or to Hard+ if committed. Ending a Nuclear timer early requires losing your dragon.'],
	},
	{
		id: 'heart', icon: 'heart', label: 'Crimson Heart', title: 'Power your buildings',
		steps: [
			['Give it five seconds', 'The Heart takes a moment to respond. It then gains 0.5 charge per second toward its target.'],
			['Watch the pulse', 'At 20 charge your buildings run 20 ticks each second. At zero they rest.'],
			['Take a break', 'During the first five minutes of a break, the target is half charge. Idle charge drops by 5 per second above its target.'],
		],
		detail: ['Why is production paused?', 'Check Fury and your game mode. An angry dragon, a blocked activity or Lock-In can stop Energy even with a charged Heart.'],
	},
	{
		id: 'production', icon: 'forge', label: 'Buildings & Amplifiers', title: 'Make a purchase count',
		steps: [
			['Compare your buildings', 'Production shows how much each producer contributes. Check-ins strengthen Solar Panels. Wind Turbines double their output during a Pomodoro.'],
			['Aim for the next bonus', 'Every 25 levels doubles that producer. At level 500, two bonuses stack for ×10.'],
			['Boost the whole fleet', 'Amplifiers open at 1,000 lifetime Energy. Buy five of one kind to reveal the next. Selling returns half the price.'],
		],
		detail: ['How do Amplifiers stack?', 'Your multiplier starts at ×1. Ten basic Amplifiers add 1 for a total of ×2. Each kind triples its contribution at level 100 and every 25 levels after that. At level 500 the bonus is ×150.'],
	},
	{
		id: 'milestones', icon: 'growth', label: 'Milestones', title: 'Follow the gold bar',
		steps: [
			['Spend freely', 'Milestones count every Energy you earn. Buying a building never moves the bar backward.'],
			['Find the next unlock', 'The Nexus shows your next reward. Reach 50 for Production, 200 for Dark Energy and 500 for the offline hoard in Focus.'],
			['Keep the Shards', 'Energy keeps growing while your dragon matures. M2 opens at hatching. Check the next age and Energy targets in the Nexus.'],
		],
		detail: ['Why does the bar move unevenly?', 'The bar tracks both lifetime Energy and dragon age. Your dragon keeps growing while you focus. Every milestone pays Shards once.'],
	},
	{
		id: 'fury', icon: 'shield', label: 'Fury & Population', title: 'Calm your dragon',
		steps: [
			['Check the warning', 'In Command Center, scroll past Earth upgrades to Dragon’s Fury. Focus lowers Fury. Dragon taps and missed goals can raise it.'],
			['Protect the city', 'Shields absorb Fury. Without them, Angry stops Energy and costs lives. Critical doubles that loss.'],
			['Return to the Nexus', 'Supernova or a lost population can kill your dragon. Bury it, then call it back with Fury cleared.'],
		],
		detail: ['What changes in Lock-In?', 'Lock-In pauses Fury, production and population. Your goals and timer stay available. Harvest eligible goals at ×4 after you leave.'],
	},
	{
		id: 'records', icon: 'book', label: 'Archives', title: 'Revisit your progress',
		steps: [
			['Check your records', 'At Milestone 1, open Records in Archives for focus totals, personal bests and achievements.'],
			['Read the reports', 'Secrets keeps each government file. A report opens at every milestone through 15, then every ten from 20 to 100.'],
			['Look back on a day', 'At Milestone 1, Journal brings your surveys, moods and journal entries together by date.'],
		],
	},
	{
		id: 'snackboxes', icon: 'backpack', label: 'Spells & Snackboxes', title: 'Choose your reward',
		steps: [
			['Visit the Market', 'At Milestone 3, open the Market in Archives. Bundles show exactly what you’ll get. Snackboxes give random spells.'],
			['Read the odds', 'Each roll picks a size, then a spell type. Summon Hecate for a chance at Divine I and II.'],
		],
	},
	{
		id: 'prestige', icon: 'crown', label: 'Prestige', title: 'Before you reset',
		steps: [
			['Armageddon · Milestone 5', 'Earn 100M Energy and 1K Dark Energy in one run. With people still alive, end the run for Plasma.'],
			['Transcension · Milestone 8', 'Earn 25K Dark Energy this era, finish two Armageddons and rebuild to 1T Energy.'],
			['Check the preview', 'Transcension trades the era for Dark Plasma and Anomalies. Check what you keep before you confirm.'],
		],
		detail: ['What does Transcension clear?', 'Temporary production, Armageddon progress, active spells, shrine fuel and Heart charge reset. Your lifetime milestones stay unlocked.'],
	},
	{
		id: 'pantheons', icon: 'temple', label: 'Olympians & Titans', title: 'Gather a Pantheon',
		steps: [
			['Raise a monument', 'Build Gaia’s Olympian Pantheon to summon Olympians. The Titan Pantheon opens the way to Titans.'],
			['Power the Fuser', 'Each different member you summon doubles the Fuser’s base output. Five members give ×32.'],
			['Start Titanomachy', 'Awaken Chaos and keep Zeus and Kronos active together. Sending Kronos to Tartarus ends the battle.'],
		],
	},
];
