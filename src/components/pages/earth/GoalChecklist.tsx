import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ProgressBar, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { Goal } from '@/types/goals.types';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { checklistStep } from './goal-draft';

const { colors, space } = dragonTheme;

export function QuickStep({ goal, close }: { goal: Goal; close: () => void }) {
	const [draft, setDraft] = useState('');
	const add = () => {
		const title = draft.trim();
		if (!title) return false;
		const goals = useProductivityStore.getState().goals;
		const current = goals.getGoal(goal.id);
		if (!current || current.status !== 'incomplete') return false;
		goals.updateGoal(goal.id, { subgoals: [...current.subgoals, checklistStep(title, current.subgoals.length)] });
		setDraft('');
	};
	return <View style={styles.composer}>
		<TextInput autoFocus accessibilityLabel={'New checklist step for ' + goal.title}
			value={draft} onChangeText={setDraft} onSubmitEditing={add} returnKeyType="next" submitBehavior="submit"
			placeholder="Add a step" placeholderTextColor={colors.muted} style={styles.input} />
		<CuePressable accessibilityRole="button" accessibilityLabel={draft.trim() ? 'Add checklist step' : 'Done adding steps'}
			style={styles.touch} onPress={draft.trim() ? add : close}>
			<ShellIcon name={draft.trim() ? 'add' : 'check'} color={colors.gold} />
		</CuePressable>
	</View>;
}

export function GoalChecklist({ goal, inset = false, open, onToggle }: { goal: Goal; inset?: boolean; open?: boolean; onToggle?: () => void }) {
	const toggle = useProductivityStore(state => state.goals.toggleSubgoal);
	const readOnly = goal.status !== 'incomplete' || (goal.type === 'habit' && Boolean(goal.scheduledFor));
	const [localOpen, setExpanded] = useState(!inset && !readOnly);
	const expanded = open ?? localOpen;
	if (!goal.subgoals.length) return null;
	const done = goal.subgoals.filter(item => item.completedAt).length;
	const total = goal.subgoals.length;
	const muted = colors.muted;
	const accent = colors.green;
	return <View style={[styles.group, inset && styles.inset]}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
			accessibilityLabel={`${goal.title} checklist, ${done} of ${total} complete`}
			style={styles.header} onPress={onToggle ?? (() => setExpanded(!expanded))}>
			<Text style={[styles.count, { color: muted }]}>{done}/{total} steps</Text>
			{inset
				? <Text style={styles.next} numberOfLines={1}>{expanded ? '' : goal.subgoals.find(item => !item.completedAt)?.title ?? 'All steps done'}</Text>
				: <View style={styles.bar}><ProgressBar value={done} max={total} color={accent} /></View>}
			<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={muted} />
		</CuePressable>
		{expanded && goal.subgoals.map(item => {
			const checked = Boolean(item.completedAt);
			return <CuePressable key={item.id} cue="select" accessibilityRole="checkbox" accessibilityLabel={item.title}
				accessibilityState={{ checked, disabled: readOnly }} disabled={readOnly}
				onPress={() => toggle(goal.id, item.id)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
				<View style={[styles.box, { borderColor: muted }, checked && { backgroundColor: accent, borderColor: accent }]}>
					{checked && <ShellIcon name="check" color={colors.canvas} size={15} />}
				</View>
				<Text style={[uiStyles.body, styles.title, checked && { textDecorationLine: 'line-through', color: muted }]}>{item.title}</Text>
			</CuePressable>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	composer: { flex: 1, flexDirection: 'row', alignItems: 'center' },
	input: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: space.md, color: colors.ink, fontFamily: appFonts.medium, fontSize: 16 },
	touch: { minHeight: 44, width: 44, justifyContent: 'center', alignItems: 'center' },
	group: { borderTopWidth: 1, borderTopColor: colors.line },
	header: { flexDirection: 'row', gap: space.md, alignItems: 'center', minHeight: 44 },
	bar: { flex: 1 },
	count: { color: colors.muted, fontFamily: appFonts.semibold, fontSize: 12 },
	row: { minHeight: 44, paddingVertical: space.xs, alignItems: 'center', flexDirection: 'row', gap: space.md },
	pressed: { opacity: 0.7 },
	box: { width: 21, height: 21, borderRadius: 6, borderWidth: 1.5, borderColor: colors.muted, justifyContent: 'center', alignItems: 'center' },
	inset: { borderTopColor: colors.line, marginLeft: 44, marginRight: space.md },
	next: { flex: 1, color: colors.muted, fontSize: 13, fontFamily: appFonts.regular },
	title: { flex: 1 },
});
