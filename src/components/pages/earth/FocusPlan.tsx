import type { FocusSessionMode } from '@/store/store-productivity/createPomodoroSlice';
import { createTask } from '@/features/goals/create-task';
import { NextNote } from '@/components/pages/focus/NextNote';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { Chip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { GoalArchetype } from '@/types/goals.types';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { nextStep } from './living/week';
import { pillars } from './living/pillars';
import { plannerSection, rankGoals } from './planner';

const { colors, radius, space } = dragonTheme;
const capitalized = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function PillarPicker({ value, onChange, onClear }: { value?: GoalArchetype; onChange: (value: GoalArchetype) => void; onClear?: () => void }) {
	const [expanded, setExpanded] = useState(false);
	return <View>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.row}>
			<Text style={[uiStyles.muted, styles.copy]}>Category</Text>
			<Text style={styles.label}>{value ? capitalized(value) : 'Optional'}</Text>
			<ShellIcon name={expanded ? 'up' : 'down'} size={15} color={colors.gold} />
		</CuePressable>
		{expanded && <View style={uiStyles.wrap}>
			{onClear && <Chip label="None" selected={!value} onPress={() => { onClear(); setExpanded(false); }} />}
			{pillars.map(({ id: item }) => <Chip key={item} label={capitalized(item)} selected={value === item}
				onPress={() => { onChange(item); setExpanded(false); }} />)}
		</View>}
	</View>;
}

// The session selection can differ from the permanent pins in Goals.
export function useFocusPlan(initialPillar?: GoalArchetype) {
	const [mode, setMode] = useState<Exclude<FocusSessionMode, 'break'>>('pomodoro');
	const [wallCountdown, setWallCountdown] = useState(false);
	const timed = mode !== 'stopwatch' && (mode !== 'wall' || wallCountdown);
	const minutes = useProductivityStore(state => state.pomodoro.preferredMinutes);
	const setMinutes = useProductivityStore(state => state.pomodoro.setPreferredMinutes);
	const goals = useProductivityStore(state => state.goals);
	const pins = useProductivityStore(state => state.pomodoro.pinnedGoalIds);
	const recent = useProductivityStore(state => state.pomodoro.focusHistory[0]);
	const saved = useProductivityStore(state => !initialPillar && state.pomodoro.lastSessionReward);
	const priorityId = useProductivityStore(state => state.surveys.activeSession.checkIn ? state.surveys.activeSession.checkIn.priorityGoalId : state.surveys.activeSession.suggestedGoalId);
	const [selection, setSelection] = useState<{ id?: string; priorityId?: string }>({});
	const choice = selection.priorityId === priorityId ? selection.id : undefined;
	const [title, setTitle] = useState('');
	const [pillar, setPillar] = useState<GoalArchetype | undefined>(initialPillar);
	const [error, setError] = useState('');
	const [expanded, setExpanded] = useState(false);
	const today = new Date();
	const all = rankGoals([...goals.incompleteTasks, ...goals.incompleteHabits], pins, today);
	const ordered = all.filter(goal => pins.includes(goal.id) || plannerSection(goal, today) !== 'Upcoming');
	const pinned = ordered.filter(goal => pins.includes(goal.id));
	const priority = !initialPillar && ordered.find(goal => goal.id === priorityId);
	const suggested = initialPillar ? all.find(goal => goal.archetype === initialPillar)
		: priority || pinned[0] || ordered.find(goal => recent?.goalIds.includes(goal.id)) || ordered[0];
	const selected = all.find(goal => goal.id === choice);
	const usePins = !initialPillar && pinned.length > 0 && choice === 'pins';
	const primary = choice === 'new' ? undefined : selected ?? (usePins ? pinned[0] : suggested);
	const nextNote = primary?.type === 'task' ? primary.nextFocusNote : undefined;
	const select = (id?: string) => {
		setExpanded(false);
		setError('');
		setSelection({ id, priorityId });
	};
	const save = () => {
		if (!title.trim()) return;
		const task = createTask({ title, estimatedMinutes: minutes, archetype: pillar, pin: true });
		if (!task) {
			setError(useProductivityStore.getState().goals.lastWarning ?? 'Could not add this task.');
			return;
		}
		setTitle('');
		select(task.id);
		return task.id;
	};
	const resolve = () => {
		if (usePins) return pinned.map(goal => goal.id);
		if (primary) return [primary.id];
		if (!title.trim()) return [];
		const id = save();
		return id ? [id] : undefined;
	};
	const detail = primary && [primary.id === priorityId && !usePins && 'Today’s priority', capitalized(primary.archetype), usePins && pinned.length > 1 ? '+' + (pinned.length - 1) + ' more pinned' : nextStep(primary)].filter(Boolean).join(' · ');
	const selector = <View>
		{all.length > 0 && <CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
			accessibilityHint="Choose a task or habit for this session" style={styles.row} onPress={() => setExpanded(!expanded)}>
			<View style={styles.copy}>
				<Text style={styles.title} numberOfLines={2}>{primary?.title ?? 'New task or open focus'}</Text>
				{detail && <Text style={uiStyles.muted} numberOfLines={2}>{detail}</Text>}
			</View>
			<ShellIcon name={expanded ? 'up' : 'down'} size={17} color={colors.gold} />
		</CuePressable>}
		{!expanded && primary?.type === 'task' && !(saved && recent?.goalIds.includes(primary.id)) &&
			<NextNote key={primary.id} task={primary} />}
		{expanded && <View style={styles.choices}>
			<CuePressable accessibilityRole="button" style={styles.row} onPress={() => select('new')}>
				<ShellIcon name="add" color={colors.gold} size={17} />
				<Text style={styles.label}>New task or open focus</Text>
			</CuePressable>
			{!initialPillar && pinned.length > 1 && <CuePressable accessibilityRole="button" style={styles.row} onPress={() => select('pins')}>
				<Text style={styles.label}>All pinned goals ({pinned.length})</Text>
			</CuePressable>}
			{all.map(goal => <CuePressable key={goal.id} accessibilityRole="button" accessibilityState={{ selected: primary?.id === goal.id }}
				style={styles.row} onPress={() => select(goal.id)}>
				<Text style={[uiStyles.body, styles.copy]}>{goal.title}</Text>
				<Text style={uiStyles.muted}>{capitalized(goal.archetype)}</Text>
				{primary?.id === goal.id && <ShellIcon name="check" size={15} color={colors.gold} />}
			</CuePressable>)}
		</View>}
		{!primary && !expanded && <>
			<View style={styles.input}>
				<TextInput style={styles.field} accessibilityLabel="New focus task" accessibilityHint="A task will be created when you start. Leave blank to focus without a task."
					placeholder="Task (optional)" placeholderTextColor={colors.muted} maxLength={100}
					value={title} onChangeText={value => { setTitle(value); setError(''); }} onSubmitEditing={save} returnKeyType="done" />
				{!!title.trim() && <CuePressable accessibilityRole="button" accessibilityLabel="Add and pin task" onPress={save} style={styles.add}>
					<ShellIcon name="add" color={colors.gold} />
				</CuePressable>}
			</View>
			<PillarPicker value={pillar ?? (title.trim() ? 'personal' : undefined)} onChange={setPillar}
				onClear={title.trim() ? undefined : () => setPillar(undefined)} />
			{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
		</>}
	</View>;
	return { mode, setMode, wallCountdown, setWallCountdown, timed, minutes, setMinutes, initialPillar, saved, pillar, ordered, primary, detail, nextNote, selector, resolve, drafting: !primary && !!title.trim() };
}

const styles = StyleSheet.create({
	row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 5 },
	copy: { flex: 1 },
	title: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	label: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	choices: { borderTopWidth: 1, borderColor: colors.line },
	input: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.medium, backgroundColor: colors.canvas, borderColor: colors.lineStrong, borderWidth: 1 },
	field: { flex: 1, minWidth: 0, minHeight: 46, fontFamily: appFonts.regular, fontSize: 15, color: colors.ink, paddingHorizontal: space.md },
	add: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
	error: { color: colors.crimsonBright, fontFamily: appFonts.medium, fontSize: 13, paddingVertical: space.sm },
});
