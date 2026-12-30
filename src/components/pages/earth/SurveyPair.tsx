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

export function SurveyPair({ review }: { review: () => void }) {
	const { drafts, checkInCompleted, checkOutCompleted, checkOutAvailable } = useProductivityStore(state => state.surveys);
	const hard = useWorldStore(state => isHardMode(state.optionsStore.gameMode));
	const required = useAppStore(state => state.requireDailyCheckIn) || hard;
	const locked = !checkOutCompleted && required && (!checkInCompleted || !checkOutAvailable);
	const minimal = useMinimalArtwork();
	const scenery = useAppStore(state => state.showScenery) && !minimal;
	return <View style={styles.pair}>
		{(['Check in', 'Check out'] as const).map((label, index) => {
			const morning = index === 0;
			const done = morning ? checkInCompleted : checkOutCompleted;
			const blocked = !morning && locked;
			const status = !blocked && drafts[morning ? 'check-in' : 'check-out'] ? 'Resume draft' : blocked ? 'Check in first' : checkOutCompleted ? (done ? 'Saved · Review' : 'Skipped · Review')
				: done ? 'Saved · Edit' : morning ? 'Pick a priority' : 'Review your day';
			const color = done ? colors.green : blocked ? colors.muted : morning ? colors.gold : '#D7BAFF';
			return <CuePressable key={label} accessibilityRole="button" disabled={blocked}
				accessibilityState={{ disabled: blocked }} accessibilityLabel={label + ', ' + status}
				onPress={checkOutCompleted ? review : () => router.push(morning ? '/check-in-survey' : '/check-out-survey')}
				style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
				{scenery && <SurveyArtwork morning={morning} card blocked={blocked} />}
				<View style={styles.row}>
					<ShellIcon name={blocked ? 'lock' : done ? 'check' : morning ? 'sun' : 'moon'} color={color} size={17} />
					<Text style={[styles.label, blocked && styles.locked]}>{label}</Text>
				</View>
				<Text style={styles.status}>{status}</Text>
				<View style={[styles.progress, { backgroundColor: done ? colors.green : colors.lineStrong }]} />
			</CuePressable>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	pair: { flexDirection: 'row', gap: space.sm },
	card: { flex: 1, paddingVertical: 12, paddingHorizontal: space.sm, backgroundColor: colors.canvasRaised, justifyContent: 'center',
		borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.small, overflow: 'hidden' },
	row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
	label: { fontFamily: appFonts.semibold, color: colors.ink, flexShrink: 1, fontSize: 15 },
	status: { textShadowColor: '#090710', textShadowRadius: 4, fontFamily: appFonts.medium, fontSize: 12, color: '#E4DAEE' },
	locked: { color: colors.muted },
	pressed: { opacity: 0.76 },
	progress: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2 },
});
