export type AchievementMetric =
	| 'checkIn'
	| 'checkOut'
	| 'goals'
	| 'pomodoroSessions'
	| 'pomodoroMinutes'
	| 'longestPomodoroMinutes'
	| 'energy'
	| 'darkEnergy'
	| 'plasma'
	| 'anomaly'
	| 'streak'
	| 'armageddon'
	| 'transcension';

export interface AchievementDefinition {
	id: string;
	title: string;
	description: string;
	metric: AchievementMetric;
	target: number;
	shards: number;
	secret?: boolean;
}

interface AchievementTrack {
	metric: AchievementMetric;
	title: string;
	description: string;
	targets: readonly number[];
	shardScale?: number;
}

const tracks: readonly AchievementTrack[] = [
	{ metric: 'checkIn', title: 'Morning Briefing', description: 'Complete daily check-in surveys.', targets: [1, 3, 7, 14, 30, 60, 100, 250] },
	{ metric: 'checkOut', title: 'Evening Debrief', description: 'Complete daily check-out surveys.', targets: [1, 3, 7, 14, 30, 60, 100, 250] },
	{ metric: 'goals', title: 'Focused Finisher', description: 'Harvest completed goals and rituals.', targets: [1, 5, 10, 25, 50, 100, 250, 1_000] },
	{ metric: 'pomodoroSessions', title: 'Containment Operator', description: 'Complete focus sessions.', targets: [1, 5, 10, 25, 50, 100, 250, 500] },
	{ metric: 'pomodoroMinutes', title: 'Time Keeper', description: 'Accumulate focused minutes.', targets: [1, 30, 60, 300, 1_000, 2_500, 5_000], shardScale: 2 },
	{ metric: 'longestPomodoroMinutes', title: 'Unbroken Focus', description: 'Complete one focus session at least this many minutes long.', targets: [15, 25, 45, 60, 90, 120], shardScale: 2 },
	{ metric: 'energy', title: 'Grid Operator', description: 'Reach a new all-time Energy peak.', targets: [1e3, 1e5, 1e8, 1e12, 1e21, 1e41, 1e86], shardScale: 2 },
	{ metric: 'darkEnergy', title: 'Dark Scholar', description: 'Reach a new Dark Energy peak.', targets: [10, 100, 1e3, 1e4, 1e5, 1e6, 1e8, 1e10], shardScale: 2 },
	{ metric: 'plasma', title: 'Plasma Pioneer', description: 'Reach a new Plasma peak.', targets: [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e8], shardScale: 2 },
	{ metric: 'anomaly', title: 'Anomaly Seeker', description: 'Reach a new Anomaly peak.', targets: [1, 5, 25, 100, 500, 2_500, 1e4, 1e5], shardScale: 3 },
	{ metric: 'streak', title: 'Crimson Rhythm', description: 'Reach a personal-best habit streak.', targets: [1, 3, 7, 14, 30, 60, 100, 180], shardScale: 2 },
	{ metric: 'armageddon', title: 'World Breaker', description: 'Commit Armageddon.', targets: [1, 2, 3, 5, 10, 25, 50], shardScale: 3 },
	{ metric: 'transcension', title: 'Beyond the World', description: 'Complete Transcension.', targets: [1, 2, 3, 5, 10, 25, 50], shardScale: 5 },
];

const targetLabel = (target: number) => target >= 1e6 ? target.toExponential().replace('+', '') : target.toLocaleString();

export const ACHIEVEMENTS: AchievementDefinition[] = tracks
	.flatMap(({ metric, title, description, targets, shardScale = 1 }): AchievementDefinition[] =>
		targets.map((target, index) => ({
			id: `${metric}-${target}`,
			title: `${title} ${index + 1}`,
			description: `${description} Target: ${targetLabel(target)}.`,
			metric,
			target,
			shards: Math.max(1, Math.ceil((index + 1) * shardScale / 2)),
		})),
	)
	.concat([
		{ id: 'secret-unbroken-year', title: 'Unbroken Year', description: 'Maintain a 365-day habit streak.', metric: 'streak', target: 365, shards: 50, secret: true },
		{ id: 'secret-deep-focus', title: 'Deep Focus', description: 'Accumulate 10,000 focused minutes.', metric: 'pomodoroMinutes', target: 10_000, shards: 50, secret: true },
		{ id: 'secret-cosmic-grid', title: 'Cosmic Grid', description: 'Reach 1e100 total Energy.', metric: 'energy', target: 1e100, shards: 50, secret: true },
	]);
