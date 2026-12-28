import { createTask } from '@/features/goals/create-task';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';

const { colors } = dragonTheme;

export function CaptureTask({ draft, setDraft }: { draft: string; setDraft: (value: string) => void }) {
	const [message, setMessage] = useState('');
	function save() {
		if (!draft.trim()) return;
		const task = createTask({ title: draft });
		if (!task) {
			setMessage(useProductivityStore.getState().goals.lastWarning || 'Your task list is full.');
			return;
		}
		setDraft('');
		setMessage('Saved in Goals. Your focus stays the same.');
	}
	return <View style={styles.group}>
		<TextInput accessibilityLabel="Task for later" placeholder="Something to do later" placeholderTextColor={colors.muted}
			maxLength={100} value={draft} onChangeText={value => { setDraft(value); setMessage(''); }}
			style={styles.input} returnKeyType="done" onSubmitEditing={save} />
		{message ? <Text accessibilityLiveRegion="polite" style={uiStyles.body}>{message}</Text> : null}
		<ActionButton tone="secondary" label="Save for later" disabled={!draft.trim()} onPress={save} />
	</View>;
}

const styles = StyleSheet.create({
	group: { gap: 8 },
	input: { minHeight: 48, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, color: colors.ink, backgroundColor: colors.canvas, borderColor: colors.lineStrong, borderWidth: 1 },
});
