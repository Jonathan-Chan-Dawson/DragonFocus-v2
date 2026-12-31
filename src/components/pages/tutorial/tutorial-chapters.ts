import { WORLD_CONSTANTS } from '@/constants/world.constants';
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
			['Enter the Lair', 'Tap the egg for Energy. You can also start a timer from Earth.'],
			['Focus for five minutes', 'Start a timer and save your time. Each full minute earns 10 Energy until you reach 50.'],
			['Build a Solar Panel', 'Open Lair → Production → Producers. Spend 10 Energy on a panel. Focus again and watch its Energy per second rise.'],
		],
		detail: ['When does my dragon hatch?', 'At 25 minutes of dragon age. Age boosts speed up growth. Name your dragon at Great Wyrm (365 days) in the Nexus.'],
	},
	{
		id: 'surveys', icon: 'check', label: 'Daily surveys', title: 'Bookend your day',
		steps: [
			['Check in', 'Choose a task and start focus right from check-in. Your streak strengthens Solar Panels. Close a draft to resume it before midnight.'],
			['Check out', 'Carry an unfinished task into tomorrow without moving its due date. Your streak powers Lunar Panels. Notes live in Archives → Journal.'],
			['Make it shorter', 'In Settings → Daily surveys, turn off prompts or move them with the arrows. Choose Guided steps or One page.'],
		],
		detail: ['Can I add a feeling?', 'In Settings → Mood palette, name a feeling, pick its icon and add it. Pin up to five to the first row. Tap a selected mood again to clear it.'],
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
		id: 'offline', icon: 'moon', label: 'Hoard’s Cave', title: 'Plan time away',
		steps: [
			['Find your hoard', 'At 500 lifetime Energy, open Earth → Focus → Hoard’s Cave. Check the stored time and weekly spell progress.'],
			['Choose offline boosts', 'Look for an open slot before selecting a boost. Your offline choices are separate from the boosts you start with a timer.'],
			['Compare your return', 'Note your Energy before you leave. When you return, check your Heart upgrades if offline production seems low.'],
		],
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
			['Take a break', 'During the first five minutes of a break, the target is half charge. Idle charge drops by ' + WORLD_CONSTANTS.crimsonHeartDischargeRatePerSecond + ' per second above its target.'],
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
		id: 'upgrades', icon: 'growth', label: 'Type I & II', title: 'Pick the next upgrade',
		steps: [
			['Type I · core', 'At M2 open Lair → Upgrades. Each core level gives ×1.25 production and ×1.1 durability. Paid levels need only Energy after Armageddon.'],
			['Type II · special', 'This improves one statistic. Every tenth level doubles its bonus. With a 30-day streak, one Solar Panel goes from 301 to 661 at level 10.'],
			['Check the requirement', 'Own one Panel or Turbine to start. Later buildings need 25 owned for Type I and 100 for Type II. Type II lasts until Transcension.'],
		],
		detail: ['Which one first?', 'Check the producer’s share. A core upgrade on a building supplying 80% of output adds about 20% to the fleet if everything else stays fixed.'],
	},
	{
		id: 'links', icon: 'tasks', label: 'Goal multipliers', title: 'Connect work to Energy',
		steps: [
			['Choose a pillar', 'Complete goals in a category you care about. Collect the rewards so the XP counts.'],
			['Open Production → Goals', 'At M3, check each category’s requirements. Link a multiplier with Dark Energy to improve production.'],
			['See the difference', 'Open Production details. Compare Linked goals with Amplifiers to see how the two factors work together.'],
		],
	},
	{
		id: 'milestones', icon: 'growth', label: 'Milestones', title: 'Follow the gold bar',
		steps: [
			['Spend freely', 'Milestones count every Energy you earn. Buying a building never moves the bar backward.'],
			['Find the next unlock', 'The Nexus shows your next reward. 50 Energy opens Production, 200 opens Dark Energy and 500 opens Hoard’s Cave.'],
			['Read the level', 'The first milestones are 0.25, 0.5 and 0.75. Reach 1,000 lifetime Energy for Milestone 1. There’s no age requirement.'],
		],
		detail: ['Why does the bar move unevenly?', 'The first bar counts Energy directly. Later bars track how much your lifetime Energy has multiplied. Spending never sets you back. Each milestone pays Shards once.'],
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
		id: 'special', icon: 'energy', label: 'Special production', title: 'Follow the resource chain',
		steps: [
			['Start at M5', 'Open Lair → Production → Special. Generation lists machines that produce resources beyond Energy.'],
			['Check the source', 'The Dark Generator uses Dark Energy earned this era outside generation. Its own rewards do not feed back into the calculation.'],
			['Compare costs', 'Check the Incinerator for fuel and the Convertor for resource exchanges. Keep enough currency for your next upgrade.'],
		],
	},
	{
		id: 'prestige', icon: 'crown', label: 'Prestige', title: 'Before you reset',
		steps: [
			['Armageddon · Milestone 5', 'Earn 100M Energy and 1K Dark Energy in one run. With people still alive, end the run for Plasma.'],
			['Apocalypse types', 'Unlocked pairs multiply Plasma using Goal Power. Roulette draws one doubled outcome. Shadow trades Dark Energy. Population caps your payout.'],
			['Transcension · Milestone 8', 'Earn 25K Dark Energy this era, finish two Armageddons and rebuild to 1T Energy. Reset for Dark Plasma and Anomalies.'],
		],
		detail: ['What does Transcension clear?', 'Energy, Dark Energy, Plasma and purchased Apocalypse levels reset. Keep your unlocked types, goal XP and Dark Plasma. Buy the goal production upgrades again each era.'],
	},
	{
		id: 'respec', icon: 'scales', label: 'Respec', title: 'Change one investment',
		steps: [
			['Pick a system', 'Open Lair → Prestige → Respec. Choose the part of your build you want to redo. Read the cost and refund before confirming.'],
			['Check what goes away', 'An Amplifier respec removes the Amplifiers and their gilds. A shrine respec also empties its fuel.'],
			['Reinvest', 'Compare production before and after rebuilding. Selling a single building instead returns half its purchase price.'],
		],
	},
	{
		id: 'pantheons', icon: 'temple', label: 'Olympians & Titans', title: 'Gather a Pantheon',
		steps: [
			['Raise a monument', 'Build Gaia’s Olympian Pantheon to summon Olympians. The Titan Pantheon opens the way to Titans.'],
			['Power the Fuser', 'Each different member you summon doubles the Fuser’s base output. Five members give ×32.'],
			['Start Titanomachy', 'Awaken Chaos and keep Zeus and Kronos active together. Sending Kronos to Tartarus ends the battle.'],
		],
	},
	{
		id: 'resonance', icon: 'temple', label: 'Fuser & Resonance', title: 'Count distinct gods',
		steps: [
			['Build the Fuser', 'Unlock the Titan Pantheon. The Deity-Powered Fuser costs 50 Shards to unlock and starts at 10 quadrillion Energy.'],
			['Summon someone new', 'Apollo doubles Solar output, Artemis doubles Lunar and Zeus doubles Lightning Rods. More levels do not repeat these specific bonuses.'],
			['Buy Pantheon Resonance Field', 'With 100 Fusers, open Type II. Five distinct members give ×32 per upgrade. Prices begin at 50M Dark Energy and rise 20% per level.'],
		],
		detail: ['What happens at level 10?', 'The Fuser gains a separate ×2 to output. With five members, going from level 9 to 10 gives ×32 from Resonance and ×2 from the milestone, or ×64 together.'],
	},
	{
		id: 'evolution', icon: 'growth', label: 'Quantum & Evolution', title: 'Grow a machine into a dragon',
		steps: [
			['Signal Chaos', 'In Upgrades → Evolution, spend Plasma and Quarks on Quantum Growth. The first growth forms an egg. Each growth doubles output.'],
			['Awaken Chaos', 'Every five growths unlock another Evolution Serum. Spend Dark Plasma and Quarks for ×5 output per evolution.'],
			['Unleash Chaos', 'After five evolutions you can transform this producer. Your first Metamorphosis costs 1,000 Anomalies. Each later one costs ten times as much.'],
		],
	},
	{
		id: 'metamorphosis', icon: 'crown', label: 'Metamorphosis', title: 'Power the whole fleet',
		steps: [
			['Choose carefully', 'The transformed family gets ×100 output, damage immunity and ×25 instead of ×5 for every evolution.'],
			['Check the global bonus', 'With a 30-day streak, 10 transformed Solar Panels give all producers ×4. Different families multiply together. Type II stays separate.'],
			['Rebuild after Transcension', 'The transformation stays. Buy buildings again to restore their global bonus. Growth and evolution levels reset.'],
		],
	},
	{
		id: 'tools', icon: 'settings', label: 'Settings & sound', title: 'Set up a quieter session',
		steps: [
			['Simplify the screen', 'Open Settings → Appearance to hide sprites, switch off scenery or change the resource panel layout.'],
			['Check alerts', 'Use Sound & alerts for music and effects. Test a short timer on your device before relying on background alerts.'],
			['Protect your data', 'Device & data changes the update rate without changing rewards. Reset everything permanently removes local data, including your goals.'],
		],
	},
];
