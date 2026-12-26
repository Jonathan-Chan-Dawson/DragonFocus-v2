import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, EmptyState, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { canUndoCompletion, WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { Goal, GoalReward, HabitGoal } from '@/types/goals.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GoalChecklist } from './GoalChecklist';
import { GoalEditorModal, type EditorTarget } from './GoalEditorModal';

const { colors, radius, space } = dragonTheme;
const filters = [
	{ id: 'all', label: 'All' },
	{ id: 'task', label: 'Tasks' },
	{ id: 'habit', label: 'Habits' },
	{ id: 'special-habit', label: 'Rituals' },
] as const;
const rewardViews = [{ id: 'pending', label: 'To collect' }, { id: 'history', label: 'History' }] as const;
const shortDate = (date: string) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const scheduleLabel = (habit: HabitGoal) => habit.repeat === 'custom'
	? WEEKDAYS.filter(day => habit.daysOfWeek.includes(day)).map(day => day.slice(0, 3)).join(', ')
	: { daily: 'Daily', weekdays: 'Mon–Fri', weekly: 'Weekly', biweekly: 'Every 2 weeks' }[habit.repeat];

export function GoalBoard({ completed, onReview }: { completed: boolean; onReview?: () => void }) {
	const store = useProductivityStore(state => state.goals);
	const customCategories = useProductivityStore(state => state.surveyPreferences.customGoalCategories);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const isPremium = usePremiumStore(state => state.isPremium);
	const [filter, setFilter] = useState<typeof filters[number]['id']>('all');
	const [view, setView] = useState<'pending' | 'history'>('pending');
	const [editorTarget, setEditorTarget] = useState<EditorTarget>();
	const [harvestSummary, setHarvestSummary] = useState<GoalReward>();
	const [limit, setLimit] = useState(20);
	const pending = [...store.completed, ...store.specialHabits.filter(goal => goal.status === 'completed')];
	const history = [...store.completed, ...store.archived];
	const today = new Date().toDateString();
	const doneToday = history.filter(goal => goal.completedAt && new Date(goal.completedAt).toDateString() === today).length;
	const active = [...store.incompleteTasks, ...store.incompleteHabits].sort((a, b) =>
		(a.dueAt ? Date.parse(a.dueAt) : Infinity) - (b.dueAt ? Date.parse(b.dueAt) : Infinity));
	const shown = completed ? view === 'history' ? [...store.archived].reverse().slice(0, limit) : pending
		: filter === 'special-habit' ? store.specialHabits
		: filter === 'all' ? active : active.filter(goal => goal.type === filter);
	const upcoming = !completed && (filter === 'habit' || filter === 'all')
		? [...store.scheduledHabits].sort((a, b) => (a.scheduledFor ?? '').localeCompare(b.scheduledFor ?? '')) : [];
	const [recentId, setRecentId] = useState<string>();
	const recent = pending.find(goal => goal.id === recentId && canUndoCompletion(goal, store.scheduledHabits));
	const renderGoal = (goal: Goal) => {
		const scheduled = goal.type === 'habit' && Boolean(goal.scheduledFor);
		const waiting = goal.type === 'habit' && scheduled && pending.some(item => item.id === goal.previousId);
		const editable = goal.type !== 'special-habit' && !completed && !waiting;
		return <GoalCard key={goal.id} goal={goal}
			history={history}
			reward={completed && goal.status === 'completed' ? store.previewGoalReward(goal.id, mode) : undefined}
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
		{completed ? <>
			<TabStrip tabs={rewardViews} value={view} onChange={setView} />
			{view === 'pending' && <Card accent="gold">
				<SectionTitle title="Harvest rewards" detail={mode === 'lock-in' ? 'Turn off Lock-In to see and collect your rewards.' : 'Undo mistakes before collecting.'} />
				<ActionButton cue="reward" label={`Harvest all (${pending.length})`} disabled={!pending.length || mode === 'lock-in'}
					onPress={() => {
						const rewards = store.harvestAllPending(mode);
						setHarvestSummary(sumRewards(rewards));
						return rewards.length > 0;
					}} />
				<CuePressable accessibilityRole="switch" accessibilityState={{ checked: store.autoHarvestEnabled }}
					style={styles.switchRow} onPress={() => store.setAutoHarvest(!store.autoHarvestEnabled)}>
					<Text style={uiStyles.body}>Auto-harvest at midnight</Text>
					<Text style={styles.gold}>{store.autoHarvestEnabled ? 'On' : 'Off'}</Text>
				</CuePressable>
				{mode !== 'lock-in' && <Text style={uiStyles.muted}>{store.shardsHarvestedToday}/{isPremium ? 250 : 50} daily shards collected. Challenge bonuses bypass this cap.</Text>}
			</Card>}
			{view === 'pending' && harvestSummary && mode !== 'lock-in' && <Card accent="green">
				<SectionTitle title="Harvest collected" /><RewardLine reward={harvestSummary} />
			</Card>}
		</> : <>
			<SectionTitle title="Tasks & habits" detail={`${doneToday} done today · ${active.length} open`}
				action={onReview && pending.length ? <ActionButton compact tone="secondary" label={`Rewards (${pending.length})`} onPress={onReview} /> : undefined} />
			{doneToday + active.length > 0 && <ProgressBar value={doneToday} max={doneToday + active.length} color={colors.green} />}
			<View style={uiStyles.row}>
				{(['task', 'habit'] as const).map(type => <CuePressable key={type} accessibilityRole="button"
					style={({ pressed }) => [styles.add, type === 'habit' && styles.addHabit, pressed && styles.pressed]}
					onPress={() => setEditorTarget({ kind: 'create', type })}>
					<ShellIcon name="add" size={17} color={type === 'habit' ? colors.gold : colors.ink} />
					<Text style={[styles.addText, type === 'habit' && styles.gold]}>New {type}</Text>
				</CuePressable>)}
			</View>
			<TabStrip tabs={filters} value={filter} onChange={setFilter} />
			{recent && <View style={uiStyles.row}>
				<Text accessibilityLiveRegion="polite" numberOfLines={2} style={[styles.copy, styles.success]}>{recent.title} completed</Text>
				<ActionButton compact tone="quiet" label="Undo" onPress={() => store.restoreGoal(recent.id)} />
			</View>}
			{filter === 'special-habit' && <View style={uiStyles.wrap}>
				<ActionButton tone="quiet" label="Check in" onPress={() => router.push('/check-in-survey')} />
				<ActionButton tone="quiet" label="Check out" onPress={() => router.push('/check-out-survey')} />
			</View>}
		</>}
		{store.lastWarning && <View style={uiStyles.row}><ShellIcon name="warning" color={colors.danger} size={18} /><Text accessibilityRole="alert" style={[styles.copy, styles.warning]}>{store.lastWarning}</Text></View>}
		{shown.map(renderGoal)}
		{!shown.length && !upcoming.length && (completed ?
			<EmptyState icon="spark" title={view === 'pending' ? 'No rewards waiting' : 'No history yet'} description={view === 'pending' ? 'Finish a task or habit to earn rewards.' : 'Collected tasks and habits will appear here.'} />
			: <EmptyState icon="check" title={filter === 'task' ? 'No open tasks' : filter === 'habit' ? 'No habits yet' : 'Your list is clear'}
				description={filter === 'habit' ? 'Choose New habit to set a repeat schedule.' : 'Choose New task for one-time work or New habit for a routine.'} />)}
		{upcoming.length > 0 && <><SectionTitle title="Upcoming habits" />{upcoming.map(renderGoal)}</>}
		{completed && view === 'history' && store.archived.length > limit && <ActionButton tone="quiet" label="Show older goals" onPress={() => setLimit(limit + 20)} />}
		{editorTarget && <GoalEditorModal target={editorTarget} customCategories={customCategories}
			onClose={() => setEditorTarget(undefined)}
			onSaved={() => {
				if (editorTarget.kind === 'create' && filter !== 'all') setFilter(editorTarget.type);
			}} />}
	</>;
}

function GoalCard({ goal, history, reward, onComplete, onUndo, onEdit, onRemove }: {
	goal: Goal; history: Goal[]; reward?: GoalReward; onComplete: () => boolean;
	onUndo?: () => boolean; onEdit?: () => void; onRemove?: () => void;
}) {
	const [deleting, setDeleting] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const pinned = useProductivityStore(state => state.pomodoro.pinnedGoalIds.includes(goal.id));
	const scheduled = goal.type === 'habit' && goal.scheduledFor;
	const ritual = goal.type === 'special-habit';
	const active = goal.status === 'incomplete' && !scheduled && !ritual;
	const blocked = goal.subgoals.some(step => !step.completedAt);
	const meta = goal.type === 'task' ? 'Task · ' + goal.estimatedMinutes + ' min'
		: ritual ? (goal.lastRewardedOn === new Date().toISOString().slice(0, 10) ? 'Done today' : 'Automatic')
		: scheduleLabel(goal) + ' · ' + goal.streak + ' streak';
	return <Card style={styles.card}>
		<View style={styles.row}>
			{active && <CuePressable accessibilityRole="checkbox" accessibilityLabel={'Complete ' + goal.title}
				accessibilityState={{ checked: false, disabled: blocked }} disabled={blocked} cue="reward" style={styles.touch} onPress={onComplete}>
				<View style={[styles.box, blocked && styles.blocked]} />
			</CuePressable>}
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityHint="Show goal details"
				style={styles.copy} onPress={() => setExpanded(!expanded)}>
				<Text style={styles.meta}>{meta}</Text>
				<Text style={styles.goalTitle}>{goal.title}</Text>
				{scheduled && <Text style={styles.success}>Next on {shortDate(scheduled)}</Text>}
				{goal.completedAt && <Text style={uiStyles.muted}>{new Date(goal.completedAt).toLocaleString()}</Text>}
				{active && goal.dueAt && <Text style={[uiStyles.muted, new Date(goal.dueAt) < new Date() && styles.warning]}>Due {new Date(goal.dueAt).toLocaleString()}</Text>}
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
		{goal.type === 'habit' && goal.status === 'incomplete' && <HabitWeek habit={goal} history={history} />}
		<GoalChecklist goal={goal} />
		{goal.challenge !== 'none' && <Text style={styles.gold}>Challenge · {goal.challenge}</Text>}
		{reward && <RewardLine reward={reward} />}
		{ritual && <Text style={uiStyles.muted}>{goal.description}</Text>}
		{expanded && !ritual && <>
			{goal.description && <Text style={uiStyles.body}>{goal.description}</Text>}
			<Text style={uiStyles.muted}>{goal.category} · {goal.archetype} · {goal.difficulty} · {goal.importance.replace('-', ' ')}{goal.type === 'habit' ? ' · ' + goal.streakState : ''}</Text>
			{scheduled && !onEdit && <Text style={uiStyles.muted}>Collect the last check-in to edit this upcoming habit.</Text>}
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

function HabitWeek({ habit, history }: { habit: HabitGoal; history: Goal[] }) {
	const series = habit.seriesId ?? habit.id;
	const days = new Set(history.flatMap(item => item.type === 'habit' && (item.seriesId ?? item.id) === series && item.completedAt
		? [new Date(item.completedAt).toDateString()] : []));
	return <View style={styles.week}>
		{Array.from({ length: 7 }, (_, index) => {
			const date = new Date();
			date.setDate(date.getDate() - 6 + index);
			const checked = days.has(date.toDateString());
			return <View key={index} accessible accessibilityLabel={date.toDateString() + (checked ? ', completed' : ', no check-in')}
				style={[styles.day, index === 6 && styles.today, checked && styles.checked]}>
				<Text style={[styles.weekday, checked && styles.dark]}>{date.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
				{checked ? <ShellIcon name="check" size={16} color={colors.canvas} /> : <Text style={styles.date}>{date.getDate()}</Text>}
			</View>;
		})}
	</View>;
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
	checked: { backgroundColor: colors.green },
	weekday: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10 },
	date: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
	dark: { color: colors.canvas },
});
