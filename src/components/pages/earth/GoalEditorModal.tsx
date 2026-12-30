import { ActionButton, Card, Chip, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { nextHabitDate, WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { DEFAULT_GOAL_CATEGORIES } from '@/store/store-productivity/createSurveyPreferencesSlice';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { PillarPicker } from './FocusPlan';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import type { Goal, GoalArchetype, GoalCategory, GoalDifficulty, GoalImportance, SubGoal, Weekday } from '@/types/goals.types';
import { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';
import { HabitDays } from './HabitDays';
import { checklistStep, repeatForDays } from './goal-draft';
import { dateOptions, deadlineInput, localDate, parseDeadline, shiftDate, shortDate } from './planner';

const { colors, radius, space } = dragonTheme;
type EditableGoalType = 'habit' | 'task';
export type EditorTarget = { kind: 'create'; type: EditableGoalType; title?: string; daysOfWeek?: Weekday[] } | { kind: 'edit'; goal: Goal };

const DIFFICULTIES: readonly GoalDifficulty[] = ['trivial', 'easy', 'medium', 'hard', 'hard-plus'];
const IMPORTANCE: Record<GoalImportance, string> = { 'not-important': 'Normal', important: 'High', 'important-plus': 'Highest' };
const REPEATS = ['daily', 'weekdays', 'weekly', 'biweekly', 'custom'] as const;
const repeatLabels = { daily: 'Daily', weekdays: 'Mon–Fri', weekly: 'Weekly', biweekly: 'Every 2 weeks', custom: 'Pick days' };
const CHALLENGES: readonly Goal['challenge'][] = ['none', 'harvest', 'quantum', 'both'];
const challengeShardBonus = { trivial: 0, easy: 0, medium: 1, hard: 2, 'hard-plus': 3 } as const;
const challengeQuarkBonus = { trivial: 0, easy: 0, medium: 4, hard: 8, 'hard-plus': 12 } as const;
const challengeLabel = (challenge: Goal['challenge'], difficulty: GoalDifficulty) =>
	challenge === 'none' ? 'No challenge'
	: challenge === 'harvest' ? `Harvest · cost 3 · ×2 rewards${challengeShardBonus[difficulty] ? ` · +${challengeShardBonus[difficulty]} shard` : ''}`
	: challenge === 'quantum' ? `Quantum · cost 6 · +${challengeQuarkBonus[difficulty]} quarks`
	: `Both · cost 9 · ×2 rewards · +${challengeShardBonus[difficulty]} shard${challengeShardBonus[difficulty] === 1 ? '' : 's'} · +${challengeQuarkBonus[difficulty]} quarks`;

export function GoalEditorModal({ target, customCategories, onClose, onSaved }: { target: EditorTarget; customCategories: GoalCategory[]; onClose: () => void; onSaved?: () => void }) {
	const reduced = useReducedMotion();
	const [savedGoal, setSavedGoal] = useState<Goal>();
	const existing = target.kind === 'edit' ? target.goal : savedGoal;
	const type: EditableGoalType = target.kind === 'create' ? target.type : target.goal.type === 'task' ? 'task' : 'habit';
	const actions = useProductivityStore(useShallow(state => ({ addGoal: state.goals.addGoal, updateGoal: state.goals.updateGoal, setGoalChallenge: state.goals.setGoalChallenge })));
	const milestone = useProductionStore(state => state.unlockState.milestone);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const isPremium = usePremiumStore(state => state.isPremium);
	const [title, setTitle] = useState(existing?.title ?? (target.kind === 'create' ? target.title ?? '' : ''));
	const [description, setDescription] = useState(existing?.description ?? '');
	const [category, setCategory] = useState<GoalCategory>(existing?.category ?? 'custom');
	const [archetype, setArchetype] = useState<GoalArchetype>(existing?.archetype ?? 'personal');
	const [difficulty, setDifficulty] = useState<GoalDifficulty>(existing?.difficulty ?? 'easy');
	const [importance, setImportance] = useState<GoalImportance>(existing?.importance ?? 'not-important');
	const [dueAt, setDueAt] = useState(existing?.dueAt ? deadlineInput(new Date(existing.dueAt)) : '');
	const [advanced, setAdvanced] = useState(false);
	const stepInput = useRef<TextInput>(null);
	const [estimatedMinutes, setEstimatedMinutes] = useState(existing?.type === 'task' ? String(existing.estimatedMinutes) : '15');
	const [estimatedPomodoros, setEstimatedPomodoros] = useState(String(existing?.estimatedPomodoros ?? 1));
	const [daysOfWeek, setDaysOfWeek] = useState<Weekday[]>(() => target.kind === 'create' && target.daysOfWeek
		? target.daysOfWeek : existing && existing.type !== 'task' ? existing.daysOfWeek : [...WEEKDAYS]);
	const [repeat, setRepeat] = useState(() => existing && existing.type !== 'task' ? existing.repeat : repeatForDays(daysOfWeek));
	const [challenge, setChallenge] = useState<Goal['challenge']>(existing?.challenge ?? 'none');
	const [subgoals, setSubgoals] = useState<SubGoal[]>(existing?.subgoals ?? []);
	const [subgoalTitle, setSubgoalTitle] = useState('');
	const [error, setError] = useState('');
	const [openedAt] = useState(Date.now);
	const categories = useMemo(() => [...new Set([...DEFAULT_GOAL_CATEGORIES, ...customCategories, ...(existing?.category ? [existing.category] : [])])], [customCategories, existing]);
	const dueLocked = Boolean(existing?.dueAt && Date.parse(existing.dueAt) <= openedAt);
	const quantumLocked = milestone < 6;
	const habit = existing?.type === 'habit' ? existing : undefined;
	const originalSchedule = habit?.scheduledFor && habit.repeat === repeat && habit.daysOfWeek.join() === daysOfWeek.join();
	const start = originalSchedule ? habit?.scheduledFor : type === 'habit' && (repeat !== 'custom' || daysOfWeek.length)
		? nextHabitDate({ repeat, daysOfWeek }, new Date(openedAt), !(habit?.scheduledFor && habit.seriesId)).toISOString()
		: undefined;

	const pendingItem = () => checklistStep(subgoalTitle, subgoals.length);
	const addSubgoal = () => {
		const item = pendingItem();
		if (!item.title) return;
		setSubgoals(current => [...current, item]);
		setSubgoalTitle('');
		stepInput.current?.focus();
	};
	const save = () => {
		if (!title.trim()) {
			setError('Give this goal a title before saving.');
			return;
		}
		if (type === 'habit' && repeat === 'custom' && !daysOfWeek.length) {
			setError('Select at least one day for this habit.');
			return;
		}
		const parsedDueAt = existing?.dueAt && deadlineInput(new Date(existing.dueAt)) === dueAt.trim() ? existing.dueAt : parseDeadline(dueAt.trim());
		if (existing?.dueAt && Date.parse(existing.dueAt) <= Date.now() && parsedDueAt !== existing.dueAt) {
			setError('The deadline has passed. Reopen the goal to keep the original deadline.');
			return;
		}
		if (dueAt.trim() && !parsedDueAt) {
			setError('Enter a date as YYYY-MM-DD, optionally followed by HH:MM.');
			return;
		}
		const items = subgoals.map(item => ({ ...item, title: item.title.trim() }));
		if (items.some(item => !item.title)) {
			setError('Give each step a name or remove the empty step.');
			return;
		}
		if (subgoalTitle.trim()) items.push(pendingItem());
		const common = {
			title: title.trim(), description: description.trim() || undefined, category, archetype, difficulty, importance,
			subgoals: items,
			dueAt: dueLocked ? existing?.dueAt : parsedDueAt,
			estimatedPomodoros: Math.max(1, Number(estimatedPomodoros) || 1),
		};
		let goalId: string | undefined;
		if (existing) {
			goalId = existing.id;
			actions.updateGoal(existing.id, {
				...common,
				...(type === 'task' ? { estimatedMinutes: Math.max(1, Number(estimatedMinutes) || 15) } : { repeat, daysOfWeek }),
			} as Partial<Goal>);
		} else {
			const created = actions.addGoal({
				...common, type,
				...(type === 'task' ? { estimatedMinutes: Math.max(1, Number(estimatedMinutes) || 15) } : { repeat, daysOfWeek }),
			});
			if (!created) {
				setError(useProductivityStore.getState().goals.lastWarning || 'Check your active-goal limit.');
				return;
			}
			setSavedGoal(created);
			goalId = created.id;
		}
		if (!lockIn && goalId && challenge !== (existing?.challenge ?? 'none') && !actions.setGoalChallenge(goalId, challenge)) {
			setSubgoals(items);
			setSubgoalTitle('');
			setAdvanced(true);
			setError('Goal saved. ' + (useProductivityStore.getState().goals.lastWarning ?? 'Could not apply challenge.'));
			return;
		}
		onSaved?.();
		onClose();
	};

	return (
		<Modal visible animationType={reduced ? 'none' : 'slide'} presentationStyle="pageSheet" onRequestClose={onClose}>
			<SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
				<KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
					<View style={styles.top}>
						<View style={styles.inputRow}>
							<Text accessibilityRole="header" style={[styles.step, styles.heading]}>{existing ? 'Edit' : 'New'} {type}</Text>
							<ActionButton compact tone="quiet" label="Cancel" onPress={onClose} />
						</View>
					</View>
					<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
						<Field label={type === 'task' ? 'Task name' : 'Habit name'} value={title} onChangeText={setTitle} placeholder={type === 'task' ? 'Read one chapter' : 'Take a morning walk'} />
						<View style={styles.field}>
							<Text style={styles.label}>Importance</Text>
							<View style={uiStyles.wrap}>{(Object.keys(IMPORTANCE) as GoalImportance[]).map(level =>
								<Chip key={level} label={IMPORTANCE[level]} selected={importance === level} onPress={() => setImportance(level)} />)}</View>
						</View>
						<PillarPicker value={archetype} onChange={setArchetype} />
						{type === 'habit' ?
							<Card>
								<SectionTitle title="Repeat" detail={repeat === 'weekly' || repeat === 'biweekly' ? 'The interval starts each time you finish.' : undefined} />
								<View style={uiStyles.wrap}>{REPEATS.map(item => <Chip key={item} label={repeatLabels[item]} selected={repeat === item} onPress={() => setRepeat(item)} />)}</View>
								{repeat !== 'weekly' && repeat !== 'biweekly' && <HabitDays
									days={repeat === 'daily' ? [...WEEKDAYS] : repeat === 'weekdays' ? WEEKDAYS.slice(0, 5) : daysOfWeek}
									onChange={days => { setDaysOfWeek(days); setRepeat(repeatForDays(days)); }} />}
								{start && <Text style={uiStyles.muted}>Next check-in {shortDate(start, new Date(openedAt))}</Text>}
							</Card>
						: <View style={styles.field}>
							<Text style={styles.label}>Due date</Text>
							{!dueLocked && <View style={uiStyles.wrap}>
								<Chip selected={!dueAt} label="No date" onPress={() => setDueAt('')} />
								{dateOptions.map(({ label, offset }) => {
									const date = localDate(shiftDate(new Date(openedAt), offset));
									return <Chip key={label} label={label} selected={dueAt.startsWith(date)} onPress={() => setDueAt(date + dueAt.slice(10))} />;
								})}
							</View>}
							<TextInput accessibilityLabel="Due date and time" value={dueAt} onChangeText={setDueAt} editable={!dueLocked}
								placeholder="YYYY-MM-DD HH:MM" placeholderTextColor={colors.muted} style={styles.input} />
							<Text style={uiStyles.muted}>{dueLocked ? 'Past deadlines stay fixed. Use Plan in the task details to choose a new work day.' : 'Leave the time blank for the end of the day.'}</Text>
						</View>}
						<Card>
							<SectionTitle title="Checklist" detail={type === 'habit' ? 'Finish the steps to check in. They reset each time.' : 'Finish these steps before checking off the task.'} />
							{subgoals.map((item, index) => <View key={item.id} style={styles.inputRow}>
								<TextInput accessibilityLabel={`Step ${index + 1}`} value={item.title} style={[styles.input, styles.step]}
									onChangeText={value => setSubgoals(current => current.map(step => step.id === item.id ? { ...step, title: value } : step))} />
								<CuePressable accessibilityRole="button" accessibilityLabel={'Remove step ' + item.title} style={styles.remove}
									onPress={() => setSubgoals(current => current.filter(step => step.id !== item.id))}>
									<ShellIcon name="close" color={colors.muted} size={20} />
								</CuePressable>
							</View>)}
							<View style={styles.inputRow}>
								<TextInput ref={stepInput} accessibilityLabel="New checklist step" value={subgoalTitle} onChangeText={setSubgoalTitle}
									onSubmitEditing={addSubgoal} returnKeyType="next" submitBehavior="submit" placeholder="Add a step" placeholderTextColor={colors.muted} style={[styles.input, styles.step]} />
								<ActionButton compact tone="secondary" label="Add" accessibilityLabel="Add checklist step" disabled={!subgoalTitle.trim()} onPress={addSubgoal} />
							</View>
						</Card>
						<CuePressable accessibilityRole="button" accessibilityState={{ expanded: advanced }} onPress={() => setAdvanced(!advanced)} style={styles.options}>
							<View style={styles.step}>
								<Text style={uiStyles.body}>More options</Text>
								<Text style={uiStyles.muted}>{lockIn ? 'Notes, category, difficulty and estimates' : 'Notes, category, difficulty, estimates and challenges'}</Text>
							</View>
							<ShellIcon name={advanced ? 'up' : 'down'} size={18} color={colors.gold} />
						</CuePressable>
						{advanced && <>
							<Field label="Notes" value={description} onChangeText={setDescription} placeholder="Add helpful details" multiline />
							{type === 'habit' && <Field label="First deadline (optional)" value={dueAt} onChangeText={setDueAt} editable={!dueLocked} placeholder="YYYY-MM-DD HH:MM" />}
							<Card>
								<SectionTitle title="Effort" />
								{type === 'task' && <Field label="Estimated minutes" value={estimatedMinutes} onChangeText={setEstimatedMinutes} keyboardType="number-pad" />}
								<Field label="Estimated Pomodoros" value={estimatedPomodoros} onChangeText={setEstimatedPomodoros} keyboardType="number-pad" />
							</Card>
							<ChoiceSection title="Difficulty" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
							<ChoiceSection title="Category" options={categories} value={category} onChange={setCategory} />
							{!lockIn && <Card accent="violet">
								<SectionTitle title="Challenge" detail="Premium challenges scale with difficulty. Harvest doubles non-Shard rewards and adds 1–3 extra Shards. Quantum adds 4–12 Quarks." />
								<View style={uiStyles.wrap}>{CHALLENGES.map(item => {
									const harvestUnavailable = (item === 'harvest' || item === 'both') && difficulty === 'trivial';
									const quantumUnavailable = (item === 'quantum' || item === 'both') && (quantumLocked || ['trivial', 'easy'].includes(difficulty));
									return <Chip key={item} label={challengeLabel(item, difficulty)} selected={challenge === item} disabled={(item !== 'none' && !isPremium) || harvestUnavailable || quantumUnavailable} onPress={() => setChallenge(item)} />;
								})}</View>
								{!isPremium ? <Text style={uiStyles.muted}>Dragon Pact Premium is required to enable challenges.</Text> : null}
								{quantumLocked ? <Text style={uiStyles.muted}>Quantum Challenge unlocks at Milestone 6.</Text> : null}
							</Card>}
						</>}
					</ScrollView>
					<View style={styles.footer}>
						{error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
						<ActionButton label={existing ? 'Save changes' : `Add ${type}`} onPress={save} />
					</View>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</Modal>
	);
}

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
	const { label, multiline, style, ...inputProps } = props;
	return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} {...inputProps} multiline={multiline} placeholderTextColor={colors.muted} style={[styles.input, multiline && styles.multiline, style]} /></View>;
}

function ChoiceSection<T extends string>({ title, options, value, onChange }: { title: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
	return <Card><SectionTitle title={title} /><View style={uiStyles.wrap}>{options.map(option => <Chip key={option} label={option.replace('-', ' ')} selected={value === option} onPress={() => onChange(option)} />)}</View></Card>;
}

const styles = StyleSheet.create({
	heading: { fontFamily: appFonts.display, fontSize: 29, color: colors.ink },
	safeArea: { flex: 1, backgroundColor: colors.canvas },
	top: { paddingHorizontal: space.lg, paddingTop: space.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
	content: { padding: space.lg, gap: space.md, paddingBottom: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },
	footer: { width: '100%', alignSelf: 'center', maxWidth: 640, padding: space.md, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
	field: { gap: space.xs },
	label: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6 },
	input: { fontSize: 16, minHeight: 46, borderRadius: radius.medium, backgroundColor: colors.surfaceRaised, borderColor: colors.line, borderWidth: 1, color: colors.ink, fontFamily: appFonts.regular, paddingHorizontal: 14, paddingVertical: 10 },
	multiline: { minHeight: 92, textAlignVertical: 'top' },
	inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	step: { flex: 1, minWidth: 0 },
	remove: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
	options: { flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md, backgroundColor: colors.surface, borderRadius: radius.medium },
	error: { color: colors.danger, fontFamily: appFonts.semibold, fontSize: 12, lineHeight: 18 },
});
