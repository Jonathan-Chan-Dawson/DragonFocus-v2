import { launchFocus } from '@/features/focus/launch';
import { collectRewards } from '@/features/goals/collect-rewards';
import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, EmptyState, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { canUndoCompletion, nextHabitDate, WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { Goal, GoalReward, HabitGoal, Weekday } from '@/types/goals.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { HabitDays } from './HabitDays';
import { SurveyHistory } from './SurveyHistory';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, TextInput, View } from 'react-native';
import { groupGoals } from './goal-groups';
import { quickGoal } from './goal-draft';
import { GoalChecklist, QuickStep } from './GoalChecklist';
import { GoalEditorModal, type EditorTarget } from './GoalEditorModal';
import { dateOptions, deadlineLabel, habitWeek, localDate, plannerSection, rescheduleTask, shiftDate, shortDate } from './planner';

const { colors, radius, space } = dragonTheme;
const filters = [
	{ id: 'all', label: 'All' },
	{ id: 'task', label: 'Tasks' },
	{ id: 'habit', label: 'Habits' },
	{ id: 'surveys', label: 'Surveys' },
] as const;
const rewardViews = [{ id: 'pending', label: 'To collect' }, { id: 'history', label: 'History' }] as const;
const scheduleLabel = (habit: HabitGoal) => habit.repeat === 'custom'
	? WEEKDAYS.filter(day => habit.daysOfWeek.includes(day)).map(day => day[0].toUpperCase() + day.slice(1, 3)).join(', ')
	: { daily: 'Daily', weekdays: 'Mon–Fri', weekly: 'Weekly', biweekly: 'Every 2 weeks' }[habit.repeat];

export function GoalBoard({ completed, onReview, surveys }: { completed: boolean; onReview?: () => void; surveys?: boolean }) {
	const store = useProductivityStore(state => state.goals);
	const priority = useProductivityStore(state => state.surveys.activeSession.checkIn ? state.surveys.activeSession.checkIn.priorityGoalId : state.surveys.activeSession.suggestedGoalId);
	const [draft, setDraft] = useState('');
	const [days, setDays] = useState<Weekday[]>(() => [...WEEKDAYS]);
	const [repeat, setRepeat] = useState(false);
	const customCategories = useProductivityStore(state => state.surveyPreferences.customGoalCategories);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const lockIn = mode === 'lock-in';
	const isPremium = usePremiumStore(state => state.isPremium);
	const [filter, setFilter] = useState<typeof filters[number]['id']>(surveys ? 'surveys' : 'all');
	const [view, setView] = useState<'pending' | 'history'>('pending');
	const [editorTarget, setEditorTarget] = useState<EditorTarget>();
	const [harvestSummary, setHarvestSummary] = useState<GoalReward>();
	const [limit, setLimit] = useState(20);
	const pins = useProductivityStore(state => state.pomodoro.pinnedGoalIds);
	const [now, setNow] = useState(() => new Date());
	useEffect(() => {
		const refresh = () => setNow(new Date());
		refresh();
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
		: filter === 'surveys' ? []
		: [...active, ...store.scheduledHabits].filter(goal => filter === 'all' || goal.type === filter);
	const grouped = !completed && filter !== 'surveys';
	const addingHabit = filter === 'habit' || (filter === 'all' && repeat);
	const type = addingHabit ? 'habit' : 'task';
	const input = quickGoal(draft, addingHabit ? days : undefined);
	const clearDraft = () => {
		setDraft('');
		setDays([...WEEKDAYS]);
	};
	const quickAdd = () => {
		if (!input || !store.addGoal(input)) return false;
		clearDraft();
	};
	const [recentId, setRecentId] = useState<string>();
	const recent = pending.find(goal => goal.id === recentId && canUndoCompletion(goal, store.scheduledHabits));
	const renderGoal = (goal: Goal) => {
		const scheduled = goal.type === 'habit' && Boolean(goal.scheduledFor);
		const waiting = goal.type === 'habit' && scheduled && pending.some(item => item.id === goal.previousId);
		const editable = goal.type !== 'special-habit' && !completed && !waiting;
		return <GoalCard key={goal.id} goal={goal} now={now}
			history={history} priority={goal.id === priority}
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
				{pending.length > 0 && <>
					<SectionTitle title="Collect rewards" detail="Undo mistakes before collecting." />
					<ActionButton cue="reward" label={`Collect all (${pending.length})`}
						onPress={() => {
							const rewards = collectRewards();
							setHarvestSummary(sumRewards(rewards));
							return rewards.length > 0;
						}} />
				</>}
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
			<View style={styles.row}>
				<View style={styles.copy}>
					<Text style={styles.gold}>{now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
					<Text accessibilityRole="header" style={styles.heading}>Daily goals</Text>
				</View>
				{onReview && <CuePressable accessibilityRole="button" style={styles.link} onPress={onReview}>
					<Text style={styles.gold}>Completed{!lockIn && pending.length ? ' (' + pending.length + ')' : ''}</Text>
					<ShellIcon name="right" color={colors.gold} size={15} />
				</CuePressable>}
			</View>
			{grouped && doneToday + dueCount > 0 && <View style={styles.progress}>
				<Text style={styles.caption}>{doneToday} done today</Text>
				<View style={styles.copy}><ProgressBar value={doneToday} max={doneToday + dueCount} color={colors.green} /></View>
				<Text style={styles.caption}>{dueCount} due</Text>
			</View>}
			<View style={styles.filters}>
				{filters.map(item => <CuePressable key={item.id}
					accessibilityRole="tab" accessibilityState={{ selected: filter === item.id }} onPress={() => setFilter(item.id)}
					style={[styles.filter, filter === item.id && styles.selected]}>
					<Text style={filter === item.id ? styles.gold : styles.caption}>{item.label}</Text>
				</CuePressable>)}
			</View>
			{recent && grouped && <View style={uiStyles.row}>
				<Text accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.copy, styles.success]}>{recent.title} completed</Text>
				<ActionButton compact tone="quiet" label="Undo" onPress={() => store.restoreGoal(recent.id)} />
			</View>}
			{filter === 'surveys' && <SurveyHistory />}
		</>}
		{(grouped || completed) && store.lastWarning && (!lockIn || !/reward|harvest|challenge|shard/i.test(store.lastWarning)) &&
			<View style={uiStyles.row}><ShellIcon name="warning" color={colors.danger} size={18} /><Text accessibilityRole="alert" style={[styles.copy, styles.warning]}>{store.lastWarning}</Text></View>}
		{grouped && <View style={styles.page}>
			<View style={styles.composer}>
				<TextInput style={styles.input} accessibilityLabel={'New ' + type + ' name'}
					value={draft} maxLength={100} onChangeText={setDraft} onSubmitEditing={quickAdd}
					placeholder={'Add a ' + type} placeholderTextColor={colors.muted} returnKeyType="done" />
				{filter === 'all' && <CuePressable accessibilityRole="switch" accessibilityLabel="Make this a habit"
					accessibilityState={{ checked: repeat }} style={[styles.habitSwitch, repeat && styles.repeating]}
					onPress={() => setRepeat(!repeat)}>
					<ShellIcon name="loop" size={15} color={repeat ? colors.gold : colors.muted} />
					<Text style={repeat ? styles.gold : styles.caption}>Habit</Text>
				</CuePressable>}
				<CuePressable accessibilityRole="button" accessibilityLabel={addingHabit ? 'Habit details' : 'Task details'}
					style={styles.touch} onPress={() => setEditorTarget({ kind: 'create', type, title: draft.trim(), daysOfWeek: addingHabit ? days : undefined })}>
					<ShellIcon name="sliders" size={19} color={colors.muted} />
				</CuePressable>
				<CuePressable accessibilityRole="button" accessibilityLabel={'Add ' + type} disabled={!input}
					accessibilityState={{ disabled: !input }} style={({ pressed }) => [styles.touch, pressed && styles.pressed]} onPress={quickAdd}>
					<View style={[styles.submit, !!input && styles.ready]}>
						<ShellIcon name="add" color={input ? colors.surface : colors.muted} size={21} />
					</View>
				</CuePressable>
			</View>
			{addingHabit && <View style={styles.days}>
				<HabitDays days={days} onChange={setDays} />
				{!days.length && <Text accessibilityRole="alert" style={styles.warning}>Choose at least one day.</Text>}
			</View>}
			{groupGoals(shown, pins, priority, now).map(([section, goals]) => <View key={section}>
				<View style={styles.section}>
					<Text accessibilityRole="header" style={[styles.sectionName, section === 'Overdue' && styles.late]}>{section}</Text>
					<Text style={styles.meta}>{goals.length}</Text>
				</View>
				{goals.map(renderGoal)}
			</View>)}
			{!shown.length && <View style={styles.empty}>
				<ShellIcon name={filter === 'habit' ? 'loop' : doneToday ? 'check' : 'leaf'} color={colors.muted} size={26} />
				<Text style={styles.emptyTitle}>{filter === 'habit' ? 'No habits yet' : filter === 'task' ? 'No open tasks' : doneToday ? 'All caught up' : 'A fresh page'}</Text>
			</View>}
		</View>}
		{completed && shown.length > 0 && <View style={styles.page}>{shown.map(renderGoal)}</View>}
		{completed && !shown.length && !(view === 'pending' && harvestSummary) && (lockIn ? <EmptyState icon="check" title="No completed goals" description="Completed tasks and habits will appear here." /> :
			<EmptyState icon="spark" title={view === 'pending' ? 'No rewards waiting' : 'No history yet'} description={view === 'pending' ? 'Finish a task or habit to earn rewards.' : 'Collected tasks and habits will appear here.'} />)}
		{completed && (lockIn ? history.length > limit : view === 'history' && store.archived.length > limit) && <ActionButton tone="quiet" label="Show older goals" onPress={() => setLimit(limit + 20)} />}
		{editorTarget && <GoalEditorModal target={editorTarget} customCategories={customCategories}
			onClose={() => setEditorTarget(undefined)}
			onSaved={() => {
				if (editorTarget.kind === 'create') {
					clearDraft();
					if (filter !== 'all') setFilter(editorTarget.type);
				}
			}} />}
	</>;
}

function GoalCard({ goal, priority, history, reward, onComplete, onUndo, onEdit, onRemove, now }: {
	goal: Goal; priority: boolean; history: Goal[]; reward?: GoalReward; onComplete: () => boolean; now: Date;
	onUndo?: () => boolean; onEdit?: () => void; onRemove?: () => void;
}) {
	const [stepsOpen, setStepsOpen] = useState(goal.status === 'incomplete');
	const [panel, setPanel] = useState<'details' | 'actions' | 'checklist' | 'delete'>();
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const expanded = panel === 'details';
	const showActions = !!onEdit && !!panel && !expanded;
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
	const meta = goal.type === 'task' ? goal.estimatedMinutes + ' min'
		: ritual ? (goal.lastRewardedOn === new Date().toISOString().slice(0, 10) ? 'Done today' : 'Automatic')
		: scheduleLabel(goal) + (goal.streak ? ' · Streak ' + goal.streak : '');
	const detail = [active && priority ? 'Priority' : '',
		meta, active && goal.importance !== 'not-important' && (goal.importance === 'important-plus' ? 'Highest' : 'High')].filter(Boolean).join(' · ');
	const toggleDetails = () => setPanel(expanded ? undefined : 'details');
	const focus = () => launchFocus({ goalIds: [goal.id] });
	return <View style={styles.card}>
		<View style={[styles.row, styles.mainRow]}>
			{active ? <CuePressable accessibilityRole={blocked ? 'button' : 'checkbox'}
				accessibilityLabel={(blocked ? 'Checklist for ' : 'Complete ') + goal.title}
				accessibilityState={blocked ? { expanded: stepsOpen } : { checked: false }}
				cue={lockIn || blocked ? 'select' : 'reward'} style={styles.touch}
				onPress={blocked ? () => setStepsOpen(!stepsOpen) : onComplete}>
				<View style={[styles.box, goal.type === 'habit' && styles.round]}>
					{blocked && <ShellIcon name={stepsOpen ? 'up' : 'down'} size={14} color={colors.ink} />}
				</View>
			</CuePressable> : <View style={styles.touch}>
				<ShellIcon name={scheduled ? 'loop' : ritual && goal.status === 'incomplete' ? 'spark' : 'check'} color={colors.ink} />
			</View>}
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityHint="Show goal details"
				style={[styles.copy, styles.titleTouch]} onPress={toggleDetails}>
				<Text style={styles.goalTitle}>{goal.title}</Text>
				<Text style={styles.meta}>{detail}</Text>
				{scheduled && <Text style={styles.tool}>Next · {shortDate(scheduled, now)}</Text>}
				{goal.completedAt && <Text style={styles.meta}>{new Date(goal.completedAt).toLocaleString()}</Text>}
				{active && plannedFor && <Text style={styles.tool}>Planned for {shortDate(plannedFor, now)}</Text>}
				{active && goal.dueAt && <Text style={[styles.meta, new Date(goal.dueAt) < now && styles.late]}>{deadlineLabel(goal.dueAt, now)}</Text>}
				{!lockIn && goal.challenge !== 'none' && <Text style={styles.tool}>Challenge · {goal.challenge}</Text>}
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
			{onUndo && <CuePressable accessibilityRole="button" style={styles.touch} accessibilityLabel={'Undo ' + goal.title} onPress={onUndo}>
				<Text style={styles.tool}>Undo</Text>
			</CuePressable>}
			{onEdit ? <CuePressable accessibilityRole="button" accessibilityLabel={'Options for ' + goal.title} accessibilityState={{ expanded: showActions }}
				style={styles.touch} onPress={() => setPanel(showActions ? undefined : 'actions')}>
				<ShellIcon name={showActions ? 'close' : 'more'} color={showActions ? colors.gold : colors.muted} />
			</CuePressable> : <CuePressable accessibilityRole="button" accessibilityLabel={'Details for ' + goal.title} accessibilityState={{ expanded }}
				style={styles.touch} onPress={toggleDetails}>
				<ShellIcon name={expanded ? 'up' : 'down'} size={18} color={colors.muted} />
			</CuePressable>}
		</View>
		{showActions && <View style={styles.actions}>
			{panel === 'delete' ? <>
				<ActionButton compact tone="danger" label="Confirm deletion" onPress={onRemove} />
				<ActionButton compact tone="quiet" label="Cancel" onPress={() => setPanel('actions')} />
			</> : panel === 'checklist' ? <QuickStep goal={goal} close={() => setPanel('actions')} /> : <>
				{active && !running && <QuickAction icon="play" label="Focus" onPress={focus} />}
				<QuickAction icon="tasks" label="Checklist" onPress={() => { setStepsOpen(true); setPanel('checklist'); }} />
				<QuickAction icon="edit" label="Edit" onPress={() => { setPanel(undefined); onEdit(); }} />
				<QuickAction icon="trash" label="Delete" onPress={() => setPanel('delete')} />
			</>}
		</View>}
		{goal.type === 'habit' && goal.status === 'incomplete' && <HabitWeek habit={goal} history={history} now={now} expanded={expanded} />}
		<GoalChecklist inset goal={goal} open={stepsOpen} onToggle={() => setStepsOpen(!stepsOpen)} />
		{reward && <RewardLine reward={reward} inset />}
		{expanded && ritual && <Text style={styles.note}>{goal.description}</Text>}
		{active && recovering && <Text style={styles.note}>Streak {goal.streakState} · Check in to resume</Text>}
		{!ritual && expanded && <View style={styles.details}>
			{active && !running && <View style={styles.focus}>
				<Text style={[uiStyles.body, styles.copy]}>{next?.title ?? (goal.subgoals.length ? 'Steps complete' : goal.archetype.charAt(0).toUpperCase() + goal.archetype.slice(1))}</Text>
				<ActionButton compact cue={false} tone="secondary" label={'Focus · ' + minutes + ' min'}
					accessibilityLabel={'Focus for ' + minutes + ' minutes on ' + (next?.title ?? goal.title)}
					onPress={focus} />
			</View>}
			{goal.description && <Text style={uiStyles.body}>{goal.description}</Text>}
			<Text style={uiStyles.muted}>{goal.category} · {goal.archetype} · {goal.difficulty} · {goal.importance === 'not-important' ? 'normal importance' : goal.importance === 'important' ? 'high importance' : 'highest importance'}{goal.type === 'habit' ? ' · ' + goal.streakState : ''}</Text>
			{scheduled && !onEdit && <Text style={uiStyles.muted}>{lockIn ? 'Edit this habit when its next cycle starts.' : 'Collect the last check-in to edit this upcoming habit.'}</Text>}
			{active && goal.type === 'task' && <>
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
			{onEdit && <ActionButton compact icon="edit" tone="secondary" label="Edit" onPress={onEdit} />}
		</View>}
	</View>;
}

function QuickAction({ icon, label, onPress }: { icon: ShellIconName; label: string; onPress: () => void }) {
	const color = icon === 'trash' ? colors.crimsonBright : colors.ink;
	return <CuePressable accessibilityRole="button" accessibilityLabel={label} cue={icon === 'play' ? false : 'tap'}
		style={({ pressed }) => [styles.action, pressed && styles.pressed]} onPress={onPress}>
		<ShellIcon name={icon} size={18} color={color} />
		<Text style={[styles.meta, { color }]}>{label}</Text>
	</CuePressable>;
}

function HabitWeek({ habit, history, now, expanded }: { habit: HabitGoal; history: Goal[]; now: Date; expanded: boolean }) {
	const days = habitWeek(habit, history, now);
	const missed = days.filter(day => day.status === 'missed').length;
	const next = habit.scheduledFor ?? nextHabitDate(habit, now, true).toISOString();
	const today = days[6].status;
	return <View style={styles.habit}>
		<View style={styles.week}>
			{days.map(({ date, status }, index) => {
				const checked = status === 'completed';
				return <View key={index} accessible accessibilityLabel={date.toDateString() + ', ' + status}
					style={[styles.day, status === 'missed' && styles.missed, index === 6 && styles.today, checked && styles.checked]}>
					<Text style={[styles.weekday, status === 'missed' && styles.late, checked && styles.light]}>{date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2)}</Text>
					{checked ? <ShellIcon name="check" size={13} color={colors.surface} />
						: status === 'rest' ? <ShellIcon name="moon" size={12} color={colors.muted} />
						: <Text style={[styles.date, status === 'missed' && styles.late]}>{status === 'before start' ? '–' : date.getDate()}</Text>}
				</View>;
			})}
		</View>
		{expanded && <Text style={styles.meta}>{today === 'completed' ? 'Done today' : today === 'rest' ? habit.scheduledFor ? 'Rest day' : 'Rest day · Next ' + shortDate(next, now) : 'Check in today'}
			{missed ? ` · ${missed} missed in 7 days` : ''}</Text>}
	</View>;
}

function RewardLine({ reward, inset }: { reward: GoalReward; inset?: boolean }) {
	const entries = [
		['XP', reward.xp],
		['Dark Energy', reward.darkEnergy],
		['Shards', reward.shards],
		['Quarks', reward.quarks],
		['Fury ↓', reward.furyReduction],
	].filter(([, value]) => !decimal(value).eq(0));
	return <Text style={[styles.reward, inset && styles.note]}>{entries.length ? entries.map(([label, value]) => `${label} ${formatDecimal(value)}`).join('  ·  ') : 'No reward (Emergency Directive)'}</Text>;
}

const sumRewards = (rewards: GoalReward[]): GoalReward =>
	(['xp', 'darkEnergy', 'shards', 'furyReduction', 'quarks'] as const).reduce(
		(total, key) => ({ ...total, [key]: rewards.reduce((sum, reward) => sum.plus(reward[key]), decimal(0)).toString() }),
		{ xp: '0', darkEnergy: '0', shards: '0', furyReduction: '0', quarks: '0' },
	);

const styles = StyleSheet.create({
	heading: { color: colors.ink, fontFamily: appFonts.display, fontSize: 22 },
	link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
	progress: { flexDirection: 'row', alignItems: 'center', gap: space.md },
	caption: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	filters: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
	filter: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
	selected: { borderColor: colors.gold },
	page: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radius.medium, overflow: 'hidden', paddingBottom: 6 },
	composer: { flexDirection: 'row', padding: space.sm, paddingLeft: space.md, alignItems: 'center' },
	habitSwitch: { minHeight: 44, paddingHorizontal: 6, borderRadius: radius.small, flexDirection: 'row', alignItems: 'center', gap: 4 },
	repeating: { backgroundColor: colors.goldSoft },
	days: { marginHorizontal: space.sm, marginBottom: space.sm },
	input: { flex: 1, minWidth: 0, padding: 4, minHeight: 44, color: colors.ink, fontFamily: appFonts.medium, fontSize: 16 },
	submit: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceRaised, justifyContent: 'center', alignItems: 'center' },
	ready: { backgroundColor: colors.gold },
	tool: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 13 },
	section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surfaceRaised, paddingHorizontal: space.lg, paddingVertical: 7 },
	sectionName: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1.2 },
	empty: { alignItems: 'center', gap: space.sm, padding: space.xl, borderTopWidth: 1, borderColor: colors.line },
	emptyTitle: { fontFamily: appFonts.display, fontSize: 25, color: colors.ink },
	card: { borderTopWidth: 1, borderColor: colors.line },
	mainRow: { paddingHorizontal: 4, paddingVertical: space.sm },
	actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', marginHorizontal: space.sm, marginBottom: space.sm, borderRadius: radius.small, backgroundColor: colors.surfaceRaised, padding: space.xs },
	action: { flex: 1, minHeight: 48, minWidth: 60, justifyContent: 'center', alignItems: 'center', gap: 3 },
	details: { padding: space.md, margin: space.sm, borderRadius: radius.medium, backgroundColor: colors.surface, gap: space.sm },
	note: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 13, marginHorizontal: space.lg, marginBottom: space.md },
	focus: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
	row: { flexDirection: 'row', alignItems: 'center' },
	copy: { flex: 1, minWidth: 0, gap: 2 },
	titleTouch: { minHeight: 44, justifyContent: 'center' },
	touch: { minHeight: 44, width: 44, justifyContent: 'center', alignItems: 'center' },
	box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
	round: { borderRadius: 12 },
	pressed: { opacity: 0.7 },
	switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, flexWrap: 'wrap' },
	goalTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	meta: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12 },
	gold: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	warning: { color: colors.crimsonBright, fontFamily: appFonts.semibold, fontSize: 12 },
	success: { color: colors.green, fontFamily: appFonts.semibold, fontSize: 13 },
	reward: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, lineHeight: 18 },
	habit: { gap: 5, marginLeft: 48, marginRight: space.md, marginBottom: space.md },
	week: { flexDirection: 'row', gap: 4 },
	day: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: colors.line },
	today: { borderColor: colors.gold, borderWidth: 1.5 },
	missed: { backgroundColor: colors.crimsonSoft },
	late: { color: colors.crimsonBright },
	checked: { backgroundColor: colors.green },
	weekday: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10 },
	date: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
	light: { color: colors.surface },
});
