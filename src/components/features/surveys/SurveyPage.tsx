import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { ActionButton, Card, Chip, EmptyState, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { SurveyGoalEditor } from '@/components/features/surveys/SurveyGoalEditor';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { canUndoCompletion } from '@/store/store-productivity/habit-schedule';
import type { SurveyKind, SurveyRewardSummary } from '@/store/store-productivity/createSurveySlice';
import { useAppStore } from '@/store/useAppStore';
import { useStatsStore } from '@/store/useStatsStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { Goal } from '@/types/goals.types';
import type { GameMode } from '@/types/world.types';
import { formatDecimal } from '@/utils/decimal';
import { QuickSurvey } from './QuickSurvey';
import { rewardTotal } from './quick-actions';
import { isFuryPaused } from '@/data/calculations/formula-resources';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

const { colors, radius, space } = dragonTheme;
const MOOD_ICONS: Record<string, ShellIconName> = {
	excited: 'spark', surprised: 'star', shocked: 'energy', enraged: 'fire', disgusted: 'wind',
	fulfilled: 'heart', calm: 'waves', content: 'sun', uneasy: 'cloud', confused: 'wind', anxious: 'anomaly',
	serene: 'leaf', sleepy: 'moon', bored: 'haze', drained: 'cloud', despair: 'rain',
	great: 'spark', good: 'sun', okay: 'leaf', meh: 'haze', down: 'cloud', sad: 'rain', angry: 'fire', tired: 'moon',
};
const MOOD_GROUPS = [
	{ label: 'High energy', values: ['excited', 'surprised', 'shocked', 'enraged', 'disgusted'] },
	{ label: 'Medium energy', values: ['fulfilled', 'calm', 'content', 'uneasy', 'confused', 'anxious'] },
	{ label: 'Low energy', values: ['serene', 'sleepy', 'bored', 'drained', 'despair'] },
	{ label: 'Basic', values: ['great', 'good', 'okay', 'meh', 'down', 'sad', 'angry'] },
] as const;
const EMPTY_REWARDS: SurveyRewardSummary = { xp: '0', darkEnergy: '0', shards: '0', quarks: '0', furyReduction: '0' };
const titleCase = (value: string) => value.replace(/\b\w/g, character => character.toUpperCase());
const surveyFuryLoss = (mood: string) => {
	const high = new Set(['excited', 'surprised', 'shocked', 'enraged', 'disgusted']);
	const medium = new Set(['fulfilled', 'calm', 'content', 'uneasy', 'confused', 'anxious']);
	return high.has(mood) ? 5 : medium.has(mood) ? 3 : 1;
};
export function SurveyPage({ kind }: { kind: SurveyKind }) {
	const day = useProductivityStore(state => state.surveys.activeSession.date);
	return <SurveyForm key={day} kind={kind} />;
}

function SurveyForm({ kind }: { kind: SurveyKind }) {
	const guidedByDefault = useProductivityStore(state => state.surveyPreferences.guidedByDefault);
	const [guided, setGuided] = useState(guidedByDefault);
	const survey = useProductivityStore(useShallow(state => ({
		checkInCompleted: state.surveys.checkInCompleted,
		previous: state.surveys.activeSession.checkIn,
		checkOutCompleted: state.surveys.checkOutCompleted,
		completeCheckIn: state.surveys.completeCheckIn,
		completeCheckOut: state.surveys.completeCheckOut,
		getAdvice: state.surveys.getAdvice,
		getQuote: state.surveys.getQuote,
	})));
	const goals = useProductivityStore(useShallow(state => ({
		archived: state.goals.archived,
		completeGoal: state.goals.completeGoal,
		completed: state.goals.completed,
		incompleteHabits: state.goals.incompleteHabits,
		incompleteTasks: state.goals.incompleteTasks,
		pendingHarvestIds: state.goals.pendingHarvestIds,
		addGoal: state.goals.addGoal,
		harvestAllPending: state.goals.harvestAllPending,
		restoreGoal: state.goals.restoreGoal,
		specialHabits: state.goals.specialHabits,
	})));
	const preferences = useProductivityStore(useShallow(state => ({
		adviceCategories: state.surveyPreferences.adviceCategories,
		emotions: state.surveyPreferences.emotions,
		enabledQuestions: state.surveyPreferences.enabledQuestions,
		questionOrder: state.surveyPreferences.questionOrder,
		quoteCount: state.surveyPreferences.quoteCount,
		quotePosition: state.surveyPreferences.quotePosition,
	})));
	const surveyHistory = useStatsStore(useShallow(state => ({ checkIns: state.checkIns, checkOuts: state.checkOuts })));
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const checkInPreference = useAppStore(state => state.requireDailyCheckIn);
	const requireCheckIn = checkInPreference || gameMode === 'hard' || gameMode === 'hard-plus';
	const { getAdvice, getQuote } = survey;
	const [step, setStep] = useState(0);
	const previous = kind === 'check-in' && !survey.checkOutCompleted ? survey.previous : undefined;
	const [mood, setMood] = useState(previous?.mood ?? '');
	const [group, setGroup] = useState('');
	const [feedback, setFeedback] = useState('');
	const [goalTitle, setGoalTitle] = useState('');
	const [goalsAdded, setGoalsAdded] = useState(previous?.goalsAdded ?? 0);
	const [reflection, setReflection] = useState(previous?.reflection ?? '');
	const [harvested, setHarvested] = useState(false);
	const [harvestedGoalCount, setHarvestedGoalCount] = useState(0);
	const [rewardSummary, setRewardSummary] = useState<SurveyRewardSummary>(EMPTY_REWARDS);
	const [showRewards, setShowRewards] = useState(false);
	const isCheckIn = kind === 'check-in';
	const isFirstSurvey = surveyHistory.checkIns + surveyHistory.checkOuts === 0;
	const questions = useMemo(() => {
		const enabled = preferences.questionOrder.filter(question => {
			if (!preferences.enabledQuestions[question]) return false;
			if (!isCheckIn && (question === 'create-habit' || question === 'create-task')) return false;
			if (isFirstSurvey && isCheckIn && (question === 'create-habit' || question === 'create-task')) return false;
			return true;
		});
		return enabled;
	}, [isCheckIn, isFirstSurvey, preferences.enabledQuestions, preferences.questionOrder]);
	const totalSteps = Math.max(1, questions.length + (isCheckIn ? 1 : 2));
	const question = questions[step];
	const isHarvestStep = !isCheckIn && step === questions.length;
	const isResultsStep = step === totalSteps - 1;
	const advice = useMemo(() => getAdvice(1)[0] ?? 'Choose the next honest step.', [getAdvice]);
	const quotes = useMemo(() => {
		const available = getQuote(undefined, preferences.quoteCount);
		return Array.from({ length: preferences.quoteCount }, (_, index) => available[index % Math.max(1, available.length)]).filter((quote): quote is NonNullable<typeof quote> => Boolean(quote));
	}, [getQuote, preferences.quoteCount]);
	const moodGroups = useMemo(() => {
		const available = preferences.emotions.length ? preferences.emotions : ['calm'];
		const byName = new Map(available.map(value => [value.toLowerCase(), value]));
		const known = new Set<string>(MOOD_GROUPS.flatMap(group => group.values));
		const groups = MOOD_GROUPS.map(group => ({ label: group.label, values: group.values.map(value => byName.get(value)).filter((value): value is string => Boolean(value)) })).filter(group => group.values.length);
		const other = available.filter(value => !known.has(value.toLowerCase()));
		return other.length ? [...groups, { label: 'Other', values: other }] : groups;
	}, [preferences.emotions]);
	const currentGroup = moodGroups.find(item => item.label === group) ?? moodGroups.find(item => item.values.includes(mood)) ?? moodGroups.find(item => item.label === 'Basic') ?? moodGroups[0];
	const harvestableGoals = useMemo(() => {
		const completed = [...goals.completed, ...goals.specialHabits.filter(goal => goal.status === 'completed')];
		return completed.filter(goal => goals.pendingHarvestIds.includes(goal.id));
	}, [goals.completed, goals.pendingHarvestIds, goals.specialHabits]);
	const addSurveyGoal = (type: 'habit' | 'task') => {
		if (!goalTitle.trim()) return false;
		if (goals.addGoal({ title: goalTitle.trim(), type })) {
			setFeedback('Added ' + goalTitle.trim());
			setGoalTitle('');
			setGoalsAdded(current => current + 1);
		return true;
		}
		setFeedback(useProductivityStore.getState().goals.lastWarning || 'Check your goal limit.');
		return false;
	};
	const hasDraft = (question === 'create-habit' || question === 'create-task') && goalTitle.trim().length > 0;
	const moveStep = (offset: number) => {
		if (offset > 0 && hasDraft && !addSurveyGoal(question === 'create-habit' ? 'habit' : 'task')) return;
		setStep(current => current + offset);
		setGoalTitle('');
		setFeedback('');
	};
	const harvestRewards = () => {
		if (gameMode === 'lock-in') {
			setHarvested(true);
			return false;
		}
		const rewards = goals.harvestAllPending(gameMode);
		setRewardSummary(current => rewardTotal([current, ...rewards]));
		setHarvestedGoalCount(current => current + rewards.length);
		setHarvested(true);
		return rewards.length > 0;
	};
	const closeSurvey = () => router.canGoBack() ? router.back() : router.replace('/(_tabs)/earth?tab=today');
	const finish = () => {
		if (isCheckIn) {
			survey.completeCheckIn({ mood: mood || undefined, goalsAdded, reflection });
		} else if (!survey.completeCheckOut({ mood: mood || undefined, goalsHarvested: harvestedGoalCount, reflection, rewards: rewardSummary }, !requireCheckIn)) return false;
		closeSurvey();
		return true;
	};

	if (!isCheckIn && requireCheckIn && !survey.checkInCompleted)
		return (
			<SafeAreaView style={styles.safe}>
				<View style={styles.blocked}>
					<Text style={styles.title}>Check-in comes first</Text>
					<Text style={uiStyles.muted}>Check in before closing the day. You can leave every question blank.</Text>
					<ActionButton tone="quiet" label="Close" onPress={closeSurvey} />
					<ActionButton label="Go to check-in" onPress={() => router.replace('/check-in-survey')} />
				</View>
			</SafeAreaView>
		);
	if (!isCheckIn && survey.checkOutCompleted)
		return (
			<SafeAreaView style={styles.safe}>
				<View style={styles.blocked}>
					<Text style={styles.title}>Check-out complete</Text>
					<Text style={uiStyles.muted}>Today’s reflection is saved. You’re all set.</Text>
					<ActionButton label="Close" onPress={() => closeSurvey()} />
				</View>
			</SafeAreaView>
		);

	if (!guided) return <QuickSurvey kind={kind} mood={mood} setMood={setMood} reflection={reflection} setReflection={setReflection}
		onClose={closeSurvey} onGuided={() => setGuided(true)} />;

	return (
		<SafeAreaView style={styles.safe}>
			<Scenery dim />
			<View style={styles.header}>
				<ActionButton compact tone="quiet" label="Exit" accessibilityLabel="Exit survey" onPress={() => closeSurvey()} />
				<View style={styles.headerCopy}>
					<Text style={styles.eyebrow}>{isCheckIn ? 'BEGIN THE DAY' : 'CLOSE THE DAY'}</Text>
					<Text style={styles.headerTitle}>{isCheckIn ? 'Check-in' : 'Check-out'}</Text>
				</View>
				{step === 0 && !hasDraft && !harvested
					? <ActionButton compact tone="quiet" label="Quick" onPress={() => setGuided(false)} />
					: <Text style={styles.step}>{step + 1}/{totalSteps}</Text>}
			</View>
			<ProgressBar value={step + 1} max={totalSteps} color={isCheckIn ? colors.gold : colors.crimsonBright} />
			<ScrollView key={step} automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
				<Animated.View key={step} entering={FadeInRight.duration(180)} style={styles.question}>
					{!isResultsStep && preferences.quotePosition === 'start' && step === 0 ? <QuoteCards quotes={quotes} /> : null}
					{isResultsStep ?
						<SurveyResults isCheckIn={isCheckIn} mood={mood} goalsAdded={goalsAdded} pendingGoalCount={goals.pendingHarvestIds.length} harvestedGoalCount={harvestedGoalCount} rewards={rewardSummary} onOpenRewards={() => setShowRewards(true)} />
					: isHarvestStep ?
						<HarvestReview goals={harvestableGoals} pendingCount={goals.pendingHarvestIds.length} gameMode={gameMode} harvested={harvested} onRestore={goals.restoreGoal} onHarvest={harvestRewards} />
					: question === 'mood' ?
						<View style={styles.moodQuestion}>
							<Text style={[styles.questionTitle, styles.centeredText]}>How do you feel?</Text>
							<Text style={[styles.questionDescription, styles.centeredText]}>Choose a group, then tap the feeling closest to yours.</Text>
							<View style={styles.moods}>
								{moodGroups.map(item => <Chip key={item.label} label={item.label} selected={currentGroup === item} onPress={() => setGroup(item.label)} />)}
							</View>
							<View style={styles.moods}>
								{currentGroup?.values.map(value => (
									<CuePressable cue="select" key={value} accessibilityLabel={value} accessibilityRole="button" accessibilityState={{ selected: mood === value }}
										onPress={() => setMood(value === mood ? '' : value)} style={[styles.feeling, mood === value && styles.selectedFeeling]}>
										<ShellIcon name={MOOD_ICONS[value.toLowerCase()] ?? 'spark'} color={mood === value ? colors.gold : colors.muted} size={25} />
										<Text style={styles.feelingName}>{titleCase(value)}</Text>
									</CuePressable>
								))}
							</View>
							<Text accessibilityLiveRegion="polite" style={styles.moodGroupLabel}>{mood ? titleCase(mood) + (isFuryPaused(gameMode) ? '' : ' · −' + surveyFuryLoss(mood) + ' Fury') : 'Optional'}</Text>
						</View>
					: question === 'create-habit' || question === 'create-task' ?
						<>
							<Text style={styles.questionTitle}>{question === 'create-habit' ? 'Build a habit' : 'Choose a task'}</Text>
							<Text style={styles.questionDescription}>{question === 'create-habit' ? 'What would you like to repeat?' : 'What could you finish today?'}</Text>
							<TextInput accessibilityLabel="Goal title" value={goalTitle} onChangeText={value => { setGoalTitle(value); setFeedback(''); }} placeholder={question === 'create-habit' ? 'Read for ten minutes' : 'Draft the first page'} placeholderTextColor={colors.muted} style={styles.input} />
							<ActionButton tone="secondary" label={question === 'create-habit' ? 'Add habit' : 'Add task'} disabled={!goalTitle.trim()} onPress={() => addSurveyGoal(question === 'create-habit' ? 'habit' : 'task')} />
							{feedback ? <Text accessibilityLiveRegion="polite" style={uiStyles.body}>{feedback}</Text> : null}
						</>
					: question === 'review-goals' ?
						<SurveyGoalEditor kind={kind} onGoalAdded={() => setGoalsAdded(current => current + 1)} />
						: question === 'advice' ?
						<>
							<DragonSprite stage={isCheckIn ? "sun" : "elder-dragon"} size={150} />
							<Text style={[styles.questionTitle, styles.centeredText]}>{isCheckIn ? "A thought for today" : "Before you rest"}</Text>
							<Card accent="violet"><Text style={styles.advice}>{advice}</Text></Card>
							<Text style={[uiStyles.muted, styles.centeredText]}>{preferences.adviceCategories.map(titleCase).join(" · ")}</Text>
						</>
					: question === 'journal' ?
						<>
							<Text style={styles.questionTitle}>{isCheckIn ? 'Set your intention' : 'Leave a final note'}</Text>
							<Text style={styles.questionDescription}>{isCheckIn ? 'What would make today feel worthwhile?' : 'What should tomorrow remember?'}</Text>
							<TextInput accessibilityLabel="Reflection" multiline value={reflection} onChangeText={setReflection} placeholder="Write a brief reflection…" placeholderTextColor={colors.muted} style={[styles.input, styles.journal]} />
							<Card accent={isCheckIn ? 'gold' : 'crimson'}><SectionTitle title={isCheckIn ? 'The dragon is listening' : 'The archive is ready'} detail={isCheckIn ? `${goals.incompleteHabits.length + goals.incompleteTasks.length} active goals will enter the day.` : gameMode === 'lock-in' ? 'Your reflection will be saved with today’s plan.' : `${goals.pendingHarvestIds.length} rewards can be collected from Rewards.`} /></Card>
						</>
					: 	<><Text style={styles.questionTitle}>Ready when you are</Text><Text style={styles.questionDescription}>No optional questions are enabled. Complete the survey to continue.</Text></>}
					{!isResultsStep && preferences.quotePosition === 'end' && step === questions.length - 1 ? <QuoteCards quotes={quotes} /> : null}
				</Animated.View>
			</ScrollView>
			<View style={styles.footer}>
				{step > 0 ? <ActionButton tone="quiet" label="Back" onPress={() => moveStep(-1)} /> : <View />}
				{step < totalSteps - 1 ?
					<ActionButton label={hasDraft ? "Add and continue" : isHarvestStep ? "Review" : question === "mood" && !mood ? "Skip" : "Continue"} disabled={isHarvestStep && goals.pendingHarvestIds.length > 0 && gameMode !== 'lock-in'} onPress={() => moveStep(1)} />
				:	<ActionButton cue={gameMode === 'lock-in' ? 'select' : 'reward'} label={isCheckIn ? 'Complete check-in' : 'Complete check-out'} onPress={finish} />}
			</View>
			<RewardPopup visible={gameMode !== 'lock-in' && isResultsStep && showRewards} isCheckIn={isCheckIn} mood={mood} rewards={rewardSummary} onClose={() => setShowRewards(false)} />
		</SafeAreaView>
	);
}

function HarvestReview({ goals, pendingCount, gameMode, harvested, onRestore, onHarvest }: { goals: Goal[]; pendingCount: number; gameMode: GameMode; harvested: boolean; onRestore: (id: string) => boolean; onHarvest: () => boolean }) {
	const scheduled = useProductivityStore(state => state.goals.scheduledHabits);
	return (
		<Card accent="gold">
			<Text style={styles.questionTitle}>Collect rewards</Text>
			<Text style={styles.questionDescription}>Undo any mistakes before collecting your rewards.</Text>
			{goals.length ?
				<View style={styles.harvestList}>
					{goals.map(goal => (
						<View key={goal.id} style={styles.harvestRow}>
							<View style={styles.goalCopy}><Text style={styles.reviewTitle}>{goal.title}</Text><Text style={uiStyles.muted}>{goal.type === 'habit' ? 'Habit' : goal.type === 'task' ? 'Task' : 'Dragon ritual'} · {goal.difficulty}</Text></View>
							{canUndoCompletion(goal, scheduled) && <ActionButton compact tone="quiet" label="Undo" onPress={() => onRestore(goal.id)} />}
						</View>
					))}
				</View>
			:	<EmptyState icon={harvested ? 'spark' : 'tasks'} title={harvested ? 'Rewards harvested' : 'No completed goals yet'} description={harvested ? 'Your confirmed rewards are ready in the results.' : 'Go back to mark a goal done, or continue.'} />}
			{gameMode === 'lock-in' ?
				<Text style={uiStyles.muted}>Lock-In keeps rewards hidden until the mode ends.</Text>
			:	<ActionButton cue="reward" label={harvested && !pendingCount ? 'Rewards harvested' : `Harvest ${pendingCount} reward${pendingCount === 1 ? '' : 's'}`} disabled={!pendingCount} onPress={onHarvest} />}
		</Card>
	);
}

function SurveyResults({ isCheckIn, mood, goalsAdded, pendingGoalCount, harvestedGoalCount, rewards, onOpenRewards }: { isCheckIn: boolean; mood: string; goalsAdded: number; pendingGoalCount: number; harvestedGoalCount: number; rewards: SurveyRewardSummary; onOpenRewards: () => void }) {
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	if (lockedIn) return <View style={styles.results}>
		<Text style={styles.questionTitle}>{isCheckIn ? 'Ready for today?' : 'Ready to wrap up?'}</Text>
		<Text style={styles.questionDescription}>{isCheckIn ? 'Save your plan and choose a task to focus on.' : 'Save your reflection. Your work will be here when you return.'}</Text>
	</View>;
	return (
		<View style={styles.results}>
			<DragonSprite stage={isCheckIn ? "hatchling" : "elder-dragon"} size={106} />
			<Text style={styles.questionTitle}>{isCheckIn ? "Ready for today?" : "Ready to wrap up?"}</Text>
			<Text style={styles.questionDescription}>{isCheckIn ? 'Complete your check-in to save your plan.' : 'Finish your check-out to save today’s reflection.'}</Text>
			<Card accent={isCheckIn ? 'gold' : 'crimson'}>
				<SectionTitle title={mood ? titleCase(mood) : "Today’s goals"} detail={isCheckIn ? `${goalsAdded} goal${goalsAdded === 1 ? '' : 's'} added · ${pendingGoalCount} ready for Check-Out harvest` : `${harvestedGoalCount} goal${harvestedGoalCount === 1 ? '' : 's'} harvested`} action={<ActionButton compact tone="quiet" label="Reward details" onPress={onOpenRewards} />} />
			</Card>
			{!isCheckIn ?
				<Card accent="gold">
					<SectionTitle title="Rewards received" />
					<RewardRow label="Experience" value={rewards.xp} />
					<RewardRow label="Dark Energy" value={rewards.darkEnergy} />
					<RewardRow label="Crimson Shards" value={rewards.shards} />
					<RewardRow label="Quarks" value={rewards.quarks} />
					<RewardRow label="Fury reduced" value={rewards.furyReduction} />
				</Card>
			:	null}
		</View>
	);
}

function RewardPopup({ visible, isCheckIn, mood, rewards, onClose }: { visible: boolean; isCheckIn: boolean; mood: string; rewards: SurveyRewardSummary; onClose: () => void }) {
	const paused = useWorldStore(state => isFuryPaused(state.optionsStore.gameMode));
	return (
		<Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
			<CuePressable style={styles.rewardScrim} onPress={onClose}>
				<CuePressable cue={false} style={styles.rewardModal} onPress={event => event.stopPropagation()}>
					<ScrollView contentContainerStyle={{ gap: space.sm }}>
					<View style={styles.rewardModalHeader}>
						<View><Text style={styles.rewardEyebrow}>SURVEY REWARDS</Text><Text style={styles.rewardTitle}>{isCheckIn ? 'Check-In Results' : 'Check-Out Results'}</Text></View>
						<CuePressable accessibilityRole="button" accessibilityLabel="Close rewards" onPress={onClose}><Text style={styles.rewardClose}>×</Text></CuePressable>
					</View>
					{!paused && <RewardRow label="Mood · Fury change" value={mood ? `-${surveyFuryLoss(mood)}` : "0"} />}
					{!isCheckIn ?
						<>
							<RewardRow label="Goal experience" value={rewards.xp} />
							<RewardRow label="Goal Dark Energy" value={rewards.darkEnergy} />
							<RewardRow label="Goal Crimson Shards" value={rewards.shards} />
							<RewardRow label="Goal Quarks" value={rewards.quarks} />
							<RewardRow label="Goal Fury loss" value={`-${rewards.furyReduction}`} />
						</>
					:	null}
					<Text style={styles.rewardNote}>Linked survey and Pomodoro special goals are checked off automatically when their event happens.</Text>
					<ActionButton label="Continue" onPress={onClose} />
					</ScrollView>
				</CuePressable>
			</CuePressable>
		</Modal>
	);
}

function RewardRow({ label, value }: { label: string; value: string }) {
	return <View style={styles.resultRow}><Text style={styles.resultLabel}>{label}</Text><Text style={styles.resultValue}>{formatDecimal(value)}</Text></View>;
}

function QuoteCards({ quotes }: { quotes: { id: string; text: string; author: string }[] }) {
	return <View style={styles.quoteList}>{quotes.map((quote, index) => <Card key={`${quote.id}-${index}`} accent="violet"><Text style={styles.quote}>“{quote.text}”</Text><Text style={styles.quoteAuthor}>— {quote.author}</Text></Card>)}</View>;
}

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	header: { minHeight: 74, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, gap: space.md },
	headerCopy: { flex: 1, alignItems: 'center' },
	eyebrow: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1.7 },
	headerTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 16 },
	step: { width: 42, color: colors.muted, fontFamily: appFonts.mono, fontSize: 11, textAlign: 'right' },
	content: { flexGrow: 1, padding: space.xl, justifyContent: 'center' },
	question: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: space.lg },
	moodQuestion: { alignItems: 'center', gap: space.lg },
	centeredText: { textAlign: 'center' },
	questionTitle: { color: colors.ink, fontFamily: appFonts.black, fontSize: 30, letterSpacing: -0.8 },
	questionDescription: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 22 },
	feeling: { width: '30%', minHeight: 78, gap: space.xs, justifyContent: 'center', alignItems: 'center', borderRadius: radius.medium, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: 6 },
	selectedFeeling: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
	feelingName: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, textAlign: 'center' },
	moodGroupLabel: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },
	moods: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: space.sm },
	input: { fontSize: 16, minHeight: 52, borderRadius: radius.medium, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, color: colors.ink, fontFamily: appFonts.regular, paddingHorizontal: 15, paddingVertical: 12 },
	journal: { minHeight: 140, textAlignVertical: 'top' },
	goalCopy: { flex: 1, gap: 3 },
	reviewTitle: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	harvestList: { gap: space.sm },
	harvestRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1, borderRadius: radius.medium, padding: space.md },
	results: { gap: space.lg },
	resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopColor: colors.line, borderTopWidth: 1, paddingVertical: space.sm },
	resultLabel: { flex: 1, color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	resultValue: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 14 },
	footer: { backgroundColor: colors.canvasRaised, flexWrap: 'wrap', paddingVertical: space.sm, minHeight: 78, borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, gap: space.md },
	blocked: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.lg, padding: 30 },
	title: { color: colors.ink, fontFamily: appFonts.black, fontSize: 28 },
	quoteList: { gap: space.sm },
	advice: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 16, lineHeight: 24 },
	quote: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 14, lineHeight: 21 },
	quoteAuthor: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11 },
	rewardScrim: { flex: 1, backgroundColor: '#050308D9', justifyContent: 'center', padding: space.xl },
	rewardModal: { maxHeight: '92%', width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.canvasRaised, borderColor: colors.gold, borderWidth: 1, borderRadius: radius.large, padding: space.lg, gap: space.sm },
	rewardModalHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md, paddingBottom: space.sm },
	rewardEyebrow: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 10, letterSpacing: 1.5 },
	rewardTitle: { color: colors.ink, fontFamily: appFonts.black, fontSize: 24, marginTop: 4 },
	rewardClose: { color: colors.muted, fontSize: 28, lineHeight: 28, paddingHorizontal: 4 },
	rewardNote: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 11, lineHeight: 17, paddingVertical: space.sm },
});
