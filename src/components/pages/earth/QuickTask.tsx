import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

const { colors } = dragonTheme;

export function QuickTask({ onSaved, minutes = 25 }: { minutes?: number; onSaved?: () => void }) {
	const [title, setTitle] = useState('');
	const [message, setMessage] = useState('');
	const save = () => {
		if (!title.trim()) return;
		const { goals, pomodoro } = useProductivityStore.getState();
		const task = goals.addGoal({ title: title.trim(), type: 'task', estimatedMinutes: minutes });
		if (!task) {
			setMessage(useProductivityStore.getState().goals.lastWarning || 'Check your active task limit.');
			return;
		}
		pomodoro.pinGoal(task.id);
		setTitle('');
		setMessage('Task added and pinned.');
		onSaved?.();
	};
	return <View style={{ gap: 10 }}>
		<View style={{ flexDirection: onSaved ? "column" : "row", gap: 8, alignItems: "stretch" }}>
		<TextInput accessibilityLabel="Task title" value={title} onChangeText={value => { setTitle(value); setMessage(''); }}
			maxLength={100} placeholder="Read one chapter" placeholderTextColor={colors.muted} returnKeyType="done" onSubmitEditing={save}
			style={{ flex: onSaved ? undefined : 1, minWidth: 0, fontFamily: appFonts.regular, fontSize: 16, padding: 14, borderRadius: 14, backgroundColor: colors.canvas, borderColor: colors.lineStrong, borderWidth: 1, color: colors.ink }} />
		<ActionButton disabled={!title.trim()} label={onSaved ? 'Pin task and continue' : 'Add + pin'} onPress={save} />
		</View>
		{message ? <Text accessibilityLiveRegion="polite" style={uiStyles.body}>{message}</Text> : null}
	</View>;
}
