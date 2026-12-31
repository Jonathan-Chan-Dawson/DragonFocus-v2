import { launchFocus } from '@/features/focus/launch';
import { CarryForward } from './CarryForward';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { PillarPicker } from '@/components/pages/earth/FocusPlan';
import { GoalEditorModal, type EditorTarget } from '@/components/pages/earth/GoalEditorModal';
import { focusTime } from '@/components/pages/earth/living/week';
import { plannerSection, rankGoals, shiftDate } from '@/components/pages/earth/planner';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { SurveyArtwork } from './SurveyArtwork';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { isHardMode } from '@/data/calculations/formula-resources';
import { DRAGON_QUOTES } from '@/data/statistics-data/dragon-quotes';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SurveyQuestionId } from '@/store/store-productivity/createSurveyPreferencesSlice';
import type { SurveyKind } from '@/store/store-productivity/createSurveySlice';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import type { GoalArchetype } from '@/types/goals.types';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { QuickMood } from './QuickMood';
import { CompletedGoals, SurveyGoals } from './SurveyGoals';
import { submitSurvey, surveyStepAction, surveySteps } from './quick-actions';

const { colors, radius, space } = dragonTheme;
const closeSurvey = () => router.canGoBack() ? router.back() : router.replace('/(_tabs)/earth?tab=command');
const toggle = (ids: string[], id: string) => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
const stepAnchor = (questions: SurveyQuestionId[]) => questions.find(question => question !== 'advice' && question !== 'create-habit') ?? questions[0];

function useSurveyBack(previous: SurveyQuestionId | undefined, changeStep: (step: SurveyQuestionId) => void, exit: () => void) {
	useFocusEffect(useCallback(() => {
		if (Platform.OS !== 'android') return;
		const back = BackHandler.addEventListener('hardwareBackPress', () => {
			if (previous) changeStep(previous);
			else exit();
			return true;
		});
		return () => back.remove();
	}, [previous, exit, changeStep]));
}

export function SurveyPage({ kind }: { kind: SurveyKind }) {
	const { activeSession, checkOutAvailable, checkOutCompleted, checkInCompleted } = useProductivityStore(state => state.surveys);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const required = useAppStore(state => state.requireDailyCheckIn) || isHardMode(mode);
	const blocked = kind === 'check-out' && (checkOutCompleted || (required && (!checkInCompleted || !checkOutAvailable)));

	return <SafeAreaView style={styles.safe}>
		{blocked ? <View style={[styles.shell, styles.blocked]}>
			<Text style={styles.title}>{checkOutCompleted ? 'Check-out complete' : 'Check in first'}</Text>
			<Text style={uiStyles.muted}>{checkOutCompleted ? 'Today’s reflection is saved.' : 'You can leave every answer blank.'}</Text>
			{!checkOutCompleted && <ActionButton label="Go to check-in" onPress={() => router.replace('/check-in-survey')} />}
			<ActionButton tone="quiet" label="Close" onPress={closeSurvey} />
		</View> : <SurveyForm key={activeSession.id} kind={kind} />}
	</SafeAreaView>;
}

function SurveyForm({ kind }: { kind: SurveyKind }) {
	const { activeSession, checkOutCompleted, archived, getQuote, getAdvice, saveDraft } = useProductivityStore(state => state.surveys);
	const goals = useProductivityStore(state => state.goals);
	const pinnedGoalIds = useProductivityStore(state => state.pomodoro.pinnedGoalIds);
	const dailyFocusDate = useProductivityStore(state => state.pomodoro.dailyFocusDate);
	const dailyFocusedSeconds = useProductivityStore(state => state.pomodoro.dailyFocusedSeconds);
	const available = useProductivityStore(state => state.pomodoro.status === 'idle');
	const minutes = useProductivityStore(state => state.pomodoro.preferredMinutes);
	const preferences = useProductivityStore(state => state.surveyPreferences);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const compact = useWindowDimensions().width < 360;
	const minimal = useMinimalArtwork();
	const scenery = useAppStore(state => state.showScenery) && !minimal && !lockedIn;
	const morning = kind === 'check-in';
	const previous = checkOutCompleted ? undefined : activeSession.checkIn;
	const initial = morning ? previous : undefined;
	const [resume] = useState(() => useProductivityStore.getState().surveys.drafts[kind]);
	const [initialPriority] = useState(() => {
		const active = [...goals.incompleteTasks, ...goals.incompleteHabits];
		const source = previous ? [previous.priorityGoalId] : [activeSession.suggestedGoalId, ...pinnedGoalIds];
		return source.find(id => active.some(goal => goal.id === id));
	});
	const [carry, setCarry] = useState(() => goals.incompleteTasks.find(goal => goal.id === resume?.carry)?.id);
	const [extras, setExtras] = useState(preferences.guidedByDefault);
	const [anchor, setAnchor] = useState<SurveyQuestionId>();
	const [mood, setMood] = useState(resume?.mood ?? initial?.mood ?? '');
	const [reflection, setReflection] = useState(resume?.reflection ?? initial?.reflection ?? '');
	const [priority, setPriority] = useState(() => resume ? [...goals.incompleteTasks, ...goals.incompleteHabits].find(goal => goal.id === resume.priority)?.id : initialPriority);
	const [newTask, setNewTask] = useState(resume?.newTask ?? '');
	const [prioritizeNewTask, setPrioritizeNewTask] = useState(resume?.prioritizeNewTask ?? true);
	const [pillar, setPillar] = useState<GoalArchetype | undefined>(resume?.pillar);
	const [editor, setEditor] = useState<EditorTarget>();
	const [goalsAdded, setGoalsAdded] = useState(resume?.goalsAdded ?? 0);
	const [completed, setCompleted] = useState<string[]>(() => resume?.completed.filter(id => [...goals.incompleteTasks, ...goals.incompleteHabits].some(goal => goal.id === id)) ?? []);
	const [undoIds, setUndoIds] = useState<string[]>(() => resume?.undoIds.filter(id => goals.completed.some(goal => goal.id === id)) ?? []);
	const [writing, setWriting] = useState(false);
	const [error, setError] = useState('');
	const saving = useRef(false);
	const [advice] = useState(() => getAdvice(1)[0]);
	const [quotes] = useState(() => {
		const available = getQuote(undefined, preferences.quoteCount);
		const fallback = DRAGON_QUOTES.map(text => ({ id: text, text, author: 'Dragon Focus' }));
		return [...available, ...fallback].slice(0, preferences.quoteCount);
	});

	const now = new Date();
	const day = localDay(now);
	const note = morning ? !previous && archived[0]?.date === localDay(shiftDate(now, -1)) && archived[0].checkOut?.reflection : previous?.reflection;
	const today = rankGoals([...goals.incompleteTasks, ...goals.incompleteHabits], pinnedGoalIds, now)
		.filter(goal => plannerSection(goal, now) !== 'Upcoming' || priority === goal.id || completed.includes(goal.id));
	const suggested = today.find(goal => goal.id === initialPriority);
	const choices = suggested ? [suggested, ...today.filter(goal => goal !== suggested)] : today;
	const pending = morning ? [] : goals.completed.filter(goal => goal.type !== 'special-habit');
	const finished = morning ? [] : goals.archived.filter(goal => goal.type !== 'special-habit' && goal.completedAt && localDay(new Date(goal.completedAt)) === day);
	// Pending completions are still reversible, even with optional goal prompts turned off.
	const review = preferences.enabledQuestions['review-goals'] ? [...pending, ...finished] : pending;
	const steps = surveySteps(kind, preferences, extras, choices.length + review.length > 0);
	const index = anchor ? Math.max(0, steps.findIndex(step => step.includes(anchor))) : 0;
	const questions = steps[index];
	const first = index === 0;
	const last = index === steps.length - 1;
	const guided = preferences.layout === 'guided';
	const reviewing = questions.includes('review-goals') || (!preferences.enabledQuestions['review-goals'] && first);
	const accent = morning ? colors.gold : '#D7BAFF';
	const stepAction = surveyStepAction(questions, { mood, reflection, priority, newTask, goalsAdded, completed, undoIds, carry });
	const title = !questions.some(id => id !== 'advice') ? morning ? 'Start your day' : 'Close your day'
		: guided && questions.includes('mood') ? 'Your mood'
		: guided && questions.includes('journal') ? 'Leave a note'
		: guided && questions.some(id => id === 'create-habit' || id === 'create-task' || id === 'review-goals')
			? morning ? 'Plan your day' : 'Review your goals'
			: morning ? previous ? 'Update your plan' : 'Today’s priority' : 'Today in review';
	const previousStep = !first ? stepAnchor(steps[index - 1]) : undefined;
	const changeStep = useCallback((question?: SurveyQuestionId) => {
		Keyboard.dismiss();
		setAnchor(question);
	}, []);
	const dirty = mood !== (initial?.mood ?? '') || reflection !== (initial?.reflection ?? '') ||
		priority !== initialPriority || !!newTask.trim() || completed.length > 0 || undoIds.length > 0 || !!carry || goalsAdded > 0;
	const draft = useMemo(() => dirty ? { mood, reflection, priority, newTask, prioritizeNewTask, pillar, completed, undoIds, carry, goalsAdded } : undefined,
		[dirty, mood, reflection, priority, newTask, prioritizeNewTask, pillar, completed, undoIds, carry, goalsAdded]);
	const keepDraft = useCallback(() => {
		if (!saving.current) saveDraft(activeSession.id, kind, draft);
	}, [activeSession.id, draft, kind, saveDraft]);
	useEffect(() => {
		const timeout = setTimeout(keepDraft, 400);
		return () => clearTimeout(timeout);
	}, [keepDraft]);
	useEffect(() => {
		const subscription = AppState.addEventListener('change', state => {
			if (state !== 'active') keepDraft();
		});
		return () => subscription.remove();
	}, [keepDraft]);
	const exit = useCallback(() => { keepDraft(); closeSurvey(); }, [keepDraft]);
	useSurveyBack(previousStep, changeStep, exit);
	const seconds = dailyFocusDate === day ? dailyFocusedSeconds : 0;
	const count = finished.length + completed.length + pending.filter(goal => !undoIds.includes(goal.id) && goal.completedAt && localDay(new Date(goal.completedAt)) === day).length;
	const collect = !morning && !lockedIn && (completed.length > 0 || goals.pendingHarvestIds.some(id => !undoIds.includes(id)));
	const newPriority = !!newTask.trim() && prioritizeNewTask;
	const promptHint = questions.includes('create-task') || (questions.includes('review-goals') && choices.length)
		? initialPriority && initialPriority === activeSession.suggestedGoalId && !previous ? 'Continue yesterday’s task or choose another.' : 'Choose a priority or leave it open.'
		: 'All answers are optional.';
	const label = morning ? previous ? 'Save changes' : 'Check in' : collect ? 'Check out & collect' : 'Check out';
	const save = (focus = false) => {
		if (saving.current) return;
		saving.current = true;
		const warning = submitSurvey({
			kind, sessionId: activeSession.id, mood, reflection, newTask, pillar, goalsAdded,
			priorityGoalId: priority, prioritizeNewTask, completedIds: completed, undoIds, carry,
		});
		if (!warning) {
			if (focus && morning) {
				const id = useProductivityStore.getState().surveys.activeSession.checkIn?.priorityGoalId;
				if (launchFocus({ goalIds: id ? [id] : [], replace: true })) return;
			}
			return closeSurvey();
		}
		saving.current = false;
		const target = morning ? 'create-task' : 'review-goals';
		if (steps.some(step => step.includes(target))) changeStep(target);
		setError(warning);
	};
	const choose = (id: string) => {
		setError('');
		if (morning) {
			setPriority(!newPriority && priority === id ? undefined : id);
			setPrioritizeNewTask(false);
		} else {
			if (carry === id) setCarry(undefined);
			setCompleted(current => toggle(current, id));
		}
	};
	const quoteList = extras && <View style={styles.group}>
		{quotes.map(quote => <View key={quote.id} style={styles.note}>
			<Text style={uiStyles.body}>“{quote.text}”</Text>
			<Text style={styles.action}>— {quote.author}</Text>
		</View>)}
	</View>;

	return <KeyboardAvoidingView style={styles.shell} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
		<View style={styles.bar}>
			<CuePressable accessibilityRole="button" accessibilityLabel={dirty ? "Save draft and close" : "Exit survey"} onPress={exit} style={styles.touch}>
				<ShellIcon name="close" size={20} color={colors.ink} />
			</CuePressable>
			<Text style={styles.barTitle}>{morning ? 'Check-in' : 'Check-out'}</Text>
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded: extras }} style={styles.link}
				onPress={() => setExtras(!extras)}>
				<Text style={styles.action}>{extras ? 'Fewer prompts' : 'More prompts'}</Text>
				<ShellIcon name={extras ? 'up' : 'down'} color={colors.gold} size={15} />
			</CuePressable>
		</View>
		<ScrollView key={index} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
			<View style={[styles.intro, scenery && styles.landscape, compact && styles.compactIntro]}>
				{scenery && <SurveyArtwork morning={morning} />}
				<View style={[styles.date, scenery && styles.copy]}>
					<ShellIcon name={morning ? 'sun' : 'moon'} color={accent} size={19} />
					<Text style={[styles.dateText, { color: accent }]}>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
				</View>
				<Text accessibilityRole="header" style={[styles.title, scenery && styles.copy, compact && styles.compactTitle]}>{title}</Text>
				<Text style={[uiStyles.muted, scenery && styles.caption]}>{morning ? promptHint
					: focusTime(seconds) + ' focused  ·  ' + count + (count === 1 ? ' goal done' : ' goals done')}</Text>
				{steps.length > 1 && <View style={styles.track} accessibilityRole="progressbar" accessibilityLabel={`Survey progress, step ${index + 1} of ${steps.length}`}
					accessibilityValue={{ min: 0, now: index + 1, max: steps.length }}>
					<Text style={[styles.step, { color: accent }]}>Step {index + 1} of {steps.length}</Text>
					{steps.map((step, i) => <View key={stepAnchor(step)} style={[styles.segment, i <= index && { backgroundColor: accent }]} />)}
				</View>}
			</View>
			{morning && first && suggested?.type === 'task' && suggested.nextFocusNote && <View style={styles.note}>
				<Text style={styles.action}>Pick up where you left off</Text>
				<Text style={uiStyles.body}>{suggested.title} · {suggested.nextFocusNote}</Text>
			</View>}
			{first && preferences.quotePosition === 'start' && quoteList}
			{!morning && reviewing && <CompletedGoals goals={review} undoIds={undoIds}
				onToggle={id => { setError(''); setUndoIds(current => toggle(current, id)); }} />}
			{questions.map(question => {
				switch (question) {
					case 'mood':
						return <View key={question} style={styles.group}>
							<QuickMood emotions={preferences.emotions} mood={mood} onChange={setMood} />
							{!!mood && !lockedIn && !archived.length && !previous?.mood && <Text style={uiStyles.muted}>Saving your mood adds it to the Journal and can calm your dragon’s Fury.</Text>}
						</View>;
					case 'create-task':
						return <View key={question} style={styles.group}>
							<View style={styles.inputRow}>
								<ShellIcon name="edit" color={colors.muted} size={19} />
								<TextInput accessibilityLabel="New priority task" value={newTask} placeholder="What comes first today?"
									style={[styles.field, styles.entry]} placeholderTextColor={colors.muted} maxLength={100} returnKeyType="done"
									onChangeText={text => {
										if (!newTask.trim()) setPrioritizeNewTask(true);
										setError('');
										setNewTask(text);
									}} />
							</View>
							{!!newTask.trim() && <>
								<CuePressable accessibilityRole="checkbox" accessibilityState={{ checked: prioritizeNewTask }} style={styles.link}
									onPress={() => setPrioritizeNewTask(!prioritizeNewTask)}>
									<ShellIcon name={prioritizeNewTask ? 'check' : 'add'} color={colors.gold} size={16} />
									<Text style={styles.action}>Make this my Focus priority</Text>
								</CuePressable>
								<PillarPicker value={pillar} onChange={setPillar} onClear={() => setPillar(undefined)} />
							</>}
							{extras && <ActionButton compact tone="quiet" label="Add a separate task" onPress={() => setEditor({ kind: 'create', type: 'task' })} />}
						</View>;
					case 'create-habit':
						return <View key={question} style={styles.group}>
							<Text style={styles.heading}>What would you like to repeat?</Text>
							<ActionButton compact tone="quiet" label="Add a habit" onPress={() => setEditor({ kind: 'create', type: 'habit' })} />
						</View>;
					case 'review-goals':
						return <SurveyGoals key={question} morning={morning} goals={choices} priority={newPriority ? undefined : priority}
							completed={completed} onChoose={choose} onEdit={goal => setEditor({ kind: 'edit', goal })} />;
					case 'advice':
						return <View key={question} style={styles.advice}>
							<Text style={styles.action}>{morning ? 'A thought for today' : 'Before you rest'}</Text>
							<Text style={uiStyles.body}>{advice}</Text>
							{!!preferences.adviceCategories.length && <Text style={uiStyles.muted}>{preferences.adviceCategories.join(' · ')}</Text>}
						</View>;
					case 'journal':
						return <View key={question} style={styles.group}>
							{!!note && <View style={styles.note}>
								<Text style={styles.action}>{morning ? 'From yesterday' : 'From check-in'}</Text>
								<Text style={uiStyles.body} numberOfLines={extras ? undefined : 3}>{note}</Text>
							</View>}
							{(guided || extras) && <Text style={styles.heading}>{morning ? 'What would make today worthwhile?' : 'What would you like to remember tomorrow?'}</Text>}
							{guided || writing || extras || !!reflection ? <TextInput autoFocus={writing} accessibilityLabel="Reflection" multiline value={reflection} onChangeText={setReflection}
								placeholder={morning ? 'A note for later today' : 'A note for tomorrow'} placeholderTextColor={colors.muted} style={[styles.field, styles.entry, styles.journal]} />
								: <CuePressable style={styles.link} accessibilityRole="button" onPress={() => setWriting(true)}>
									<ShellIcon name="edit" color={colors.gold} size={16} /><Text style={styles.action}>Add a note</Text>
								</CuePressable>}
						</View>;
				}
			})}
			{!morning && questions.includes('review-goals') && <CarryForward tasks={choices.filter(goal => goal.type === 'task' && !completed.includes(goal.id))}
				selected={carry} onChange={setCarry} />}
			{last && preferences.quotePosition === 'end' && quoteList}
		</ScrollView>
		<View style={styles.footer}>
			{!error && last && !morning && !previous && <Text style={styles.collect}>Checking out skips today’s check-in.</Text>}
			{!error && !last && dirty && <Text style={styles.collect}>Close to keep your draft until midnight.</Text>}
			{!error && last && guided && steps.length > 1 && stepAction === 'Skip' && !collect &&
				<Text style={styles.collect}>You can finish without answering this step.</Text>}
			{last && morning && available && !lockedIn && (newPriority || priority) && <ActionButton tone="secondary" icon="play"
				label={'Save & focus · ' + minutes + ' min'} onPress={() => save(true)} />}
			{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
			{last && collect && <Text style={styles.collect}>Collects all pending rewards and makes completions final.</Text>}
			<View style={uiStyles.row}>
				{previousStep && <ActionButton label="Back" tone="quiet" icon="left" onPress={() => changeStep(previousStep)} />}
				<View style={styles.primary}>
					{last ? <ActionButton icon="check" label={label} cue="select" onPress={() => save()} />
						: <ActionButton label={stepAction} icon="right" onPress={() => changeStep(stepAnchor(steps[index + 1]))} />}
				</View>
			</View>
		</View>
		{editor && <GoalEditorModal target={editor} customCategories={preferences.customGoalCategories}
			onSaved={() => {
				setError('');
				if (editor.kind === 'create') setGoalsAdded(value => value + 1);
			}} onClose={() => setEditor(undefined)} />}
	</KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	shell: { flex: 1, alignSelf: 'center', width: '100%', maxWidth: 560 },
	blocked: { justifyContent: 'center', gap: space.lg, padding: space.xl },
	bar: { minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, borderBottomWidth: 1, borderColor: colors.line },
	touch: { width: 44, minHeight: 44, justifyContent: 'center' },
	barTitle: { flex: 1, fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
	action: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13 },
	content: { paddingHorizontal: space.lg, paddingBottom: space.xl, gap: space.lg },
	intro: { overflow: 'hidden', backgroundColor: colors.canvasRaised, gap: space.xs, marginHorizontal: -space.lg, padding: space.lg },
	landscape: { minHeight: 158, justifyContent: 'flex-end' },
	compactIntro: { paddingVertical: space.md },
	compactTitle: { width: '76%', fontSize: 22, textShadowRadius: 4, textShadowColor: colors.canvas },
	copy: { width: '84%', textShadowRadius: 5, textShadowColor: colors.canvas },
	caption: { marginTop: space.sm, color: colors.ink, textShadowColor: '#090710', textShadowRadius: 4 },
	date: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	dateText: { flex: 1, color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	title: { fontFamily: appFonts.display, fontSize: 26, color: colors.ink },
	step: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12 },
	track: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs },
	segment: { flex: 1, height: 4, backgroundColor: colors.lineStrong, borderRadius: radius.pill },
	primary: { flex: 1 },
	group: { gap: space.sm },
	heading: { fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	note: { paddingLeft: space.md, borderLeftColor: colors.gold, borderLeftWidth: 2, gap: space.xs },
	advice: { borderRadius: radius.medium, backgroundColor: colors.surface, padding: space.md, gap: space.xs },
	inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.medium, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, paddingHorizontal: space.md, minHeight: 50 },
	field: { flex: 1, minWidth: 0, fontFamily: appFonts.regular, color: colors.ink, fontSize: 15, minHeight: 46, paddingVertical: space.sm },
	entry: { fontSize: 16 },
	journal: { flex: 0, borderRadius: radius.medium, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, padding: space.md, minHeight: 124, textAlignVertical: 'top' },
	footer: { padding: space.lg, gap: space.sm, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.canvasRaised },
	collect: { fontFamily: appFonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
	error: { color: colors.crimsonBright, fontFamily: appFonts.medium, fontSize: 13 },
});
