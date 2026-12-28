import { type GoalMultiplierArchetype } from '@/types/goal-multiplier.types';

export const GOAL_ARCHETYPE_COPY: Record<GoalMultiplierArchetype, { name: string; categories: string }> = {
	personal: { name: 'Personal', categories: 'Personal · Mental Health · Fun · Custom' },
	scholar: { name: "Scholar's", categories: 'Intellectual · Educational' },
	athlete: { name: "Athlete's", categories: 'Health · Fitness · Diet' },
	entrepreneur: { name: "Entrepreneur's", categories: 'Financial · Career' },
	fellowship: { name: "Fellowship's", categories: 'Family · Relationships · Community · Spiritual' },
	balanced: { name: 'Balanced', categories: 'Minimum progress across all five normal archetypes' },
};
