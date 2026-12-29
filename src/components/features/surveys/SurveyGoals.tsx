import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { GoalChecklist } from '@/components/pages/earth/GoalChecklist';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { canUndoCompletion } from '@/store/store-productivity/habit-schedule';
import type { Goal } from '@/types/goals.types';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

interface SurveyGoalsProps {
	morning: boolean;
	goals: Goal[];
	priority?: string;
	completed: string[];
	onChoose: (id: string) => void;
	onEdit: (goal: Goal) => void;
}

export function SurveyGoals({ morning, goals, priority, completed, onChoose, onEdit }: SurveyGoalsProps) {
	const [expanded, setExpanded] = useState(false);
	const [details, setDetails] = useState<string>();
	const shortList = goals.filter((goal, index) => index < 3 || priority === goal.id || completed.includes(goal.id));
	if (!goals.length) return null;

	return <View style={styles.group}>
		<Text accessibilityRole="header" style={styles.heading}>{morning ? 'What comes first?' : 'What did you finish?'}</Text>
		<View style={styles.page}>
			{(expanded ? goals : shortList).map((goal, index) => {
				const selected = morning ? priority === goal.id : completed.includes(goal.id);
				const blocked = !morning && goal.subgoals.some(item => !item.completedAt);
				const open = details === goal.id;
				return <View key={goal.id} style={[styles.item, index > 0 && styles.rule, selected && styles.selected]}>
					<View style={styles.row}>
						<CuePressable accessibilityRole={blocked && !selected ? 'button' : 'checkbox'} cue="select"
							accessibilityState={blocked && !selected ? { expanded: open } : { checked: selected }}
							accessibilityHint={blocked ? 'Open the checklist to finish the remaining steps' : undefined}
							onPress={() => blocked && !selected ? setDetails(open ? undefined : goal.id) : onChoose(goal.id)} style={styles.pick}>
							<View style={[styles.box, morning && styles.round, selected && styles.filled]}>
								{selected && <ShellIcon name="check" size={14} color={colors.paper} />}
							</View>
							<View style={styles.copy}>
								<Text style={[styles.name, styles.taskName]} numberOfLines={open ? undefined : 2}>{goal.title}</Text>
								{blocked ? <Text style={styles.detail}>Finish checklist</Text>
									: !morning && priority === goal.id && <Text style={styles.detail}>Today’s priority</Text>}
							</View>
						</CuePressable>
						<CuePressable accessibilityRole="button" accessibilityLabel={'Details for ' + goal.title}
							accessibilityState={{ expanded: open }} onPress={() => setDetails(open ? undefined : goal.id)} style={styles.details}>
							<ShellIcon name={open ? 'up' : 'down'} size={17} color={colors.paperMuted} />
						</CuePressable>
					</View>
					{open && <View style={styles.body}>
						<Text style={uiStyles.muted}>{goal.type === 'task' ? 'Task' : 'Habit'} · {goal.category} · {goal.difficulty}</Text>
						{!!goal.description && <Text style={uiStyles.body}>{goal.description}</Text>}
						<GoalChecklist goal={goal} />
						<ActionButton compact tone="quiet" label="Edit goal" accessibilityLabel={'Edit ' + goal.title} onPress={() => onEdit(goal)} />
					</View>}
				</View>;
			})}
		</View>
		{(expanded || goals.length > shortList.length) && <CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
			style={styles.link} onPress={() => setExpanded(!expanded)}>
			<Text style={styles.action}>{expanded ? 'Show fewer goals' : 'All ' + goals.length + ' goals'}</Text>
			<ShellIcon name={expanded ? 'up' : 'down'} color={colors.gold} size={15} />
		</CuePressable>}
	</View>;
}

export function CompletedGoals({ goals, undoIds, onToggle }: { goals: Goal[]; undoIds: string[]; onToggle: (id: string) => void }) {
	const [expanded, setExpanded] = useState(false);
	const scheduled = useProductivityStore(state => state.goals.scheduledHabits);
	if (!goals.length) return null;
	return <View style={styles.card}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.pick}>
			<ShellIcon name="check" size={18} color={colors.green} />
			<Text style={[styles.name, styles.copy]}>Review completed goals ({goals.length})</Text>
			<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={colors.gold} />
		</CuePressable>
		{expanded && goals.map(goal => {
			const undo = undoIds.includes(goal.id);
			return <View key={goal.id} style={[styles.row, styles.finished]}>
				<View style={styles.copy}>
					<Text style={[styles.name, undo && styles.undone]}>{goal.title}</Text>
					{undo && <Text style={uiStyles.muted}>Will reopen at check-out</Text>}
				</View>
				{canUndoCompletion(goal, scheduled) && <ActionButton compact tone="quiet" label={undo ? 'Keep' : 'Undo'}
					accessibilityLabel={(undo ? 'Keep ' : 'Undo ') + goal.title} onPress={() => onToggle(goal.id)} />}
			</View>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	group: { gap: space.sm },
	heading: { fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	card: { borderRadius: radius.medium, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, paddingHorizontal: space.md },
	row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	pick: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 50, paddingVertical: space.sm },
	page: { backgroundColor: colors.paper, borderRadius: radius.medium, overflow: 'hidden' },
	item: { paddingHorizontal: space.md },
	rule: { borderTopWidth: 1, borderColor: colors.paperLine },
	taskName: { color: colors.paperInk },
	detail: { color: colors.paperMuted, fontFamily: appFonts.medium, fontSize: 12 },
	box: { borderColor: colors.paperMuted, borderWidth: 1.5, width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
	round: { borderRadius: 10 },
	selected: { backgroundColor: '#DEE6D1' },
	filled: { backgroundColor: colors.paperInk, borderColor: colors.paperInk },
	copy: { flex: 1, minWidth: 0 },
	name: { fontFamily: appFonts.medium, color: colors.ink, fontSize: 15 },
	details: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
	body: { gap: space.sm, padding: space.md, marginBottom: space.md, backgroundColor: colors.surface, borderRadius: radius.medium },
	finished: { minHeight: 50, paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
	undone: { textDecorationLine: 'line-through', color: colors.muted },
	link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
	action: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13 },
});
