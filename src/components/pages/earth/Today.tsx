import { focusPayout } from '@/data/calculations/focus-economy';
import { useStatsStore } from '@/store/useStatsStore';
import { formatDecimal } from '@/utils/decimal';
import { LivingEarth } from './living/LivingEarth';
import { focusTime, nextStep } from './living/week';
import { deadlineLabel, plannerSection, rankGoals } from './planner';
import { localDay } from '@/store/store-productivity/focus-history';
import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { EarthGlobe } from './EarthGlobe';
import { GoalChecklist } from './GoalChecklist';
import { CuePressable } from '@/components/ui/CuePressable';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { ActionButton, Card, SectionTitle } from '@/components/ui/DragonUI';
import { Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { QuickTask } from './QuickTask';
import type { EarthTab } from './earth-tabs';

const { colors, radius, space } = dragonTheme;

function Shortcut({ name, label, onPress }: { name: ShellIconName; label: string; onPress: () => void }) {
	return <CuePressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
		style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
		<ShellIcon name={name} size={19} color={colors.gold} />
		<Text style={[styles.highlight, styles.copy]}>{label}</Text>
		<ShellIcon name="right" size={17} color={colors.muted} />
	</CuePressable>;
}

export function Today({ open, worldAvailable }: { worldAvailable: boolean; open: (tab: EarthTab) => void }) {
	const [minutes, setMinutes] = useState(25);
	const goals = useProductivityStore(state => state.goals);
	const survey = useProductivityStore(state => state.surveys);
	const timer = useProductivityStore(state => state.pomodoro);
	const eligible = useWorldStore(state => state.dragonStore.dragonSpawned && state.resourceStore.dragon.isAlive && state.optionsStore.gameMode !== 'lock-in');
	const saved = useStatsStore(state => state.pomodoroSeconds);
	const lifetime = useWorldStore(state => state.resourceStore.totalAllTime.energy.min(50).toNumber());
	const reward = focusPayout(saved, minutes * 60, lifetime);
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const today = new Date();
	const active = [...goals.incompleteTasks, ...goals.incompleteHabits];
	const ordered = rankGoals(active, timer.pinnedGoalIds, today).filter(goal =>
		timer.pinnedGoalIds.includes(goal.id) || plannerSection(goal, today) !== 'Upcoming');
	const pinned = ordered.filter(goal => timer.pinnedGoalIds.includes(goal.id));
	const recent = ordered.find(goal => timer.focusHistory[0]?.goalIds.includes(goal.id));
	const primary = pinned[0] ?? recent;
	const pending = goals.pendingHarvestIds.length;
	const running = timer.status !== 'idle';
	const seconds = timer.dailyFocusDate === localDay(today) ? timer.dailyFocusedSeconds : 0;
	const checkOut = survey.checkInCompleted && !survey.checkOutCompleted;
	return <>
		<Animated.View entering={FadeIn.duration(320)} style={styles.hero}>
			<View style={styles.landscape}>
				<Scenery />
				<View style={styles.tint} />
				<View style={styles.summary}>
					<Text style={styles.date}>{today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
					<Text style={styles.time}>{focusTime(seconds)}</Text>
					<Text style={styles.caption}>focused today</Text>
					<LivingEarth compact />
				</View>
				{worldAvailable ? <CuePressable accessibilityRole="button" accessibilityLabel="Open Command Center" onPress={() => open('command')}>
					<EarthGlobe size={148} />
					<View style={styles.worldLink}>
						<Text style={styles.worldLabel}>Command Center</Text>
						<ShellIcon name="right" size={13} color={colors.gold} />
					</View>
				</CuePressable> : <EarthGlobe size={148} />}
			</View>
			<View style={styles.launcher}>
				<SectionTitle title={running ? (timer.isPaused ? 'Session paused' : 'Session in progress') : primary?.title || 'Focus session'}
					detail={running ? undefined : pinned.length > 1 ? `+${pinned.length - 1} more pinned` : primary ? nextStep(primary) ?? (pinned.length ? 'Pinned for focus' : 'Continue your last session') : undefined}
					action={<CuePressable accessibilityRole="button" accessibilityLabel="Timer modes and boosts" onPress={() => open('focus')} style={styles.touch}>
						<ShellIcon name="sliders" color={colors.gold} />
					</CuePressable>} />
				{!running && <View style={styles.presets}>
					{[5, 15, 25, 45].map(value => (
						<CuePressable cue="select" key={value} accessibilityRole="button" accessibilityState={{ selected: minutes === value }}
							accessibilityLabel={value + ' minutes'} onPress={() => setMinutes(value)}
							style={({ pressed }) => [styles.preset, minutes === value && styles.selected, pressed && styles.pressed]}>
							<Text style={[styles.duration, minutes === value && styles.highlight]}>{value} min</Text>
						</CuePressable>
					))}
				</View>}
				{running && <ActionButton label="Return to session" onPress={() => router.push('/focus-session')} />}
				{!running && <ActionButton cue={false} label={`Focus for ${minutes} minutes`} onPress={() => {
					if (timer.startCountdown(minutes, 'pomodoro', pinned.length || !recent ? undefined : [recent.id])) router.push('/focus-session');
				}} />}
				{eligible && !running && <Text style={styles.bonus}>
					{reward.energy.gt(0) ? '+' + formatDecimal(reward.energy) + ' Energy · ' : ''}+{reward.darkEnergy} Dark Energy on save
				</Text>}
			</View>
		</Animated.View>
		<Card>
			<SectionTitle title="Tasks & habits" detail={`${pinned.length} pinned · ${ordered.length} available`} action={<CuePressable accessibilityRole="button" accessibilityLabel="Open planner" style={styles.planner} onPress={() => open('active')}>
				<Text style={styles.highlight}>Planner</Text><ShellIcon name="right" color={colors.gold} size={15} />
			</CuePressable>} />
			<QuickTask minutes={minutes} />
			{ordered.slice(0, 4).map(goal => {
				const selected = pinned.includes(goal);
				const blocked = goal.subgoals.some(step => !step.completedAt);
				const section = plannerSection(goal, today);
				const due = goal.type === 'task' && goal.plannedFor ? 'Rescheduled' : goal.dueAt ? deadlineLabel(goal.dueAt, today) : '';
				return <View key={goal.id} style={styles.entry}>
					<View style={styles.row}>
						<CuePressable accessibilityRole="checkbox" accessibilityLabel={'Complete ' + goal.title} disabled={blocked}
							accessibilityState={{ checked: false, disabled: blocked }} style={styles.touch} onPress={() => goals.completeGoal(goal.id)}>
							<View style={[styles.box, blocked && styles.blocked]} />
						</CuePressable>
						<View style={styles.copy}>
							<Text style={[styles.kind, section === 'Overdue' && styles.overdue]}>{goal.type === 'task' ? due || 'Task' : 'Habit · ' + (due || section)}</Text>
							<Text style={styles.title}>{goal.title}</Text>
						</View>
						<CuePressable accessibilityRole="button" accessibilityState={{ selected }} style={styles.touch}
							accessibilityLabel={(selected ? 'Unpin ' : 'Pin to focus session, ') + goal.title}
							onPress={() => selected ? timer.unpinGoal(goal.id) : timer.pinGoal(goal.id)}>
							<ShellIcon name="pin" color={selected ? colors.gold : colors.muted} />
						</CuePressable>
					</View>
					<GoalChecklist goal={goal} />
				</View>;
			})}
			{ordered.length > 4 && <Shortcut name="tasks" label={'View all ' + ordered.length + ' in Planner'} onPress={() => open('active')} />}
			{pending > 0 && <Shortcut name="gem" label={`Review rewards (${pending})`} onPress={() => open('finished')} />}
		</Card>
		<Card>
			<SectionTitle title="Daily rituals" detail={survey.checkOutCompleted ? 'Day complete. A new check-in starts another cycle.' : checkOut ? 'Check in complete. Reflect when you finish.' : 'Set an intention and choose your goals.'} />
			<Shortcut name="sun" label={survey.checkOutCompleted ? 'Start a new cycle' : checkOut ? 'Edit check-in' : 'Check in'} onPress={() => router.push('/check-in-survey')} />
			{!survey.checkOutCompleted && (!requireCheckIn || survey.checkOutAvailable) && <Shortcut name="moon" label="Check out" onPress={() => router.push('/check-out-survey')} />}
		</Card>
	</>;
}

const styles = StyleSheet.create({
	entry: { borderTopWidth: 1, borderColor: colors.line, paddingTop: space.sm },
	row: { flexDirection: 'row', alignItems: 'center' },
	touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
	box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: colors.gold },
	blocked: { borderColor: colors.lineStrong },
	copy: { flex: 1, gap: 2 },
	overdue: { color: colors.crimsonBright },
	kind: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 12 },
	title: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 15 },
	hero: { borderRadius: radius.large, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong },
	landscape: { minHeight: 160, flexDirection: 'row', alignItems: 'center', paddingLeft: space.lg, paddingRight: space.xs, backgroundColor: colors.canvasRaised },
	tint: { ...StyleSheet.absoluteFill, backgroundColor: '#180C264F' },
	summary: { flex: 1, paddingVertical: space.md },
	date: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.3, textShadowColor: '#10091F', textShadowRadius: 5 },
	time: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 31, letterSpacing: -1, textShadowColor: '#10091F', textShadowRadius: 8 },
	caption: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 13, textShadowColor: '#10091F', textShadowRadius: 4 },
	launcher: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.lg, gap: space.sm },
	presets: { flexDirection: 'row', backgroundColor: colors.canvas, padding: 3, borderRadius: radius.medium },
	preset: { flex: 1, minHeight: 44, paddingVertical: 6, justifyContent: 'center', alignItems: 'center', borderRadius: radius.small },
	selected: { backgroundColor: colors.goldSoft },
	pressed: { opacity: 0.75 },
	duration: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	bonus: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, textAlign: 'center', lineHeight: 18 },
	shortcut: { minHeight: 48, flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderColor: colors.line },
	planner: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
	worldLink: { position: 'absolute', bottom: 4, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', borderRadius: 20, backgroundColor: '#10091FED', paddingVertical: 6, paddingHorizontal: 10, gap: 3 },
	worldLabel: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11 },
	highlight: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
});
