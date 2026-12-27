import { LivingEarth } from './living/LivingEarth';
import { focusTime } from './living/week';
import { deadlineLabel, plannerSection } from './planner';
import { localDay } from '@/store/store-productivity/focus-history';
import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { EarthGlobe } from './EarthGlobe';
import { GoalChecklist } from './GoalChecklist';
import { CuePressable } from '@/components/ui/CuePressable';
import { router } from 'expo-router';
import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { ActionButton, Card, SectionTitle } from '@/components/ui/DragonUI';
import { Scenery, useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { DailySheet } from './DailySheet';
import type { useFocusPlan } from './FocusPlan';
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

export function Today({ open, children, plan }: PropsWithChildren<{ open: (tab: EarthTab) => void; plan: ReturnType<typeof useFocusPlan> }>) {
	const [overview, setOverview] = useState(false);
	const { height, width } = useWindowDimensions();
	const globeSize = Math.min(width - 64, Math.max(128, Math.min(208, height - 632)));
	const minimal = useMinimalArtwork();
	const goals = useProductivityStore(state => state.goals);
	const survey = useProductivityStore(state => state.surveys);
	const timer = useProductivityStore(state => state.pomodoro);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const openingBonus = useWorldStore(state => state.dragonStore.dragonSpawned && state.resourceStore.dragon.isAlive && state.resourceStore.totalAllTime.energy.lt(50));
	const { minutes, setMinutes, ordered, pinned } = plan;
	const today = new Date();
	const pending = lockIn ? goals.completed.filter(goal => goal.type !== 'special-habit').length : goals.pendingHarvestIds.length;
	const running = timer.status !== 'idle';
	const seconds = timer.dailyFocusDate === localDay(today) ? timer.dailyFocusedSeconds : 0;
	const surveyLabel = survey.checkOutCompleted ? 'Review day' : survey.checkInCompleted ? 'Check out' : 'Check in';
	return <>
		<View style={styles.hero}>
			<View style={styles.landscape}>
				{!minimal && <><Scenery /><View pointerEvents="none" style={styles.tint} /></>}
				<View style={styles.summary}>
					<View>
						<Text style={styles.date}>{today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
						<Text style={styles.caption}>{focusTime(seconds)} focused</Text>
					</View>
					<LivingEarth compact />
				</View>
				<CuePressable accessibilityRole="button" accessibilityLabel={'Open daily survey and shortcuts. ' + surveyLabel}
					onPress={() => setOverview(true)} style={({ pressed }) => [styles.planet, pressed && styles.pressed]}>
					{!minimal && <EarthGlobe size={globeSize} />}
					<View style={[styles.hint, !minimal && styles.overlay]}>
						<ShellIcon name={survey.checkOutCompleted ? 'check' : survey.checkInCompleted ? 'moon' : 'sun'} color={colors.gold} size={17} />
						<Text style={[styles.highlight, { flexShrink: 1 }]}>{surveyLabel} & shortcuts</Text>
						<ShellIcon name="up" color={colors.gold} size={14} />
					</View>
				</CuePressable>
			</View>
			{!running && <View style={styles.launcher}>
				<View style={styles.row}>
					<View style={styles.copy}>{plan.selector}</View>
					<CuePressable accessibilityRole="button" accessibilityLabel="More timer modes" onPress={() => open('focus')} style={styles.touch}>
						<ShellIcon name="sliders" color={colors.gold} />
					</CuePressable>
				</View>
				<View style={styles.presets}>
					{[5, 15, 25, 45].map(value => (
						<CuePressable cue="select" key={value} accessibilityRole="button" accessibilityState={{ selected: minutes === value }}
							accessibilityLabel={value + ' minutes'} onPress={() => setMinutes(value)}
							style={({ pressed }) => [styles.preset, minutes === value && styles.selected, pressed && styles.pressed]}>
							<Text style={[styles.duration, minutes === value && styles.highlight]}>{value} min</Text>
						</CuePressable>
					))}
				</View>
				<ActionButton cue={false} label={plan.drafting ? `Add task & focus · ${minutes} min` : `Focus for ${minutes} minutes`} onPress={() => {
					const ids = plan.resolve();
					if (ids && timer.startCountdown(minutes, 'pomodoro', ids, ids.length ? undefined : plan.pillar)) router.push('/focus-session');
				}} />
				{!lockIn && openingBonus && <Text style={styles.bonus}>Earn 10 Energy per full minute until you reach 50 lifetime Energy.</Text>}
			</View>}
		</View>
		{children}
		<Card>
			<SectionTitle title="Tasks & habits" detail={ordered.length ? `${pinned.length} pinned · ${ordered.length} available` : 'Add tasks and recurring habits in Planner.'} action={<CuePressable accessibilityRole="button" accessibilityLabel="Open planner" style={styles.planner} onPress={() => open('active')}>
				<Text style={styles.highlight}>Planner</Text><ShellIcon name="right" color={colors.gold} size={15} />
			</CuePressable>} />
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
							onPress={() => { plan.select(); if (selected) timer.unpinGoal(goal.id); else timer.pinGoal(goal.id); }}>
							<ShellIcon name="pin" color={selected ? colors.gold : colors.muted} />
						</CuePressable>
					</View>
					<GoalChecklist goal={goal} />
				</View>;
			})}
			{ordered.length > 4 && <Shortcut name="tasks" label={'View all ' + ordered.length + ' in Planner'} onPress={() => open('active')} />}
			{pending > 0 && <Shortcut name={lockIn ? 'check' : 'gem'} label={`Review ${lockIn ? 'completed goals' : 'rewards'} (${pending})`} onPress={() => open('finished')} />}
		</Card>
		{overview && <DailySheet seconds={seconds} available={ordered.length} pending={pending} close={() => setOverview(false)} open={open} />}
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
	landscape: { alignItems: 'center', backgroundColor: colors.canvasRaised, paddingBottom: space.md },
	tint: { ...StyleSheet.absoluteFill, backgroundColor: '#100C184D' },
	summary: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4, paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: 4, backgroundColor: '#100C1890' },
	date: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.3 },
	caption: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	planet: { alignItems: 'center' },
	hint: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#10091FF2', borderWidth: 1, borderColor: '#936F49', borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: space.md, minHeight: 44 },
	overlay: { marginTop: -26 },
	launcher: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm },
	presets: { flexDirection: 'row', backgroundColor: colors.canvas, padding: 3, borderRadius: radius.medium },
	preset: { flex: 1, minHeight: 44, paddingVertical: 6, justifyContent: 'center', alignItems: 'center', borderRadius: radius.small },
	selected: { backgroundColor: colors.goldSoft },
	pressed: { opacity: 0.75 },
	duration: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	bonus: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, textAlign: 'center', lineHeight: 18 },
	shortcut: { minHeight: 48, flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderColor: colors.line },
	planner: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 },
	highlight: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
});
