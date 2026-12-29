import type { FocusRecord } from '@/store/store-productivity/focus-history';
import type { GoalArchetype } from '@/types/goals.types';
import { districts } from '@/features/earth/history';

const pillarLines: Record<GoalArchetype, string> = {
	personal: 'You set time aside for yourself. In the ' + districts.personal.name + ', something pale pushed through the soil.',
	scholar: 'I remember your Scholar watch. The ' + districts.scholar.name + ' lit up one square of glass at a time.',
	athlete: 'I watched the snow melt along the ' + districts.athlete.name + '. There were two sets of tracks.',
	entrepreneur: 'Across the river, someone at the ' + districts.entrepreneur.name + ' was drawing a pair of wings.',
	fellowship: 'I remember the light at ' + districts.fellowship.name + '. Someone had set an extra place at the table.',
	balanced: 'The city looked different that day. I could see both banks of the river at once.',
};

export function tapeLength(seconds: number) {
	const whole = seconds > 0 ? Math.max(1, Math.floor(seconds)) : 0;
	if (!whole) return '0 sec';
	const remainder = whole % 60;
	return [whole >= 60 && Math.floor(whole / 60) + ' min', remainder > 0 && remainder + ' sec'].filter(Boolean).join(' ');
}

export function tapeDate(date: string) {
	// The stored day belongs to the player, even after a change of time zone.
	return new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Pick a few distinct moments from the newest-first history. No extra save data. */
export function roostMemories(history: readonly FocusRecord[]) {
	const memories: { record: FocusRecord; line: string }[] = [];
	const seen = new Set<string>();
	for (const [index, record] of history.entries()) {
		if (memories.length === 6) break;
		if (record.mode === 'break' || record.seconds <= 0) continue;
		const recall = (key: string, line: string) => {
			if (seen.has(key)) return false;
			seen.add(key);
			memories.push({ record, line });
			return true;
		};
		const steps = record.completedSteps ?? 0;
		const pillar = record.pillars?.[0];
		const previous = history[index + 1];
		if (steps && recall('steps', steps === 1
			? 'One step checked off. The little click it made carried all the way across the water.'
			: 'You checked off ' + steps + ' steps. I cut a notch for each one in the beam above your cot.')) continue;
		if (previous && previous.date === record.date && previous.mode !== 'break' &&
			recall('pair', 'Two watches on the same day. I remember the second light coming on beside the first.')) continue;
		if (record.mode === 'wall' && recall('wall', 'You sat facing a wall. On my side of it, I sat facing you.')) continue;
		if (pillar && pillarLines[pillar] && recall(pillar, pillarLines[pillar])) continue;
		if (record.seconds >= 3600 && recall('hour', 'A whole hour went by. I watched the shadow of the tower cross the river.')) continue;
		if (record.seconds < 60 && recall('short', 'Less than a minute. Long enough to see our reflections in the glass.')) continue;
		if (record.mode === 'stopwatch' && recall('stopwatch', 'You let the clock count up. I like a watch with no appointed end.')) continue;
		if (record.mode === 'pomodoro' && recall('pomodoro', 'When your Pomodoro ended, the station clock kept ticking. They took its hands off years ago.')) continue;
		recall('watch', 'I remember how quiet the room got when you began. Even the pipes stopped rattling.');
	}
	return memories;
}

// A separate channel on the Ministry meter. The later tapes follow the reports
// about the furnace and the foundry, and never disclose them ahead of clearance.
const tapes = [
	{ milestone: 0.75, title: 'A fourth chair', body: 'Mara here. Three masks, three keys. I dragged out a fourth chair to see what they’d do. They pulled it up to the meter.' },
	{ milestone: 0.75, title: 'Carbon paper', body: 'I slipped carbon paper under the duty roster. Three people signed in. A fourth name came through backwards, in your handwriting.' },
	{ milestone: 0.75, title: 'The relief', body: 'I sat in the fourth chair. For the length of your watch I could see this room through your eyes. You were looking straight at me.' },
	{ milestone: 4, title: 'The voice in the grate', body: 'Mum used to knock three times when she brought me bread on nights. I asked who taught her. “You did,” she said. “From the other chair.”' },
	{ milestone: 14, title: 'A bell without a tongue', body: 'The smith gave me the bell. I swung it hard enough to crack the handle. Across the river, someone knocked three times on a shop door.' },
	{ milestone: 20, title: 'Change of shift', body: 'Look up, Agent. The empty chair is in the window of the last house on that street of stars. I’m going to sit with whoever comes through.' },
] as const;

export function nightShiftTapes(history: readonly FocusRecord[], milestone: number) {
	const available = tapes.filter(tape => tape.milestone <= milestone);
	const sessions = history.filter(record => record.mode !== 'break' && record.seconds > 0);
	const unlocked = available.slice(0, sessions.length);
	return {
		// Play the reels in order against the most recent watches still on file.
		reels: unlocked.map((tape, index) => ({ ...tape, record: sessions[unlocked.length - 1 - index]! })),
		next: unlocked.length < available.length ? 'Save another focus session for the next tape.'
			: unlocked.length < tapes.length ? 'Next tape at Milestone ' + tapes[unlocked.length]!.milestone + '.' : undefined,
	};
}
