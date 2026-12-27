import type { Goal, GoalArchetype } from '@/types/goals.types';
import type { focusWeek } from './week';

// Balanced is derived from the other five in production. It is never a sixth time bucket.
export const pillars = [
	{ id: 'personal', name: 'Personal', icon: 'sun', tint: '#FFCA75' },
	{ id: 'scholar', name: 'Scholar', icon: 'book', tint: '#87C5FF' },
	{ id: 'athlete', name: 'Athlete', icon: 'fire', tint: '#FF9097' },
	{ id: 'entrepreneur', name: 'Entrepreneur', icon: 'growth', tint: '#82E3BF' },
	{ id: 'fellowship', name: 'Fellowship', icon: 'people', tint: '#CFACFF' },
] as const;

export function reviewPillars(days: ReturnType<typeof focusWeek>, goals: Goal[]) {
	const rows = pillars.map(pillar => ({ ...pillar, seconds: 0, completed: 0 }));
	const byGoal = new Map(goals.map(goal => [goal.id, goal.archetype]));
	const find = (id?: GoalArchetype) => rows.find(row => row.id === id);
	let unassigned = 0;
	let shared = false;
	for (const day of days) {
		unassigned += day.priorSeconds;
		for (const goal of day.finished) {
			const row = find(goal.archetype);
			if (row) row.completed++;
		}
		for (const session of day.sessions) {
			// Older saves only knew goal IDs. Unresolvable time stays in the total.
			const links = session.pillars ?? session.goalIds.map(id => byGoal.get(id));
			if (!links.length) {
				unassigned += session.seconds;
				continue;
			}
			if (new Set(links).size > 1) shared = true;
			const share = session.seconds / links.length;
			for (const id of links) {
				const row = find(id);
				if (row) row.seconds += share;
				else unassigned += share;
			}
		}
	}
	return { rows, unassigned, shared };
}
