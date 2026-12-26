import { CuePressable } from '@/components/ui/CuePressable';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { ActionButton, Card, Chip, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { QuickTask } from './QuickTask';
import type { EarthTab } from './earth-tabs';

const { colors, radius, space } = dragonTheme;

export function Today({ open }: { open: (tab: EarthTab) => void }) {
	const [minutes, setMinutes] = useState(25);
	const goals = useProductivityStore(state => state.goals);
	const survey = useProductivityStore(state => state.surveys);
	const timer = useProductivityStore(state => state.pomodoro);
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const openingBonus = useWorldStore(state => state.resourceStore.totalAllTime.energy.lt(50) && state.optionsStore.gameMode !== 'lock-in');
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const active = [...goals.incompleteTasks, ...goals.incompleteHabits];
	const pinned = active.filter(goal => timer.pinnedGoalIds.includes(goal.id));
	const ordered = [...pinned, ...active.filter(goal => !timer.pinnedGoalIds.includes(goal.id))];
	const pending = goals.pendingHarvestIds.length;
	const running = timer.status !== 'idle';
	const today = new Date();
	const seconds = timer.dailyFocusDate === today.toISOString().slice(0, 10) ? timer.dailyFocusedSeconds : 0;
	const checkOut = survey.checkInCompleted && !survey.checkOutCompleted;
	return <>
		<Animated.View entering={FadeIn.duration(320)} style={styles.hero}>
			<View style={styles.landscape}>
				<Scenery />
				<View style={styles.tint} />
				<View style={styles.summary}>
					<Text style={styles.date}>{today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
					<Text style={styles.time}>{seconds > 0 && seconds < 60 ? Math.floor(seconds) + ' sec' : Math.floor(seconds / 60) + ' min'}</Text>
					<Text style={styles.caption}>focused today</Text>
				</View>
				<DragonSprite stage={stage} size={142} />
			</View>
			<View style={styles.launcher}>
				<SectionTitle title={running ? (timer.isPaused ? 'Session paused' : 'Session in progress') : pinned[0]?.title || 'Start a focus session'}
					detail={pinned.length > 1 ? `+${pinned.length - 1} more pinned` : undefined} />
				{!running && <View style={styles.presets}>
					{[5, 15, 25, 45].map(value => (
						<CuePressable cue="select" key={value} accessibilityRole="button" accessibilityState={{ selected: minutes === value }}
							accessibilityLabel={value + ' minutes'} onPress={() => setMinutes(value)}
							style={({ pressed }) => [styles.preset, minutes === value && styles.selected, pressed && styles.pressed]}>
							<Text style={[styles.duration, minutes === value && styles.highlight]}>{value} min</Text>
						</CuePressable>
					))}
				</View>}
				{!running && <ActionButton cue={false} label={`Focus for ${minutes} minutes`} onPress={() => {
					if (timer.startCountdown(minutes)) router.push('/focus-session');
				}} />}
				{openingBonus && <Text style={styles.bonus}>Earn 10 Energy per full minute until you reach 50 lifetime Energy.</Text>}
				<CuePressable accessibilityRole="button" onPress={() => open('focus')} style={styles.link}>
					<Text style={styles.highlight}>Timer modes and boosts  ›</Text>
				</CuePressable>
			</View>
		</Animated.View>
		{pending > 0 && <ActionButton tone="secondary" label={`Review rewards (${pending})`} onPress={() => open('finished')} />}
		<Card>
			<SectionTitle title="Focus list" detail={`${pinned.length} pinned · ${active.length} active`} action={<ActionButton compact tone="quiet" label="Manage" onPress={() => open('active')} />} />
			<QuickTask minutes={minutes} />
			{active.length > 0 && <>
				<Text style={uiStyles.muted}>Tap a goal to pin or unpin it in your timer.</Text>
				<View style={uiStyles.wrap}>{ordered.slice(0, 4).map(goal => <Chip key={goal.id} label={goal.title} selected={pinned.includes(goal)} onPress={() => pinned.includes(goal) ? timer.unpinGoal(goal.id) : timer.pinGoal(goal.id)} />)}
					{active.length > 4 && <Chip label={`+${active.length - 4} more`} onPress={() => open('focus')} />}
				</View>
			</>}
		</Card>
		<Card>
			<SectionTitle title="Daily rituals" detail={survey.checkOutCompleted ? 'Day complete. A new check-in starts another cycle.' : checkOut ? 'Check in complete. Reflect when you finish.' : 'Set an intention and choose your goals.'} />
			<ActionButton tone={checkOut ? 'quiet' : 'secondary'} label={survey.checkOutCompleted ? 'Start a new cycle' : checkOut ? 'Edit check-in' : 'Check in'} onPress={() => router.push('/check-in-survey')} />
			<ActionButton tone={checkOut ? 'secondary' : 'quiet'} disabled={survey.checkOutCompleted || (requireCheckIn && !survey.checkOutAvailable)} label={survey.checkOutCompleted ? 'Checked out' : 'Check out'} onPress={() => router.push('/check-out-survey')} />
		</Card>
		<ActionButton tone="secondary" label="Visit the Lair" onPress={() => router.navigate('/(_tabs)/lair?tab=nexus')} />
	</>;
}

const styles = StyleSheet.create({
	hero: { borderRadius: radius.large, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong },
	landscape: { minHeight: 160, flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, paddingRight: space.xs, backgroundColor: colors.canvasRaised },
	tint: { ...StyleSheet.absoluteFill, backgroundColor: '#180C264F' },
	summary: { flex: 1, paddingVertical: space.md },
	date: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.3, textShadowColor: '#10091F', textShadowRadius: 5 },
	time: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 31, letterSpacing: -1, textShadowColor: '#10091F', textShadowRadius: 8 },
	caption: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 13, textShadowColor: '#10091F', textShadowRadius: 4 },
	launcher: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xs, gap: space.md },
	presets: { flexDirection: 'row', gap: 6 },
	preset: { flex: 1, minHeight: 44, paddingVertical: 6, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvasRaised, borderRadius: radius.small, borderWidth: 1, borderColor: colors.line },
	selected: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
	pressed: { opacity: 0.75 },
	duration: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	bonus: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, textAlign: 'center', lineHeight: 18 },
	link: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
	highlight: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
});
