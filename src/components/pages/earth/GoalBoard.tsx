import { launchFocus } from '@/features/focus/launch';
import { collectRewards } from '@/features/goals/collect-rewards';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, EmptyState, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { canUndoCompletion, nextHabitDate, WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { Goal, GoalReward, HabitGoal } from '@/types/goals.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { router } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { GoalChecklist } from './GoalChecklist';
import { GoalEditorModal, type EditorTarget } from './GoalEditorModal';
import { dateOptions, deadlineLabel, habitWeek, localDate, plannerSection, plannerSections, rankGoals, rescheduleTask, shiftDate, shortDate } from './planner';

const { colors, radius, space } = dragonTheme;
const filters = [
	{ id: 'all', label: 'All' },
	{ id: 'task', label: 'Tasks' },
	{ id: 'habit', label: 'Habits' },
	{ id: 'special-habit', label: 'Rituals' },
] as const;
const rewardViews = [{ id: 'pending', label: 'To collect' }, { id: 'history', label: 'History' }] as const;
const scheduleLabel = (habit: HabitGoal) => habit.repeat === 'custom'
	? WEEKDAYS.filter(day => habit.daysOfWeek.includes(day)).map(day => day.slice(0, 3)).join(', ')
	: { daily: 'Daily', weekdays: 'Mon–Fri', weekly: 'Weekly', biweekly: 'Every 2 weeks' }[habit.repeat];

export function GoalBoard({ completed, onReview }: { completed: boolean; onReview?: () => void }) {
	const store = useProductivityStore(state => state.goals);
	const customCategories = useProductivityStore(state => state.surveyPreferences.customGoalCategories);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const lockIn = mode === 'lock-in';
	const isPremium = usePremiumStore(state => state.isPremium);
	const [filter, setFilter] = useState<typeof filters[number]['id']>('all');
	const [view, setView] = useState<'pending' | 'history'>('pending');
	const [editorTarget, setEditorTarget] = useState<EditorTarget>();
	const [harvestSummary, setHarvestSummary] = useState<GoalReward>();
	const [limit, setLimit] = useState(20);
	const pins = useProductivityStore(state => state.pomodoro.pinnedGoalIds);
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const refresh = () => setNow(new Date());
		const minute = setInterval(refresh, 60_000);
		const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
		return () => { clearInterval(minute); subscription.remove(); };
	}, []);
	const pending = [...store.completed, ...store.specialHabits.filter(goal => goal.status === 'completed')];
	const history = [...store.completed, ...store.archived].filter(goal => goal.type !== 'special-habit');
	const doneToday = history.filter(goal => goal.completedAt && new Date(goal.completedAt).toDateString() === now.toDateString()).length;
	const active = [...store.incompleteTasks, ...store.incompleteHabits];
	const dueCount = active.filter(goal => ['Today', 'Overdue'].includes(plannerSection(goal, now))).length;
	const shown = completed ?
		lockIn ? [...history].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')).slice(0, limit)
		: view === 'history' ? [...store.archived].reverse().slice(0, limit) : pending
		: filter === 'special-habit' ? store.specialHabits
		: rankGoals([...active, ...store.scheduledHabits].filter(goal => filter === 'all' || goal.type === filter), pins, now);
	const grouped = !completed && filter !== 'special-habit';
	const [recentId, setRecentId] = useState<string>();
	const recent = pending.find(goal => goal.id === recentId && canUndoCompletion(goal, store.scheduledHabits));
	const renderGoal = (goal: Goal) => {
		const scheduled = goal.type === 'habit' && Boolean(goal.scheduledFor);
		const waiting = goal.type === 'habit' && scheduled && pending.some(item => item.id === goal.previousId);
		const editable = goal.type !== 'special-habit' && !completed && !waiting;
		return <GoalCard key={goal.id} goal={goal} now={now}
			history={history}
			reward={!lockIn && completed && goal.status === 'completed' ? store.previewGoalReward(goal.id, mode) : undefined}
			onUndo={canUndoCompletion(goal, store.scheduledHabits) ? () => store.restoreGoal(goal.id) : undefined}
			onComplete={() => {
				if (!store.completeGoal(goal.id)) return false;
				setRecentId(goal.id);
				return true;
			}}
			onEdit={editable ? () => setEditorTarget({ kind: 'edit', goal }) : undefined}
			onRemove={editable ? () => store.removeGoal(goal.id) : undefined}
		/>;
	};
	return <>
		 {completed && <SectionTitle title="Completed" detail={doneToday + ' done today'} action={<ActionButton compact tone="quiet" label="Active goals" onPress={() => onReview?.()} />} />}
		{completed ? lockIn ? null : <>
			<TabStrip tabs={rewardViews} value={view} onChange={setView} />
			{view === 'pending' && <Card accent="gold">
				<SectionTitle title="Collect rewards" detail="Undo mistakes before collecting." />
				<ActionButton cue="reward" label={`Collect all (${pending.length})`} disabled={!pending.length}
					onPress={() => {
						const rewards = collectRewards();
						setHarvestSummary(sumRewards(rewards));
						return rewards.length > 0;
					}} />
				<CuePressable accessibilityRole="switch" accessibilityState={{ checked: store.autoHarvestEnabled }}
					style={styles.switchRow} onPress={() => store.setAutoHarvest(!store.autoHarvestEnabled)}>
					<Text style={uiStyles.body}>Auto-harvest at midnight</Text>
					<Text style={styles.gold}>{store.autoHarvestEnabled ? 'On' : 'Off'}</Text>
				</CuePressable>
				<Text style={uiStyles.muted}>{store.shardsHarvestedToday}/{isPremium ? 250 : 50} daily shards collected. Challenge bonuses bypass this cap.</Text>
			</Card>}
			{view === 'pending' && harvestSummary && <Card accent="green">
				<SectionTitle title="Rewards collected" /><RewardLine reward={harvestSummary} />
			</Card>}
		</> : <>
			<SectionTitle title="Tasks & habits" detail={`${doneToday} done today · ${dueCount} due or overdue`}
				action={onReview ? <ActionButton compact tone="secondary" label={pending.length ? 'Completed (' + pending.length + ')' : 'Completed'} onPress={onReview} /> : undefined} />
			{doneToday + dueCount > 0 && <ProgressBar value={doneToday} max={doneToday + dueCount} color={colors.green} />}
			<View style={uiStyles.row}>
				{(['task', 'habit'] as const).map(type => <CuePressable key={type} accessibilityRole="button"
					style={({ pressed }) => [styles.add, type === 'habit' && styles.addHabit, pressed && styles.pressed]}
					onPress={() => setEditorTarget({ kind: 'create', type })}>
					<ShellIcon name="add" size={17} color={type === 'habit' ? colors.gold : colors.ink} />
					<Text style={[styles.addText, type === 'habit' && styles.gold]}>New {type}</Text>
				</CuePressable>)}
			</View>
			<TabStrip tabs={lockIn ? filters.slice(0, 3) : filters} value={filter} onChange={setFilter} />
			{recent && <View style={uiStyles.row}>
				<Text accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.copy, styles.success]}>{recent.title} completed</Text>
				<ActionButton compact tone="quiet" label="Undo" onPress={() => store.restoreGoal(recent.id)} />
			</View>}
			{filter === 'special-habit' && <View style={uiStyles.wrap}>
				<ActionButton tone="quiet" label="Check in" onPress={() => router.push('/check-in-survey')} />
				<ActionButton tone="quiet" label="Check out" onPress={() => router.push('/check-out-survey')} />
			</View>}
		</>}
		{store.lastWarning && (!lockIn || !/reward|harvest|challenge|shard/i.test(store.lastWarning)) &&
			<View style={uiStyles.row}><ShellIcon name="warning" color={colors.danger} size={18} /><Text accessibilityRole="alert" style={[styles.copy, styles.warning]}>{store.lastWarning}</Text></View>}
		{grouped ? plannerSections.map(section => {
			const goals = shown.filter(goal => plannerSection(goal, now) === section);
			if (!goals.length) return null;
			return <Fragment key={section}>
				<Text accessibilityRole="header" style={[styles.heading, section === 'Overdue' && styles.overdue]}>{section} · {goals.length}</Text>
				{goals.map(renderGoal)}
			</Fragment>;
		}) : shown.map(renderGoal)}
		{!shown.length && (completed ? lockIn ? <EmptyState icon="check" title="No completed goals" description="Completed tasks and habits will appear here." /> :
			<EmptyState icon="spark" title={view === 'pending' ? 'No rewards waiting' : 'No history yet'} description={view === 'pending' ? 'Finish a task or habit to earn rewards.' : 'Collected tasks and habits will appear here.'} />
			: <EmptyState icon="check" title={filter === 'task' ? 'No open tasks' : filter === 'habit' ? 'No habits yet' : 'Your list is clear'}
				description={filter === 'habit' ? 'Choose New habit to set a repeat schedule.' : 'Choose New task for one-time work or New habit for a routine.'} />)}
		{completed && (lockIn ? history.length > limit : view === 'history' && store.archived.length > limit) && <ActionButton tone="quiet" label="Show older goals" onPress={() => setLimit(limit + 20)} />}
		{editorTarget && <GoalEditorModal target={editorTarget} customCategories={customCategories}
			onClose={() => setEditorTarget(undefined)}
			onSaved={() => {
				if (editorTarget.kind === 'create' && filter !== 'all') setFilter(editorTarget.type);
			}} />}
	</>;
}

function GoalCard({ goal, history, reward, onComplete, onUndo, onEdit, onRemove, now }: {
	goal: Goal; history: Goal[]; reward?: GoalReward; onComplete: () => boolean; now: Date;
	onUndo?: () => boolean; onEdit?: () => void; onRemove?: () => void;
}) {
	const [deleting, setDeleting] = useState(false);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const [expanded, setExpanded] = useState(false);
	const pinned = useProductivityStore(state => state.pomodoro.pinnedGoalIds.includes(goal.id));
	const minutes = useProductivityStore(state => state.pomodoro.preferredMinutes);
	const running = useProductivityStore(state => state.pomodoro.status !== 'idle');
	const scheduled = goal.type === 'habit' && goal.scheduledFor;
	const ritual = goal.type === 'special-habit';
	const active = goal.status === 'incomplete' && !scheduled && !ritual;
	const next = goal.subgoals.find(step => !step.completedAt);
	const blocked = Boolean(next);
	const plannedFor = goal.type === 'task' && goal.plannedFor;
	const recovering = goal.type === 'habit' && (goal.streakState === 'frozen' || goal.streakState === 'cracked');
	const meta = goal.type === 'task' ? 'Task · Est. ' + goal.estimatedMinutes + ' min'
		: ritual ? (goal.lastRewardedOn === new Date().toISOString().slice(0, 10) ? 'Done today' : 'Automatic')
		: scheduleLabel(goal) + ' · ' + goal.streak + ' streak';
	return <Card style={styles.card} accent={active && pinned ? 'gold' : undefined}>
		<View style={styles.row}>
			{active && <CuePressable accessibilityRole="checkbox" accessibilityLabel={'Complete ' + goal.title}
				accessibilityState={{ checked: false, disabled: blocked }} disabled={blocked} cue={lockIn ? 'select' : 'reward'} style={styles.touch} onPress={onComplete}>
				<View style={[styles.box, blocked && styles.blocked]} />
			</CuePressable>}
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityHint="Show goal details"
				style={styles.copy} onPress={() => setExpanded(!expanded)}>
				<Text style={styles.meta}>{meta}</Text>
				<Text style={styles.goalTitle}>{goal.title}</Text>
				{scheduled && <Text style={styles.success}>Next · {shortDate(scheduled, now)}</Text>}
				{goal.completedAt && <Text style={uiStyles.muted}>{new Date(goal.completedAt).toLocaleString()}</Text>}
				{active && plannedFor && <Text style={styles.gold}>Planned for {shortDate(plannedFor, now)}</Text>}
				{active && goal.dueAt && <Text style={[uiStyles.muted, new Date(goal.dueAt) < now && styles.warning]}>{deadlineLabel(goal.dueAt, now)}</Text>}
				{active && !expanded && !pinned && next && <Text numberOfLines={2} style={uiStyles.muted}>Next · {next.title}</Text>}
			</CuePressable>
			{active && <CuePressable accessibilityRole="button" accessibilityState={{ selected: pinned }}
				accessibilityLabel={(pinned ? 'Unpin ' : 'Pin to focus session, ') + goal.title} style={styles.touch}
				onPress={() => {
					const timer = useProductivityStore.getState().pomodoro;
					if (pinned) timer.unpinGoal(goal.id);
					else timer.pinGoal(goal.id);
				}}>
				<ShellIcon name="pin" size={20} color={pinned ? colors.gold : colors.muted} />
			</CuePressable>}
			{onUndo && <ActionButton compact tone="quiet" label="Undo" accessibilityLabel={'Undo ' + goal.title} onPress={onUndo} />}
			<CuePressable accessibilityRole="button" accessibilityLabel={'Details for ' + goal.title} accessibilityState={{ expanded }}
				style={styles.touch} onPress={() => setExpanded(!expanded)}>
				<ShellIcon name={expanded ? 'up' : 'down'} size={18} color={colors.muted} />
			</CuePressable>
		</View>
		{goal.type === 'habit' && goal.status === 'incomplete' && <HabitWeek habit={goal} history={history} now={now} />}
		{active && recovering && <Text style={uiStyles.muted}>{goal.streakState === 'frozen'
			? 'Streak frozen. Your progress is saved. Check in when you’re ready to continue.'
			: 'Streak cracked. Complete this habit again to continue your streak for free.'}</Text>}
		{active && !running && (expanded || pinned) && !deleting && <View style={styles.focus}>
			<Text style={[uiStyles.body, styles.copy]}>{next ? 'Next · ' + next.title : goal.subgoals.length ? 'Steps complete. Check off the goal when ready.' : goal.archetype.charAt(0).toUpperCase() + goal.archetype.slice(1)}</Text>
			<ActionButton compact cue={false} tone="secondary" label={'Focus · ' + minutes + ' min'}
				accessibilityLabel={'Focus for ' + minutes + ' minutes on ' + (next?.title ?? goal.title)}
				onPress={() => launchFocus({ goalIds: [goal.id] })} />
		</View>}
		<GoalChecklist goal={goal} />
		{!lockIn && goal.challenge !== 'none' && <Text style={styles.gold}>Challenge · {goal.challenge}</Text>}
		{reward && <RewardLine reward={reward} />}
		{ritual && <Text style={uiStyles.muted}>{goal.description}</Text>}
		{expanded && !ritual && <>
			{goal.description && <Text style={uiStyles.body}>{goal.description}</Text>}
			<Text style={uiStyles.muted}>{goal.category} · {goal.archetype} · {goal.difficulty} · {goal.importance.replace('-', ' ')}{goal.type === 'habit' ? ' · ' + goal.streakState : ''}</Text>
			{scheduled && !onEdit && <Text style={uiStyles.muted}>{lockIn ? 'Edit this habit when its next cycle starts.' : 'Collect the last check-in to edit this upcoming habit.'}</Text>}
			{active && goal.type === 'task' && !deleting && <>
				<Text style={uiStyles.muted}>{goal.dueAt && Date.parse(goal.dueAt) <= now.getTime()
					? 'Plan a work day. The original deadline stays the same.'
					: goal.challenge !== 'none' || goal.challengeFailed ? 'Plan a work day without changing the deadline.' : 'Set due date'}</Text>
				<View style={uiStyles.wrap}>{dateOptions.map(({ label, offset }) => {
					const value = plannedFor || goal.dueAt;
					const day = localDate(shiftDate(now, offset));
					const cutoff = goal.dueAt && new Date(goal.dueAt);
					const beyondChallenge = Boolean((goal.challenge !== 'none' || goal.challengeFailed) && cutoff && cutoff > now && day > localDate(cutoff));
					return <Chip key={label} label={label} disabled={beyondChallenge} selected={Boolean(value && localDate(new Date(value)) === day)}
						onPress={() => {
							const goals = useProductivityStore.getState().goals;
							const current = goals.getGoal(goal.id);
							if (current?.type === 'task') goals.updateGoal(goal.id, rescheduleTask(current, new Date(), offset));
						}} />;
				})}
				{plannedFor && <Chip label="Clear plan" onPress={() => useProductivityStore.getState().goals.updateGoal(goal.id, { plannedFor: undefined })} />}
				</View>
			</>}
			{onEdit && <View style={uiStyles.wrap}>
				{deleting ?
					<><ActionButton compact tone="danger" label="Confirm deletion" onPress={onRemove} />
					<ActionButton compact tone="quiet" label="Cancel" onPress={() => setDeleting(false)} /></>
					: <><ActionButton compact tone="secondary" label="Edit" onPress={onEdit} />
					<ActionButton compact tone="quiet" label="Delete" onPress={() => setDeleting(true)} /></>}
			</View>}
		</>}
	</Card>;
}

function HabitWeek({ habit, history, now }: { habit: HabitGoal; history: Goal[]; now: Date }) {
	const days = habitWeek(habit, history, now);
	const missed = days.filter(day => day.status === 'missed').length;
	const next = habit.scheduledFor ?? nextHabitDate(habit, now, true).toISOString();
	const today = days[6].status;
	return <>
	<View style={styles.week}>
		{days.map(({ date, status }, index) => {
			const checked = status === 'completed';
			return <View key={index} accessible accessibilityLabel={date.toDateString() + ', ' + status}
				style={[styles.day, status === 'missed' && styles.missed, index === 6 && styles.today, checked && styles.checked]}>
				<Text style={[styles.weekday, checked && styles.dark]}>{date.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
				{checked ? <ShellIcon name="check" size={16} color={colors.canvas} />
					: status === 'rest' ? <ShellIcon name="moon" size={13} color={colors.muted} />
					: <Text style={[styles.date, status === 'missed' && styles.warning]}>{status === 'before start' ? '–' : date.getDate()}</Text>}
			</View>;
		})}
	</View>
	<Text style={uiStyles.muted}>{today === 'completed' ? 'Done today' : today === 'rest' ? habit.scheduledFor ? 'Rest day' : 'Rest day · Next ' + shortDate(next, now) : 'Check in today'}
		{missed ? ` · ${missed} missed in 7 days` : ''}</Text>
	</>;
}

function RewardLine({ reward }: { reward: GoalReward }) {
	const entries = [
		['XP', reward.xp],
		['Dark Energy', reward.darkEnergy],
		['Shards', reward.shards],
		['Quarks', reward.quarks],
		['Fury ↓', reward.furyReduction],
	].filter(([, value]) => !decimal(value).eq(0));
	return <Text style={styles.reward}>{entries.length ? entries.map(([label, value]) => `${label} ${formatDecimal(value)}`).join('  ·  ') : 'No reward (Emergency Directive)'}</Text>;
}

const sumRewards = (rewards: GoalReward[]): GoalReward =>
	(['xp', 'darkEnergy', 'shards', 'furyReduction', 'quarks'] as const).reduce(
		(total, key) => ({ ...total, [key]: rewards.reduce((sum, reward) => sum.plus(reward[key]), decimal(0)).toString() }),
		{ xp: '0', darkEnergy: '0', shards: '0', furyReduction: '0', quarks: '0' },
	);

const styles = StyleSheet.create({
	card: { padding: space.md, gap: space.sm },
	heading: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 15 },
	overdue: { color: colors.crimsonBright },
	focus: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
	row: { flexDirection: 'row', alignItems: 'center' },
	copy: { flex: 1, gap: 2 },
	touch: { minHeight: 44, width: 44, justifyContent: 'center', alignItems: 'center' },
	box: { width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: colors.gold },
	blocked: { borderColor: colors.lineStrong },
	add: { flex: 1, minHeight: 48, borderRadius: radius.medium, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.crimson },
	addHabit: { backgroundColor: colors.goldSoft, borderColor: colors.gold + '88', borderWidth: 1 },
	pressed: { opacity: 0.7 },
	addText: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14, flexShrink: 1 },
	switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, flexWrap: 'wrap' },
	goalTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	meta: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 12, textTransform: 'capitalize' },
	gold: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	warning: { color: colors.crimsonBright, fontFamily: appFonts.semibold, fontSize: 12 },
	success: { color: colors.green, fontFamily: appFonts.semibold, fontSize: 13 },
	reward: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, lineHeight: 18 },
	week: { flexDirection: 'row', gap: 4 },
	day: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderRadius: 9, borderWidth: 1, borderColor: colors.surfaceRaised },
	today: { borderColor: colors.gold },
	missed: { backgroundColor: colors.crimson + '20' },
	checked: { backgroundColor: colors.green },
	weekday: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10 },
	date: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
	dark: { color: colors.canvas },
});
