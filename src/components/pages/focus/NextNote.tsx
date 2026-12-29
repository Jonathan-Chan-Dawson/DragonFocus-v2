import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { Chip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { NOTE_LIMIT, noteTargets, saveNextNote } from '@/features/focus/next-note';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { TaskGoal } from '@/types/goals.types';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

export function SavedSessionNote() {
	const record = useProductivityStore(state => state.pomodoro.focusHistory[0]);
	const tasks = useProductivityStore(state => state.goals.incompleteTasks);
	const [choice, setChoice] = useState<string>();
	const targets = noteTargets(record, tasks);
	const task = targets.find(item => item.id === choice) ?? targets[0];
	if (!task) return null;
	return <View style={styles.group}>
		{targets.length > 1 && <View style={uiStyles.wrap}>
			{targets.map(item => <Chip key={item.id} label={item.title} selected={item.id === task.id} onPress={() => setChoice(item.id)} />)}
		</View>}
		<NextNote key={task.id} task={task} allowNew />
	</View>;
}

export function NextNote({ task, allowNew }: { task: TaskGoal; allowNew?: boolean }) {
	const [draft, setDraft] = useState<string>();
	const editing = draft !== undefined;
	if (!editing && !task.nextFocusNote && !allowNew) return null;
	const change = (value: string) => {
		setDraft(value);
		// Persist immediately so starting a break or closing the summary never drops the draft.
		saveNextNote(useProductivityStore.getState().goals, task.id, value);
	};
	return editing ? <View style={styles.group}>
		<View style={styles.row}>
			<Text style={[styles.label, styles.grow]} numberOfLines={1}>Next time · {task.title}</Text>
			<Text style={uiStyles.muted}>{draft.length}/{NOTE_LIMIT}</Text>
		</View>
		<View style={[styles.row, styles.field]}>
			<TextInput autoFocus multiline submitBehavior="blurAndSubmit" returnKeyType="done"
				accessibilityLabel={'Next time on ' + task.title} accessibilityHint="Changes save automatically. Clear the text to remove the note."
				placeholder="Where will you pick up?" placeholderTextColor={colors.muted}
				style={[styles.grow, styles.input]} value={draft} maxLength={NOTE_LIMIT} onChangeText={change} onBlur={() => setDraft(undefined)} />
			<CuePressable cue={false} accessibilityRole="button" accessibilityLabel="Finish editing note" onPress={() => setDraft(undefined)} style={styles.done}>
				<ShellIcon name="check" color={colors.gold} />
			</CuePressable>
		</View>
	</View> : <CuePressable cue={false} accessibilityRole="button" accessibilityHint={'Edit the note for ' + task.title}
		onPress={() => setDraft(task.nextFocusNote ?? '')} style={[styles.row, styles.note]}>
		<ShellIcon name="edit" color={colors.gold} size={16} />
		<Text style={[uiStyles.body, styles.grow]}><Text style={styles.label}>{task.nextFocusNote ? 'Next time · ' : 'Leave a note for next time'}</Text>{task.nextFocusNote}</Text>
	</CuePressable>;
}

const styles = StyleSheet.create({
	group: { gap: space.sm },
	row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	grow: { flex: 1, minWidth: 0 },
	label: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
	note: { minHeight: 44, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.small, backgroundColor: colors.goldSoft },
	field: { borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.canvas, borderRadius: radius.small },
	input: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 15, minHeight: 48, padding: space.md },
	done: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
});
