import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { focusTime, nextStep } from '../living/week';
import { rankGoals, shortDate } from '../planner';
import { chapters, expeditionId, journey } from './journey';

const { colors } = dragonTheme;

function ChooseGoal() {
	const [all, setAll] = useState(false);
	const goals = useProductivityStore(state => state.goals);
	const pins = useProductivityStore(state => state.pomodoro.pinnedGoalIds);
	const select = useProductivityStore(state => state.pomodoro.setExpedition);
	const choices = rankGoals([...goals.incompleteTasks, ...goals.incompleteHabits], pins, new Date());
	return <>
		<Text style={uiStyles.body}>Find the lost bell of Riverside. Choose one goal and save three focus sessions on it, at your own pace. Each session reveals a chapter.</Text>
		<Text style={uiStyles.muted}>{choices.length ? 'Choose a task or habit to begin.' : 'Add a task or habit in Planner to begin.'}</Text>
		{(all ? choices : choices.slice(0, 3)).map(goal =>
			<CuePressable key={goal.id} accessibilityRole="button" cue="select" onPress={() => select(expeditionId(goal))}
				style={({ pressed }) => [styles.row, styles.choice, pressed && styles.pressed]}>
				<Text style={[uiStyles.body, styles.copy]}>{goal.title}</Text>
				<Text style={uiStyles.muted}>{goal.type === 'habit' ? 'Habit' : 'Task'}</Text>
				<ShellIcon name="right" color={colors.gold} size={15} />
			</CuePressable>)}
		{!all && choices.length > 3 && <ActionButton compact tone="quiet" label="Show all goals" onPress={() => setAll(true)} />}
	</>;
}

export function Expedition({ onStart }: { onStart?: () => void }) {
	const [open, setOpen] = useState(false);
	const [leaving, setLeaving] = useState(false);
	const goals = useProductivityStore(state => state.goals);
	const expedition = useProductivityStore(state => state.pomodoro.expedition);
	const focusHistory = useProductivityStore(state => state.pomodoro.focusHistory);
	const idle = useProductivityStore(state => state.pomodoro.status === 'idle');
	const trip = journey(goals, { expedition, focusHistory });
	const active = trip?.active;
	const step = active && nextStep(active);
	const status = !trip ? 'Optional' : trip.complete ? 'Complete' : trip.sessions.length + ' of ' + chapters.length;
	const start = () => {
		const timer = useProductivityStore.getState().pomodoro;
		if (active && timer.startCountdown(25, 'pomodoro', [active.id])) {
			onStart?.();
			router.push('/focus-session');
		}
	};
	return <View style={styles.panel}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open }}
			style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => {
				setOpen(!open);
				setLeaving(false);
			}}>
			<ShellIcon name="waves" size={18} color={colors.gold} />
			<View style={styles.copy}>
				<Text style={styles.title}>Riverside expedition</Text>
				{trip && <Text style={uiStyles.muted} numberOfLines={open ? undefined : 1}>{trip.goal?.title ?? 'Goal removed'}</Text>}
			</View>
			<Text style={styles.status}>{status}</Text>
			<ShellIcon name={open ? 'up' : 'down'} size={15} color={colors.muted} />
		</CuePressable>
		{open && <View style={styles.details}>
			{!trip ? <ChooseGoal /> : <>
				{trip.sessions.map((entry, index) => <View key={entry.id}>
					<Text style={styles.status}>{entry.date} · {focusTime(entry.seconds)}</Text>
					<Text style={uiStyles.body}>{chapters[index]}</Text>
				</View>)}
				{!trip.complete && (active ? <>
					<Text style={uiStyles.muted}>Save a focus session on this goal to reveal the next chapter.</Text>
					{!!step && <Text style={uiStyles.body}>{step}</Text>}
					{idle && <ActionButton compact label="Focus for 25 minutes" cue={false} onPress={start} />}
				</> : <Text style={uiStyles.muted}>{trip.scheduled?.scheduledFor
					? 'This habit returns ' + shortDate(trip.scheduled.scheduledFor, new Date()) + '. Your place is saved.'
					: trip.goal?.type === 'task' ? 'Task complete. You can end the expedition here.' : 'This goal is no longer active. You can choose another.'}</Text>)}
				{leaving && <Text style={uiStyles.muted}>Ending the expedition clears these chapters. Your goals and focus history stay saved.</Text>}
				<View style={uiStyles.wrap}>
					{leaving && <ActionButton compact tone="secondary" label="Keep expedition" onPress={() => setLeaving(false)} />}
					<ActionButton compact tone="quiet" label={leaving ? 'End expedition' : trip.complete ? 'New expedition' : 'Leave expedition'} onPress={() => {
						if (!leaving && trip.sessions.length) return setLeaving(true);
						useProductivityStore.getState().pomodoro.setExpedition();
						setLeaving(false);
					}} />
				</View>
			</>}
		</View>}
	</View>;
}

const styles = StyleSheet.create({
	panel: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12 },
	row: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 48, paddingVertical: 6 },
	copy: { flex: 1 },
	choice: { borderTopWidth: 1, borderColor: colors.line },
	pressed: { opacity: 0.7 },
	details: { gap: 8, paddingBottom: 12 },
	title: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	status: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 12 },
});
