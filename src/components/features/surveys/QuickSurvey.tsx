import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { PillarPicker } from '@/components/pages/earth/FocusPlan';
import { focusTime } from '@/components/pages/earth/living/week';
import { plannerSection, rankGoals } from '@/components/pages/earth/planner';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SurveyKind } from '@/store/store-productivity/createSurveySlice';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { GoalArchetype } from '@/types/goals.types';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuickMood } from './QuickMood';
import { submitQuickSurvey } from './quick-actions';

const { colors, radius, space } = dragonTheme;

interface QuickSurveyProps {
	kind: SurveyKind;
	mood: string;
	setMood: (value: string) => void;
	reflection: string;
	setReflection: (value: string) => void;
	onClose: () => void;
	onGuided: () => void;
}

export function QuickSurvey({ kind, mood, setMood, reflection, setReflection, onClose, onGuided }: QuickSurveyProps) {
	const { activeSession, checkOutCompleted } = useProductivityStore(state => state.surveys);
	const goals = useProductivityStore(state => state.goals);
	const { pinnedGoalIds, dailyFocusDate, dailyFocusedSeconds } = useProductivityStore(state => state.pomodoro);
	const { enabledQuestions: enabled, emotions } = useProductivityStore(state => state.surveyPreferences);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const morning = kind === 'check-in';
	const previous = checkOutCompleted ? undefined : activeSession.checkIn;
	const last = useProductivityStore(state => state.surveys.archived[0]);
	const now = new Date();
	const yesterday = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
	const note = morning ? !previous && last?.date === yesterday && last.checkOut?.reflection : previous?.reflection;
	const [priority, setPriority] = useState(previous?.priorityGoalId);
	const [newTask, setNewTask] = useState('');
	const [pillar, setPillar] = useState<GoalArchetype>();
	const [completed, setCompleted] = useState<string[]>([]);
	const [expanded, setExpanded] = useState(false);
	const [showFinished, setShowFinished] = useState(false);
	const [writing, setWriting] = useState(!!reflection);
	const [error, setError] = useState('');
	const saving = useRef(false);
	const day = localDay(now);
	const today = rankGoals([...goals.incompleteTasks, ...goals.incompleteHabits], pinnedGoalIds, now)
		.filter(goal => plannerSection(goal, now) !== 'Upcoming');
	const suggested = today.find(goal => goal.id === previous?.priorityGoalId);
	const choices = suggested ? [suggested, ...today.filter(goal => goal !== suggested)] : today;
	const finished = morning ? [] : [...goals.completed, ...goals.archived].filter(goal =>
		goal.type !== 'special-habit' && goal.completedAt && localDay(new Date(goal.completedAt)) === day);
	const seconds = dailyFocusDate === day ? dailyFocusedSeconds : 0;
	const count = finished.length + completed.length;
	const collect = !morning && !lockedIn && (completed.length > 0 || goals.pendingHarvestIds.length > 0);
	const showChoices = enabled['review-goals'] && choices.length > 0;
	const showTask = morning && enabled['create-task'];
	const shortList = choices.filter((goal, index) => index < 3 || (morning ? priority === goal.id : completed.includes(goal.id)));
	const canSwitch = !newTask.trim() && !completed.length && priority === previous?.priorityGoalId;
	const label = morning ? previous ? 'Save changes' : 'Check in' : collect ? 'Check out & collect' : 'Check out';
	const save = () => {
		if (saving.current) return;
		saving.current = true;
		const warning = submitQuickSurvey({
			kind, sessionId: activeSession.id, mood, reflection, newTask, pillar,
			priorityGoalId: priority, completedIds: completed,
		});
		if (!warning) {
			onClose();
			return;
		}
		saving.current = false;
		setError(warning);
	};
	const choose = (id: string) => {
		setError('');
		if (morning) {
			setPriority(priority === id ? undefined : id);
		} else {
			setCompleted(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
		}
	};

	return <SafeAreaView style={styles.safe}>
		<Scenery dim />
		<KeyboardAvoidingView style={styles.shell} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
			<View style={styles.bar}>
				<CuePressable accessibilityRole="button" accessibilityLabel="Exit survey" onPress={onClose} style={styles.touch}>
					<ShellIcon name="close" size={20} color={colors.ink} />
				</CuePressable>
				<Text style={styles.barTitle}>{morning ? 'Check-in' : 'Check-out'}</Text>
				{canSwitch ? <CuePressable accessibilityRole="button" accessibilityLabel="Open guided survey" style={[styles.link, styles.mode]} onPress={onGuided}>
					<ShellIcon name="book" size={16} color={colors.gold} />
					<Text style={styles.action}>Guided</Text>
				</CuePressable> : <View style={styles.touch} />}
			</View>
			<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<View style={styles.intro}>
					<View style={styles.date}>
						<ShellIcon name={morning ? 'sun' : 'moon'} color={colors.gold} size={19} />
						<Text style={styles.dateText}>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
					</View>
					<Text accessibilityRole="header" style={styles.title}>{morning ? showChoices || showTask ? 'What comes first?' : 'Start your day' : 'Your day in review'}</Text>
					<Text style={uiStyles.muted}>{morning
						? showChoices || showTask ? 'Pick one priority for Focus, or leave it open.' : 'Answer as much or as little as you like.'
						: focusTime(seconds) + ' focused  ·  ' + count + (count === 1 ? ' goal done' : ' goals done')}</Text>
				</View>
				{!morning && enabled['review-goals'] && finished.length > 0 && <View>
					<CuePressable accessibilityRole="button" accessibilityState={{ expanded: showFinished }} onPress={() => setShowFinished(!showFinished)} style={styles.link}>
						<ShellIcon name="check" size={16} color={colors.green} />
						<Text style={styles.action}>{showFinished ? 'Hide completed goals' : 'See what you finished'}</Text>
						<ShellIcon name={showFinished ? 'up' : 'down'} size={14} color={colors.gold} />
					</CuePressable>
					{showFinished && finished.map(goal => <Text key={goal.id} style={uiStyles.body}>{goal.title}</Text>)}
				</View>}
				{enabled.journal && !!note && <View style={styles.note}>
					<Text style={styles.action}>{morning ? 'From yesterday' : 'From check-in'}</Text>
					<Text style={uiStyles.body} numberOfLines={3}>{note}</Text>
				</View>}
				{(showChoices || showTask) && <View style={styles.group}>
					{showChoices && !morning && <Text style={styles.heading}>Anything else you finished?</Text>}
					{showChoices && (expanded ? choices : shortList).map(goal => {
						const selected = morning ? !newTask.trim() && priority === goal.id : completed.includes(goal.id);
						const blocked = !morning && goal.subgoals.some(item => !item.completedAt);
						return <CuePressable key={goal.id} accessibilityRole="checkbox" cue="select" disabled={blocked}
							accessibilityState={{ checked: selected, disabled: blocked }} onPress={() => choose(goal.id)}
							style={[styles.choice, selected && styles.selected]}>
							<View style={[styles.box, morning && styles.round, selected && styles.filled]}>
								{selected && <ShellIcon name="check" size={14} color={colors.canvas} />}
							</View>
							<View style={styles.copy}>
								<Text style={styles.name} numberOfLines={2}>{goal.title}</Text>
								{blocked ? <Text style={uiStyles.muted}>Finish the checklist in Planner first</Text>
									: !morning && goal === suggested && <Text style={styles.action}>Today’s priority</Text>}
							</View>
						</CuePressable>;
					})}
					{showChoices && (expanded || choices.length > shortList.length) && <CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
						onPress={() => setExpanded(!expanded)} style={styles.link}>
						<Text style={styles.action}>{expanded ? 'Show less' : 'All ' + choices.length + ' goals'}</Text>
						<ShellIcon name={expanded ? 'up' : 'down'} color={colors.gold} size={15} />
					</CuePressable>}
					{showTask && <View style={styles.choice}>
						<ShellIcon name="add" color={colors.gold} size={19} />
						<TextInput accessibilityLabel="New priority task" value={newTask} placeholder={showChoices ? 'Or add a new task' : 'Add a task for today'}
							style={[styles.field, styles.copy]} placeholderTextColor={colors.muted} maxLength={100} returnKeyType="done"
							onChangeText={text => { setError(''); setNewTask(text); }} />
					</View>}
					{showTask && !!newTask.trim() && <PillarPicker value={pillar ?? 'personal'} onChange={setPillar} />}
				</View>}
				{enabled.mood && <QuickMood emotions={emotions} mood={mood} onChange={setMood} />}
				{enabled.journal && (writing ? <TextInput accessibilityLabel="Reflection" multiline value={reflection} onChangeText={setReflection}
					placeholder={morning ? 'A note for later today' : 'What would help tomorrow?'} placeholderTextColor={colors.muted} style={[styles.field, styles.journal]} />
					: <CuePressable style={styles.link} accessibilityRole="button" onPress={() => setWriting(true)}>
						<ShellIcon name="edit" color={colors.gold} size={16} /><Text style={styles.action}>Add a note</Text>
					</CuePressable>)}
			</ScrollView>
			<View style={styles.footer}>
				{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
				{collect && <Text style={styles.collect}>Collects all pending rewards. Completed goals become final.</Text>}
				<ActionButton label={label} cue="select" onPress={save} />
			</View>
		</KeyboardAvoidingView>
	</SafeAreaView>;
}

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	shell: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 560 },
	bar: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
	mode: { alignSelf: 'center', minWidth: 76, justifyContent: 'flex-end' },
	touch: { width: 76, minHeight: 44, justifyContent: 'center' },
	barTitle: { fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
	action: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13 },
	content: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xl, gap: space.lg },
	intro: { gap: space.xs },
	date: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	dateText: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	title: { fontFamily: appFonts.bold, fontSize: 25, color: colors.ink },
	group: { gap: space.sm },
	heading: { fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	note: { paddingLeft: space.md, borderLeftColor: colors.gold, borderLeftWidth: 2, gap: space.xs },
	choice: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.medium, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, paddingHorizontal: space.md, minHeight: 50 },
	box: { borderColor: colors.muted, borderWidth: 1.5, width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
	round: { borderRadius: 10 },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
	filled: { backgroundColor: colors.gold, borderColor: colors.gold },
	copy: { flex: 1, minWidth: 0, paddingVertical: space.sm },
	name: { fontFamily: appFonts.medium, color: colors.ink, fontSize: 15 },
	field: { fontFamily: appFonts.regular, color: colors.ink, fontSize: 15, minHeight: 46 },
	journal: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.medium, backgroundColor: colors.surface, padding: space.md, minHeight: 90, textAlignVertical: 'top' },
	footer: { padding: space.lg, gap: space.sm },
	collect: { fontFamily: appFonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
	error: { color: colors.crimsonBright, fontFamily: appFonts.medium, fontSize: 13 },
});
