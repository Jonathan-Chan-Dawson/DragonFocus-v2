import { GoalEditorModal, type EditorTarget } from '@/components/pages/earth/GoalEditorModal';
import { ActionButton, Card, EmptyState, PageIntro, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { Goal, GoalReward } from '@/types/goals.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

const { colors, space } = dragonTheme;
type GoalFilter = 'habit' | 'task' | 'special-habit' | 'all';

const GOAL_FILTERS = [
	{ id: 'habit', label: 'Habits' },
	{ id: 'task', label: 'Tasks' },
	{ id: 'all', label: 'All' },
	{ id: 'special-habit', label: 'Rituals' },
] as const;

export function GoalBoard({ completed }: { completed: boolean }) {
	const store = useProductivityStore(state => state.goals);
	const customCategories = useProductivityStore(state => state.surveyPreferences.customGoalCategories);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const isPremium = usePremiumStore(state => state.isPremium);
	const [filter, setFilter] = useState<GoalFilter>('all');
	const [editorTarget, setEditorTarget] = useState<EditorTarget>();
	const [harvestSummary, setHarvestSummary] = useState<GoalReward>();
	const active = [...store.incompleteHabits, ...store.incompleteTasks];
	const goals = completed ? [...store.completed, ...store.specialHabits.filter(goal => goal.status === 'completed')] : active;
	const shown =
		filter === 'special-habit' ? store.specialHabits.filter(goal => goal.status === (completed ? 'completed' : 'incomplete'))
		: filter === 'all' ? goals
		: goals.filter(goal => goal.type === filter);

	return (
		<>
			<PageIntro eyebrow={completed ? 'Ready for rewards' : 'Today'} title={completed ? 'Harvest Goals' : 'Active Goals'} description={completed ? 'Undo any mistakes before collecting your rewards.' : `${store.incompleteTasks.length} tasks · ${store.incompleteHabits.length} habits`} />
			<TabStrip tabs={GOAL_FILTERS} value={filter} onChange={setFilter} />
			{!completed ?
				<View style={styles.addRow}>
						<ActionButton label="New habit" onPress={() => setEditorTarget({ kind: 'create', type: 'habit' })} />
						<ActionButton tone="secondary" label="New task" onPress={() => setEditorTarget({ kind: 'create', type: 'task' })} />
					</View>
			: null}
			{store.lastWarning ? <Card accent="crimson"><Text style={styles.warning}>⚠️ {store.lastWarning}</Text></Card> : null}
			{harvestSummary ?
				<Card accent="gold">
					<SectionTitle title="Harvest collected" detail="Added to your balance after today’s shard cap." />
					<RewardLine reward={harvestSummary} />
				</Card>
			: null}
			<View style={styles.goalList}>
				{shown.length ?
					shown.map(goal => (
						<GoalCard
							key={goal.id}
							goal={goal}
							completed={completed}
							reward={completed ? store.previewGoalReward(goal.id, mode) : undefined}
							rewardsHidden={completed && mode === 'lock-in'}
							onAction={() => (completed ? store.restoreGoal(goal.id) : store.completeGoal(goal.id))}
							onEdit={goal.type === 'special-habit' || completed ? undefined : () => setEditorTarget({ kind: 'edit', goal })}
							onRemove={goal.type === 'special-habit' || completed ? undefined : () => store.removeGoal(goal.id)}
						/>
					))
				: <EmptyState icon={completed ? '✦' : '✓'} title={completed ? 'Nothing waiting to harvest' : 'Clear skies'} description={completed ? 'Completed goals stay here until you undo or harvest them.' : 'Add a goal or enjoy the quiet.'} />}
			</View>
			{completed ?
				<Card accent={store.pendingHarvestIds.length ? 'crimson' : 'gold'}>
					<SectionTitle title="Harvest rewards" detail={`${store.pendingHarvestIds.length} reward ${store.pendingHarvestIds.length === 1 ? 'bundle is' : 'bundles are'} ready. Normal shards: ${store.shardsHarvestedToday}/${isPremium ? 250 : 50} today. Harvest Challenge bonuses bypass the cap.`} action={<ActionButton compact tone="quiet" label={`Auto: ${store.autoHarvestEnabled ? 'On' : 'Off'}`} onPress={() => store.setAutoHarvest(!store.autoHarvestEnabled)} />} />
					{mode === 'lock-in' ? <Text style={uiStyles.muted}>Reward amounts and harvesting stay hidden until Lock-In is disabled.</Text> : null}
					<ActionButton
						cue="reward"
						label={`Harvest all (${store.pendingHarvestIds.length})`}
						disabled={!store.pendingHarvestIds.length || mode === 'lock-in'}
						onPress={() => {
							const rewards = store.harvestAllPending(mode);
							setHarvestSummary(sumRewards(rewards));
							return rewards.length > 0;
						}}
					/>
				</Card>
			: <View style={styles.surveyRow}>
					<ActionButton tone="quiet" label="Check in" onPress={() => router.push('/check-in-survey')} />
					<ActionButton tone="quiet" label="Check out" onPress={() => router.push('/check-out-survey')} />
				</View>}
			{editorTarget ? <GoalEditorModal key={editorTarget.kind === 'edit' ? editorTarget.goal.id : `create-${editorTarget.type}`} target={editorTarget} customCategories={customCategories} onClose={() => setEditorTarget(undefined)} /> : null}
		</>
	);
}

function GoalCard({ goal, completed, reward, rewardsHidden, onAction, onEdit, onRemove }: { goal: Goal; completed: boolean; reward?: GoalReward; rewardsHidden?: boolean; onAction: () => boolean; onEdit?: () => void; onRemove?: () => void }) {
	const [deleting, setDeleting] = useState(false);
	return (
		<Animated.View entering={FadeInDown.duration(240)}>
			<Card>
				<View style={styles.goalRow}>
					<View style={styles.goalCopy}>
						<View style={uiStyles.wrap}>
							<Text style={styles.goalType}>{goal.type.replace('-', ' ')}</Text>
							<Text style={styles.goalMeta}>{goal.category}</Text>
							<Text style={styles.goalMeta}>{goal.archetype}</Text>
							<Text style={styles.goalMeta}>{goal.difficulty}</Text>
							{goal.challenge !== 'none' ? <Text style={styles.challenge}>{goal.challenge}</Text> : null}
						</View>
						<Text style={styles.goalTitle}>{goal.title}</Text>
						{goal.description ? <Text style={uiStyles.muted}>{goal.description}</Text> : null}
						<Text style={uiStyles.muted}>{goal.importance.replace('-', ' ')}{goal.type !== 'task' ? ` · ${goal.streak} streak · ${goal.streakState}` : ` · ${goal.estimatedMinutes} min`}{goal.dueAt ? ` · Due ${new Date(goal.dueAt).toLocaleString()}` : ''}</Text>
						{rewardsHidden ? <Text style={styles.rewardHidden}>Rewards hidden during Lock-In</Text> : reward ? <RewardLine reward={reward} /> : null}
					</View>
					{deleting ? <View style={styles.goalActions}>
						<ActionButton compact tone="danger" label="Confirm deletion" onPress={onRemove} />
						<ActionButton compact tone="quiet" label="Cancel" onPress={() => setDeleting(false)} />
					</View> : <View style={styles.goalActions}>
						<ActionButton cue={completed ? 'tap' : 'reward'} compact tone={completed ? 'quiet' : 'primary'} label={completed ? 'Undo' : goal.type === 'special-habit' ? 'Automatic' : 'Done'} disabled={!completed && goal.type === 'special-habit'} onPress={onAction} />
						{onEdit ? <ActionButton compact tone="quiet" label="Edit" onPress={onEdit} /> : null}
						{onRemove ? <ActionButton compact tone="quiet" label="Delete" onPress={() => setDeleting(true)} /> : null}
					</View>}
				</View>
			</Card>
		</Animated.View>
	);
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
	addRow: { flexWrap: 'wrap', flexDirection: 'row', gap: space.sm },
	goalList: { gap: space.sm },
	goalRow: { gap: space.md },
	goalCopy: { gap: 5 },
	goalActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	goalTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 17 },
	goalType: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 11, textTransform: 'uppercase' },
	goalMeta: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textTransform: 'uppercase' },
	challenge: { color: colors.violet, fontFamily: appFonts.bold, fontSize: 10, textTransform: 'uppercase' },
	warning: { color: colors.danger, fontFamily: appFonts.semibold, fontSize: 12, lineHeight: 18 },
	reward: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, lineHeight: 17 },
	rewardHidden: { color: colors.violet, fontFamily: appFonts.semibold, fontSize: 11 },
	surveyRow: { flexWrap: 'wrap', flexDirection: 'row', gap: space.sm },
});
