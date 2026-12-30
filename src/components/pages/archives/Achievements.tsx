import { InfoTip } from '@/components/ui/InfoTip';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { Card, EmptyState, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { ACHIEVEMENTS, type AchievementDefinition } from '@/data/statistics-data/achievements';
import { useStatsStore } from '@/store/useStatsStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { styles } from './archives.styles';

const { colors } = dragonTheme;
const filters = ['All', 'Earned', 'Locked'] as const;
type Filter = (typeof filters)[number];

// Secret targets must never appear as the next tier of an ordinary track.
const tracks = new Map<string, AchievementDefinition[]>();
for (const item of ACHIEVEMENTS) {
	const key = item.secret ? item.id : item.metric;
	const track = tracks.get(key) ?? [];
	track.push(item);
	tracks.set(key, track);
}

const reward = (item: AchievementDefinition) => `+${item.shards} ${item.shards === 1 ? 'Shard' : 'Shards'}`;

export function Achievements() {
	const [filter, setFilter] = useState<Filter>('All');
	const unlocked = new Set(useStatsStore(state => state.unlockedAchievementIds));
	const counts = { All: ACHIEVEMENTS.length, Earned: unlocked.size, Locked: ACHIEVEMENTS.length - unlocked.size };
	return (
		<>
			<Card accent="gold">
				<SectionTitle title={`${counts.Earned} of ${counts.All} achievements earned`} detail="Shards are awarded automatically." />
				<ProgressBar value={counts.Earned} max={counts.All} color={colors.gold} />
				<View style={styles.filters}>
					{filters.map(option => (
						<CuePressable key={option} cue="select" accessibilityRole="button" accessibilityState={{ selected: filter === option }}
							onPress={() => setFilter(option)} style={[styles.filter, filter === option && styles.filterSelected]}>
							<Text style={[styles.filterLabel, filter === option && styles.gold]}>{option} {counts[option]}</Text>
						</CuePressable>
					))}
				</View>
			</Card>
			{counts[filter] ?
				<View style={styles.achievementList}>
					{Array.from(tracks, ([key, track]) => {
						const items = track.filter(item => filter === 'All' || unlocked.has(item.id) === (filter === 'Earned'));
						if (!items.length) return null;
						const next = items.find(item => !unlocked.has(item.id));
						if (next?.secret) return (
							<View key={key} style={[styles.achievement, uiStyles.row]}>
								<InfoTip plain title="Secret achievement" summary="Its name, requirement and reward appear when you earn it."><ShellIcon name="lock" color={colors.muted} size={16} /></InfoTip>
								<Text style={[uiStyles.muted, { flex: 1 }]}>Secret achievement · Revealed when earned</Text>
							</View>
						);
						return <Track key={key} items={items} unlocked={unlocked} next={next} />;
					})}
				</View>
			: <EmptyState icon="trophy" title={filter === 'Locked' ? 'All achievements earned' : 'No achievements earned yet'} description="Choose All to see every achievement." />}
		</>
	);
}

function Track({ items, unlocked, next }: { items: AchievementDefinition[]; unlocked: Set<string>; next?: AchievementDefinition }) {
	const [expanded, setExpanded] = useState(false);
	const focus = next ?? items[items.length - 1];
	// Select a capped primitive so unrelated resource ticks and completed tiers don't redraw.
	const progress = useStatsStore(state => next ? decimal(state.metricValue(next.metric)).min(next.target).toNumber() : focus.target);
	const status = next ? `${formatDecimal(progress)} / ${formatDecimal(next.target)}` : `Earned · ${formatDecimal(focus.target)}`;
	const expandable = items.length > 1;
	const summary = (
		<>
			<View style={uiStyles.row}>
				{expandable ? <ShellIcon name={next ? 'star' : 'trophy'} color={next ? colors.violet : colors.gold} size={17} /> : <InfoTip plain title={focus.title} summary={focus.description} effect={status + " · " + reward(focus)}><ShellIcon name={next ? 'star' : 'trophy'} color={next ? colors.violet : colors.gold} size={17} /></InfoTip>}
				<Text style={styles.achievementTitle}>{focus.title}</Text>
				{expandable && <ShellIcon name={expanded ? 'up' : 'down'} color={colors.muted} size={16} />}
			</View>
			<Text style={uiStyles.muted}>{focus.description}</Text>
			<View style={styles.tier}>
				<Text style={uiStyles.muted}>{status}</Text>
				<Text style={styles.reward}>{reward(focus)}</Text>
			</View>
			{next && <ProgressBar value={progress} max={next.target} color={colors.violet} />}
		</>
	);
	return (
		<View style={styles.achievement}>
			{expandable ?
				<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityHint="Show or hide achievement tiers"
					style={styles.summary} onPress={() => setExpanded(value => !value)}>
					{summary}
				</CuePressable>
			: <View style={styles.summary}>{summary}</View>}
			{expandable && expanded && items.map(item => (
				<View key={item.id} style={[styles.tier, styles.tierDetail]}>
					<Text style={uiStyles.body}>{item.title}</Text>
					<Text style={uiStyles.muted}>{unlocked.has(item.id) ? 'Earned' : 'Target'} · {formatDecimal(item.target)} · {reward(item)}</Text>
				</View>
			))}
		</View>
	);
}
