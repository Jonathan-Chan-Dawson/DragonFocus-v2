import { specialCoefficient } from '@/data/calculations/producer-bonuses';
import { activeStreakCount } from '@/store/store-online-progress/online-progress.formulas';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useStatsStore } from '@/store/useStatsStore';
import type { ProducerDefinition } from '@/types/production.types';
import { formatDecimal } from '@/utils/decimal';

/** Show the additive term before quantity bonuses, evolution and global multipliers. */
export function producerActivity(item: ProducerDefinition, upgrade: number) {
	const { surveys, pomodoro } = useProductivityStore.getState();
	const stats = useStatsStore.getState();
	const perPoint = specialCoefficient(item, upgrade);
	const label = (source: string, value: number) => source + ' ' + formatDecimal(value, 0) + ' · +' + formatDecimal(perPoint.times(value)) + ' base Energy each';
	switch (item.statistic) {
		case 'check-in-streak': return label('Check-in streak', surveys.checkInStreak);
		case 'check-out-streak': return label('Check-out streak', surveys.checkOutStreak);
		case 'pomodoro-habit-streak': return label('Focus streak', pomodoro.pomodoroHabitStreak);
		case 'active-streaks': return label('Habit streak days', activeStreakCount());
		case 'completed-goals': return label('Goals collected', stats.totalGoalsCompleted);
		case 'pomodoro-session-seconds': return label('Session seconds', pomodoro.elapsedSeconds);
		case 'pomodoro-seconds': return label('Saved seconds', stats.pomodoroSeconds);
	}
}
