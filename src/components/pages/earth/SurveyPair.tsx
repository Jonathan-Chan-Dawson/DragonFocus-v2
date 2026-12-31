import { InfoTip } from '@/components/ui/InfoTip';
import { formatDecimal } from '@/utils/decimal';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { isHardMode } from '@/data/calculations/formula-resources';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { SurveyArtwork } from '@/components/features/surveys/SurveyArtwork';
import { StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

export function SurveyPair({ review, full = false }: { review: () => void; full?: boolean }) {
	const { checkInStreak, checkOutStreak, drafts, checkInCompleted, checkOutCompleted, checkOutAvailable } = useProductivityStore(state => state.surveys);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const preview = useProductivityStore(state => state.goals.previewSurveyReward);
	const hard = useWorldStore(state => isHardMode(state.optionsStore.gameMode));
	const required = useAppStore(state => state.requireDailyCheckIn) || hard;
	const locked = !checkOutCompleted && required && (!checkInCompleted || !checkOutAvailable);
	const minimal = useMinimalArtwork();
	const scenery = useAppStore(state => state.showScenery) && !minimal;
	return <View style={full ? styles.stack : styles.pair}>
		{(['Check in', 'Check out'] as const).map((label, index) => {
			const morning = index === 0;
			const done = morning ? checkInCompleted : checkOutCompleted;
			const blocked = !morning && locked;
			const status = !blocked && drafts[morning ? 'check-in' : 'check-out'] ? 'Resume draft' : blocked ? 'Check in first' : checkOutCompleted ? (done ? 'Saved · Review' : 'Skipped · Review')
				: done ? 'Saved · Edit' : morning ? 'Pick a priority' : 'Review your day';
			const color = done ? colors.green : blocked ? colors.muted : morning ? colors.gold : '#D7BAFF';
			const streak = morning ? checkInStreak : checkOutStreak;
			const effect = () => {
				const reward = preview(morning ? 'survey-check-in' : 'survey-check-out');
				if (lockIn) return 'Rewards wait until Lock-In ends.';
				if (checkOutCompleted && !done) return 'Skipped today';
				if (!reward || done) return 'Saved today · ' + streak + ' day streak';
				return 'Now · +' + formatDecimal(reward.darkEnergy) + ' Dark Energy · +' + reward.shards + (Number(reward.shards) === 1 ? ' Shard' : ' Shards');
			};
			return <View key={label} style={[styles.card, full && styles.large]}>
				{scenery && <SurveyArtwork morning={morning} card blocked={blocked} />}
				<CuePressable accessibilityRole="button" disabled={blocked}
				accessibilityState={{ disabled: blocked }} accessibilityLabel={label + ', ' + status}
				onPress={checkOutCompleted ? review : () => router.push(morning ? '/check-in-survey' : '/check-out-survey')}
				style={({ pressed }) => [styles.hit, full && styles.fullHit, pressed && styles.pressed]}>
				<View style={styles.row}>
					<ShellIcon name={blocked ? 'lock' : done ? 'check' : morning ? 'sun' : 'moon'} color={color} size={17} />
					<Text style={[styles.label, full && styles.heading, blocked && styles.locked]}>{label}</Text>
				</View>
				<View style={styles.row}>
					<Text style={styles.status}>{status}</Text>
					{!blocked && <ShellIcon name="right" color={color} size={13} />}
				</View>
				{full && <Text style={[styles.streak, { color }]}>{streak} day streak</Text>}
				</CuePressable>
				{full && <View style={styles.info}><InfoTip title={label} effect={effect}
					summary={morning ? 'Choose a priority for Focus. Your streak boosts Solar Panels.' : 'Review completed work and choose a task for tomorrow. Your streak boosts Lunar Panels.'}
					details="Each survey pays once per day. Longer streaks increase rewards. Shards share a daily limit. Mood and notes are optional." /></View>}
				<View style={[styles.progress, { backgroundColor: done ? colors.green : colors.lineStrong }]} />
			</View>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	pair: { flexDirection: 'row', gap: space.sm },
	stack: { gap: 10 },
	hit: { justifyContent: 'center', minHeight: 84, gap: 4, paddingVertical: 12, paddingHorizontal: space.sm },
	fullHit: { minHeight: 122, padding: 16, paddingRight: 56, gap: 3 },
	large: { flex: 0, minHeight: 106 },
	heading: { fontSize: 21 },
	streak: { fontFamily: appFonts.medium, fontSize: 12, marginTop: 4 },
	info: { position: 'absolute', right: 12, top: 12, borderRadius: 24, backgroundColor: '#120B1BD9', padding: 4 },
	card: { flex: 1, backgroundColor: colors.canvasRaised, justifyContent: 'center',
		borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.small, overflow: 'hidden' },
	row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	label: { textShadowColor: colors.canvas, textShadowRadius: 4, fontFamily: appFonts.semibold, color: colors.ink, flexShrink: 1, fontSize: 15 },
	status: { flexShrink: 1, textShadowColor: '#090710', textShadowRadius: 4, fontFamily: appFonts.medium, fontSize: 12, color: '#E4DAEE' },
	locked: { color: colors.muted },
	pressed: { opacity: 0.76 },
	progress: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2 },
});
