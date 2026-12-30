import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { worldMilestone } from '@/data/world-data/milestones';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { EarthDestination } from './earth-tabs';
import { focusTime } from './living/week';

const { colors, radius, space } = dragonTheme;

export function DailySheet({ open, close, seconds, available, pending }: {
	open: (tab: EarthDestination) => void; close: () => void; seconds: number; available: number; pending: number;
}) {
	const survey = useProductivityStore(state => state.surveys);
	const running = useProductivityStore(state => state.pomodoro.status !== 'idle');
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const milestone = useWorldStore(state => state.dragonStore.dragonSpawned ? worldMilestone(state) : 0);
	const checkInRequired = useAppStore(state => state.requireDailyCheckIn);
	const checkOutRequired = useAppStore(state => state.requireDailyCheckOut);
	const insets = useSafeAreaInsets();
	const reduced = useReducedMotion();
	const hard = mode === 'hard' || mode === 'hard-plus';
	const lockedIn = mode === 'lock-in';
	const checkedIn = survey.checkInCompleted;
	const done = survey.checkOutCompleted;
	const lairHint = hard && !(done && checkedIn) ? 'Both surveys required'
		: checkInRequired && !checkedIn ? 'Check in to enter' : checkOutRequired && !done ? 'Check out to enter' : 'Visit the Nexus';
	const visit = (action: () => void) => {
		close();
		action();
	};
	const link = (icon: ShellIconName, label: string, detail: string, action: () => void) =>
		<CuePressable accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => visit(action)}>
			<ShellIcon name={icon} color={colors.gold} size={20} />
			<View style={styles.copy}>
				<Text style={styles.label}>{label}</Text>
				<Text style={uiStyles.muted}>{detail}</Text>
			</View>
			<ShellIcon name="right" color={colors.muted} size={16} />
		</CuePressable>;
	return <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
		<View style={styles.scrim}>
			<CuePressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
			<View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
				<SectionTitle title={done ? 'Day complete' : checkedIn ? 'Daily check-out' : 'Daily check-in'}
					detail={done ? 'Your reflections are saved.' : hard ? 'Complete both surveys to open the Lair.' : checkedIn ? 'Review your focus time and finished goals.' : 'Pick one priority or just check in.'}
					action={<CuePressable accessibilityRole="button" accessibilityLabel="Close daily overview" onPress={close} style={styles.close}>
						<ShellIcon name="close" color={colors.ink} />
					</CuePressable>} />
				<ScrollView>
					<View style={styles.actions}>
						{done && [survey.activeSession.checkIn, survey.activeSession.checkOut].map((entry, index) => entry && <View key={index}>
							<Text style={styles.label}>{index ? 'Check-out' : 'Check-in'}{entry.mood ? ' · ' + entry.mood : ''}</Text>
							{!!entry.reflection && <Text style={uiStyles.body}>{entry.reflection}</Text>}
						</View>)}
						<ActionButton tone={done ? 'quiet' : 'primary'} label={done ?  'Check in again' : checkedIn ? 'Check out' : 'Check in'}
							onPress={() => visit(() => router.push(!done && checkedIn ? '/check-out-survey' : '/check-in-survey'))} />
						{!done && !hard && !checkedIn && !checkInRequired && link('moon', 'Check out', 'Reflect without a check-in', () => router.push('/check-out-survey'))}
						{!done && checkedIn && link('sun', 'Edit check-in', 'Change your priority, mood or note', () => router.push('/check-in-survey'))}
						{link('book', 'Survey history', 'Review check-ins and check-outs', () => router.setParams({ tab: 'active', filter: 'surveys' }))}
						{link('tasks', 'Goals', available + ' available today', () => open('active'))}
						{link('timer', running ? 'Return to session' : 'Focus', focusTime(seconds) + ' focused today', () => running ? router.navigate('/focus-session') : open('focus'))}
						{pending > 0 && link('check', 'Completed goals', pending + ' to review', () => open('finished'))}
						{!lockedIn && link('lair', 'Dragon’s Lair', lairHint, () => router.navigate('/(_tabs)/lair?tab=nexus'))}
						{!lockedIn && milestone >= 1 && link('scrolls', 'Archives', 'Records and statistics', () => router.navigate('/(_tabs)/archives?tab=records'))}
					</View>
				</ScrollView>
			</View>
		</View>
	</Modal>;
}

const styles = StyleSheet.create({
	scrim: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: '#050308D9' },
	sheet: { width: '100%', maxWidth: 560, maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: radius.large, borderTopRightRadius: radius.large, padding: space.lg, gap: space.md },
	close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
	actions: { gap: space.sm },
	row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.sm, borderTopWidth: 1, borderColor: colors.line },
	pressed: { opacity: 0.7 },
	copy: { flex: 1 },
	label: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 15 },
});
