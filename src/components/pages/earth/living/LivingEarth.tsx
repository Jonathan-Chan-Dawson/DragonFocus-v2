import { InfoTip } from '@/components/ui/InfoTip';
import { WorldHistory } from './WorldHistory';
import { useReducedMotion } from 'react-native-reanimated';
import { Expedition } from '../expeditions/Expedition';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { PillarReview } from './PillarReview';
import { localDay } from '@/store/store-productivity/focus-history';
import { Observatory } from './Observatory';
import { focusTime, focusWeek, lights } from './week';

const { colors } = dragonTheme;
const short = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const modes = { timer: 'Timer', wall: 'Quiet focus', pomodoro: 'Pomodoro', stopwatch: 'Stopwatch', break: 'Break' };

export function LivingEarth({ compact = false }: { compact?: boolean }) {
	const [open, setOpen] = useState(false);
	return <>
		<CuePressable accessibilityRole="button" accessibilityLabel="Open weekly review"
			style={({ pressed }) => [styles.trigger, pressed && styles.pressed]} onPress={() => setOpen(true)}>
			<ShellIcon name="growth" color={colors.gold} size={15} />
			<Text style={styles.link}>{compact ? 'This week' : 'Weekly review'}</Text>
			<ShellIcon name="right" color={colors.gold} size={14} />
		</CuePressable>
		{open && <Review onClose={() => setOpen(false)} />}
	</>;
}

function Review({ onClose }: { onClose: () => void }) {
	const reduced = useReducedMotion();
	const [today] = useState(() => new Date());
	const [offset, setOffset] = useState(0);
	const [selected, setSelected] = useState(6);
	const records = useProductivityStore(state => state.pomodoro.focusHistory);
	const prior = useProductivityStore(state => state.pomodoro.priorFocus);
	const count = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const goals = useProductivityStore(state => state.goals);
	const minimal = useMinimalArtwork();
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const painted = useAppStore(state => state.showScenery) && !minimal && !lockIn;
	const done = [...goals.completed, ...goals.archived].filter(goal => goal.type !== 'special-habit');
	const days = focusWeek(today, offset, records, done, prior);
	const day = days[selected];
	const max = Math.max(1, ...days.map(d => d.seconds));
	const duration = days.reduce((sum, d) => sum + d.seconds, 0);
	const finished = days.flatMap(d => d.finished);
	const habits = finished.filter(goal => goal.type === 'habit').length;
	const previous = (prior && prior.date < days[0].key) || records.some(entry => entry.date < days[0].key) ||
		done.some(goal => goal.completedAt && localDay(new Date(goal.completedAt)) < days[0].key);
	const next = lights.find(light => count < light.at);
	const stars = days.map(d => d.seconds > 0);
	const remaining = next ? next.at - count : 0;
	const turn = (by: number) => {
		setOffset(offset + by);
		setSelected(6);
	};
	return <Modal visible animationType={reduced ? 'none' : 'slide'} onRequestClose={onClose}>
		<SafeAreaView style={styles.safe}>
			<View style={styles.header}>
				<Text style={styles.heading}>{'Weekly review'}</Text>
				<CuePressable accessibilityRole="button" accessibilityLabel="Close weekly review" onPress={onClose} style={styles.touch}>
					<ShellIcon name="close" size={22} color={colors.ink} />
				</CuePressable>
			</View>
			<ScrollView contentContainerStyle={styles.content}>
				<View style={styles.nav}>
					<CuePressable accessibilityRole="button" accessibilityLabel="Previous week" disabled={!previous} onPress={() => turn(1)} style={styles.touch}>
						<ShellIcon name="left" color={previous ? colors.gold : colors.line} />
					</CuePressable>
					<Text style={styles.name}>{short(days[0].date)} – {short(days[6].date)}{days[0].date.getFullYear() !== today.getFullYear() ? ', ' + days[6].date.getFullYear() : ''}</Text>
					<CuePressable accessibilityRole="button" accessibilityLabel="Next week" disabled={!offset} onPress={() => turn(-1)} style={styles.touch}>
						<ShellIcon name="right" color={offset ? colors.gold : colors.line} />
					</CuePressable>
				</View>
				<View style={styles.totals}>
					{[[focusTime(duration), 'Focus'], [finished.length - habits, 'Tasks'], [habits, 'Habit checks']].map(([value, label]) =>
						<View key={label} style={styles.stat}><Text style={styles.value}>{value}</Text><Text style={styles.muted}>{label}</Text></View>)}
				</View>
				<View style={styles.days}>
					{days.map((d, index) => <CuePressable key={d.key} cue="select" accessibilityRole="button" accessibilityState={{ selected: selected === index }}
						accessibilityLabel={short(d.date) + ', ' + focusTime(d.seconds) + ' focused, ' + d.finished.length + ' completed'}
						onPress={() => setSelected(index)} style={[styles.day, index === selected && styles.selected]}>
						<Text style={styles.muted}>{d.date.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
						<View style={styles.track}><View style={{ height: d.seconds ? Math.max(5, 46 * d.seconds / max) : 0, backgroundColor: index === selected ? colors.gold : colors.violet, borderRadius: 6 }} /></View>
						<Text style={index === selected ? styles.link : styles.name}>{d.date.getDate()}</Text>
						<View style={[styles.dot, d.finished.length > 0 && styles.done]} />
					</CuePressable>)}
				</View>
				<Text style={styles.name}>{day.key === localDay(today) ? 'Today' : short(day.date)} · {focusTime(day.seconds)} focused</Text>
				{day.sessions.map(record => {
					const title = record.goalIds.map(id => goals.getGoal(id)?.title).filter(Boolean).join(' · ');
					return <View key={record.id} style={styles.row}>
						<InfoTip plain title={modes[record.mode]} summary={title || "Saved focus session"} effect={focusTime(record.seconds) + " · " + new Date(record.completedAt).toLocaleString()}><ShellIcon name="timer" color={colors.gold} size={19} /></InfoTip>
						<View style={styles.copy}>
							<Text style={uiStyles.body}>{title || modes[record.mode]}</Text>
							<Text style={styles.muted}>{new Date(record.completedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}{record.completedSteps ? ' · ' + record.completedSteps + (record.completedSteps === 1 ? ' step' : ' steps') : ''}</Text>
						</View>
						<Text style={styles.link}>{focusTime(record.seconds)}</Text>
					</View>;
				})}
				{day.finished.map(goal => <View key={goal.id} style={styles.row}>
					<ShellIcon name="check" color={colors.green} size={19} />
					<Text style={[uiStyles.body, styles.copy]}>{goal.title}</Text><Text style={styles.muted}>{goal.type === 'task' ? 'Task' : 'Habit'}</Text>
				</View>)}
				{day.priorSeconds > 0 && <Text style={styles.muted}>{focusTime(day.priorSeconds)} saved before detailed tracking began.</Text>}
				{!day.seconds && !day.finished.length && <Text style={uiStyles.muted}>No recorded activity for this day.</Text>}
				{count > records.length && <Text style={styles.muted}>{count} saved sessions. {records.length ? 'Showing details for the latest ' + records.length + '.' : 'New sessions will appear here.'}</Text>}
				<PillarReview days={days} onClose={onClose} />
				{painted && <Observatory count={count} days={stars} />}
				{painted && <View style={styles.legend}>
					<Text style={styles.name}>{lights.filter(light => count >= light.at).length} of {lights.length} landmarks lit</Text>
					<Text style={uiStyles.muted}>{next ? remaining + ' more ' + (remaining === 1 ? 'session lights ' : 'sessions light ') + next.name + '.' : 'All landmarks lit.'} Lights mark saved sessions. Each focus day adds a star.</Text>
				</View>}
				{!lockIn && <WorldHistory />}
				{!lockIn && !offset && <Expedition onStart={onClose} />}
			</ScrollView>
		</SafeAreaView>
	</Modal>;
}

const styles = StyleSheet.create({
	trigger: { alignSelf: 'flex-start', flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 44 },
	pressed: { opacity: 0.7 },
	link: { color: colors.gold, fontSize: 13, fontFamily: appFonts.semibold, textShadowRadius: 3, textShadowColor: colors.canvas },
	safe: { flex: 1, backgroundColor: colors.canvas },
	header: { width: '100%', alignSelf: 'center', maxWidth: 600, paddingHorizontal: 16, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
	heading: { fontSize: 26, color: colors.ink, fontFamily: appFonts.display },
	touch: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
	content: { alignSelf: 'center', width: '100%', maxWidth: 600, gap: 12, paddingHorizontal: 16, paddingBottom: 40 },
	legend: { gap: 3 },
	name: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 14 },
	muted: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 12 },
	nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.line },
	totals: { flexDirection: 'row', paddingBottom: 3 },
	stat: { flex: 1, alignItems: 'center' },
	value: { fontFamily: appFonts.bold, color: colors.ink, fontSize: 18 },
	days: { flexDirection: 'row', gap: 2, marginBottom: 5 },
	day: { flex: 1, alignItems: 'center', paddingVertical: 7, gap: 4, borderRadius: 12 },
	selected: { backgroundColor: colors.goldSoft },
	track: { height: 46, width: 10, backgroundColor: colors.surfaceRaised, borderRadius: 6, justifyContent: 'flex-end' },
	dot: { width: 5, height: 5, borderRadius: 3 },
	done: { backgroundColor: colors.green },
	copy: { flex: 1 },
	row: { flexDirection: 'row', gap: 10, alignItems: 'center', borderTopWidth: 1, borderColor: colors.line, paddingTop: 10 },
});
