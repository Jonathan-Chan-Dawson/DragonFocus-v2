import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ProgressBar, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { Goal } from '@/types/goals.types';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors, space } = dragonTheme;

export function GoalChecklist({ goal }: { goal: Goal }) {
	const toggle = useProductivityStore(state => state.goals.toggleSubgoal);
	const readOnly = goal.status !== 'incomplete' || (goal.type === 'habit' && Boolean(goal.scheduledFor));
	const [expanded, setExpanded] = useState(!readOnly);
	if (!goal.subgoals.length) return null;
	const done = goal.subgoals.filter(item => item.completedAt).length;
	const total = goal.subgoals.length;
	return <View style={styles.group}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
			accessibilityLabel={`${goal.title} checklist, ${done} of ${total} complete`}
			style={styles.header} onPress={() => setExpanded(!expanded)}>
			<Text style={styles.count}>{done}/{total} steps</Text>
			<View style={styles.bar}><ProgressBar value={done} max={total} color={colors.green} /></View>
			<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={colors.muted} />
		</CuePressable>
		{expanded && goal.subgoals.map(item => {
			const checked = Boolean(item.completedAt);
			return <CuePressable key={item.id} cue="select" accessibilityRole="checkbox" accessibilityLabel={item.title}
				accessibilityState={{ checked, disabled: readOnly }} disabled={readOnly}
				onPress={() => toggle(goal.id, item.id)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
				<View style={[styles.box, checked && styles.checked]}>
					{checked && <ShellIcon name="check" color={colors.canvas} size={15} />}
				</View>
				<Text style={[uiStyles.body, styles.title, checked && styles.done]}>{item.title}</Text>
			</CuePressable>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	group: { borderTopWidth: 1, borderTopColor: colors.line },
	header: { flexDirection: 'row', gap: space.md, alignItems: 'center', minHeight: 44 },
	bar: { flex: 1 },
	count: { color: colors.muted, fontFamily: appFonts.semibold, fontSize: 12 },
	row: { minHeight: 44, paddingVertical: space.xs, alignItems: 'center', flexDirection: 'row', gap: space.md },
	pressed: { opacity: 0.7 },
	box: { width: 21, height: 21, borderRadius: 6, borderWidth: 1.5, borderColor: colors.muted, justifyContent: 'center', alignItems: 'center' },
	checked: { backgroundColor: colors.green, borderColor: colors.green },
	title: { flex: 1 },
	done: { textDecorationLine: 'line-through', color: colors.muted },
});
