import type { Goal } from '@/types/goals.types';
import { plannerSection, plannerSections, rankGoals } from './planner';

const sections = ['Up first', ...plannerSections] as const;
export type FieldSection = typeof sections[number];

export function groupGoals(goals: Goal[], pins: string[], priority: string | undefined, now: Date) {
	const groups = new Map<FieldSection, Goal[]>(sections.map(section => [section, []]));
	for (const goal of rankGoals(goals, pins, now)) {
		const selected = goal.id === priority;
		const available = goal.type !== 'habit' || !goal.scheduledFor;
		const section = available && (selected || pins.includes(goal.id)) ? 'Up first' : plannerSection(goal, now);
		const group = groups.get(section)!;
		if (selected && available) group.unshift(goal);
		else group.push(goal);
	}
	return [...groups].filter(([, items]) => items.length);
}
