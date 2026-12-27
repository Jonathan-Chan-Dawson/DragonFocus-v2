import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useState } from 'react';
import type { GoalArchetype } from '@/types/goals.types';
import { PillarPicker } from './FocusPlan';
import { StyleSheet, Text, TextInput, View } from 'react-native';

const { colors, space, radius } = dragonTheme;

export function QuickTask({ onSaved, minutes = 25 }: { minutes?: number; onSaved?: () => void }) {
	const [title, setTitle] = useState('');
	const [pillar, setPillar] = useState<GoalArchetype>('personal');
	const [message, setMessage] = useState('');
	const save = () => {
		if (!title.trim()) return false;
		const { goals, pomodoro } = useProductivityStore.getState();
		const task = goals.addGoal({ title: title.trim(), type: 'task', estimatedMinutes: minutes, archetype: pillar });
		if (!task) {
			setMessage(useProductivityStore.getState().goals.lastWarning || 'Check your active task limit.');
			return false;
		}
		pomodoro.pinGoal(task.id);
		setTitle('');
		setMessage('Pinned to your focus session.');
		onSaved?.();
	};
	return <View style={styles.group}>
		<View style={[styles.group, !onSaved && styles.row]}>
			<TextInput accessibilityLabel="Task title" accessibilityHint="Submit to add a task and pin it to your focus session."
				value={title} onChangeText={value => { setTitle(value); setMessage(''); }}
				maxLength={100} placeholder={onSaved ? 'Read one chapter' : 'Quick task'} placeholderTextColor={colors.muted}
				returnKeyType="done" onSubmitEditing={save} style={[styles.input, !onSaved && styles.inline]} />
			{onSaved && <PillarPicker value={pillar} onChange={setPillar} />}
			<ActionButton disabled={!title.trim()} label={onSaved ? 'Pin task and continue' : 'Add & pin'} onPress={save} />
		</View>
		{message ? <Text accessibilityLiveRegion="polite" style={uiStyles.body}>{message}</Text> : null}
	</View>;
}

const styles = StyleSheet.create({
	group: { gap: space.sm },
	row: { flexDirection: 'row', alignItems: 'center' },
	inline: { flex: 1, minWidth: 0 },
	input: { minHeight: 48, fontFamily: appFonts.regular, fontSize: 16, paddingHorizontal: space.md, borderRadius: radius.medium, backgroundColor: colors.canvas, borderColor: colors.lineStrong, borderWidth: 1, color: colors.ink },
});
