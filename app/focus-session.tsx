import { GoalChecklist } from '@/components/pages/earth/GoalChecklist';
import { SessionStats } from '@/components/pages/focus/SessionStats';
import { CaptureTask } from '@/components/pages/focus/CaptureTask';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { TimerActions, type TimerPanel } from '@/components/pages/focus/TimerActions';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { styles } from '@/components/pages/focus/focus-session.styles';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { router } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

type FocusMode = 'pomodoro' | 'stopwatch' | 'timer' | 'wall';
const { colors } = dragonTheme;

const modeCopy: Record<FocusMode, { eyebrow: string; title: string; detail: string }> = {
	pomodoro: { eyebrow: 'FOCUS INTERVAL', title: 'Pomodoro Session', detail: 'Work deliberately, then choose a short or long break.' },
	stopwatch: { eyebrow: 'OPEN FOCUS', title: 'Stopwatch Session', detail: 'Count upward for as long as the work needs.' },
	timer: { eyebrow: 'COUNTDOWN FOCUS', title: 'Timer Session', detail: 'A simple countdown without the Pomodoro cycle.' },
	wall: { eyebrow: 'QUIET FOCUS', title: 'Stare at a Wall', detail: 'The countdown stays hidden. There is nothing to monitor.' },
};

export default function FocusSessionRoute() {
	const [confirm, setConfirm] = useState(false);
	const [panel, setPanel] = useState<TimerPanel>();
	const [draft, setDraft] = useState('');
	const [showStats, setShowStats] = useState(false);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const { width, height, fontScale } = useWindowDimensions();
	const stackTitle = width < 375 * Math.max(1, fontScale);
	const diameter = Math.max(220, Math.min(326, width - 52, height * 0.43));
	const audioMuted = useAppStore(state => state.audioMuted);
	const setAudioMuted = useAppStore(state => state.setAudioMuted);
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode: FocusMode = pomodoro.sessionMode === 'break' ? 'pomodoro' : pomodoro.sessionMode;
	const pinnedGoals = useProductivityStore(useShallow(state => (state.pomodoro.activeFocus?.goalIds ?? state.pomodoro.pinnedGoalIds).map(id => state.goals.incompleteHabits.find(goal => goal.id === id) ?? state.goals.incompleteTasks.find(goal => goal.id === id)).filter(goal => !!goal)));
	const completeGoal = useProductivityStore(state => state.goals.completeGoal);
	useEffect(() => {
		if (pomodoro.status === 'idle') router.replace('/(_tabs)/earth?tab=focus');
	}, [pomodoro.status]);
	const seconds = pomodoro.status === 'count-up' ? pomodoro.elapsedSeconds : pomodoro.secondsRemaining;
	const endContainment = () => setConfirm(true);
	const countUp = pomodoro.status === "count-up";
	const progress = countUp ? (seconds % 60) / 60 : pomodoro.elapsedSeconds / Math.max(1, pomodoro.activeDurationSeconds);
	const copy = pomodoro.status === 'countdown-break' ? { eyebrow: 'RECOVERY INTERVAL', title: 'Pomodoro Break', detail: 'The Heart holds at break strength for five minutes, then returns to normal app charge.' } : modeCopy[mode];
	const current = pomodoro.status === 'countdown-break' || mode === 'wall' ? undefined : pinnedGoals[0];
	const step = current?.subgoals.find(item => !item.completedAt);
	const sessionTitle = (
		<View style={stackTitle ? { maxWidth: '100%' } : styles.headerCopy}>
			<Text style={styles.eyebrow}>{copy.eyebrow}</Text>
			<Text numberOfLines={2} style={styles.title}>{current?.title || copy.title}</Text>
		</View>
	);

	return (
		<SafeAreaView style={styles.safe}>
			{mode !== "wall" && <Scenery dim />}
			<View style={styles.header}>
				<ActionButton compact tone="quiet" style={styles.headerButton} label="End" accessibilityLabel="End focus session" onPress={endContainment} />
				{!stackTitle && sessionTitle}
				<CuePressable
					cue={false}
					accessibilityRole="button"
					accessibilityLabel={audioMuted ? 'Unmute all audio' : 'Mute all audio'}
					onPress={() => setAudioMuted(!audioMuted)}
					style={({ pressed }) => [styles.muteButton, audioMuted && styles.muted, pressed && styles.pressed]}>
					<ShellIcon name={audioMuted ? 'muted' : 'speaker'} color={audioMuted ? colors.gold : colors.ink} />
				</CuePressable>
				<ActionButton compact tone="quiet" style={styles.headerButton} label="Hide" accessibilityLabel="Minimize session" onPress={() => router.canGoBack() ? router.back() : router.replace("/(_tabs)/earth?tab=command")} />
			</View>
			<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.session}>
				{stackTitle && sessionTitle}
				{confirm ? <Card style={styles.controls}>
					<Text style={styles.title}>{pomodoro.status === "countdown-break" ? "End this break?" : "End this session?"}</Text>
					{mode !== "wall" && <Text style={styles.detail}>{formatClock(pomodoro.elapsedSeconds)} elapsed</Text>}
					{pomodoro.status !== "countdown-break" && <ActionButton cue={false} label="Save focused time" onPress={() => pomodoro.endSession(true)} />}
					<ActionButton cue={false} tone="danger" label={pomodoro.status === "countdown-break" ? "End break" : "Discard session"} onPress={() => pomodoro.endSession(false)} />
					<ActionButton tone="quiet" label="Keep going" onPress={() => setConfirm(false)} />
				</Card> : <>
				<Animated.View entering={FadeIn.duration(400)} style={[styles.dial, { width: diameter, height: diameter }]}>
					{mode !== 'wall' && <>
						<DialMarks filled={pomodoro.timerHidden ? 0 : Math.floor(progress * 60)} />
						<DragonSprite stage={pomodoro.status === 'countdown-break' ? 'sun' : 'heart-of-chaos'} size={diameter * 0.34} />
					</>}
					{pomodoro.timerHidden ?
						<Text style={styles.hiddenMessage}>{mode === 'wall' ? 'Look away from the screen.' : 'Timer hidden'}</Text>
					: <Text accessibilityRole="timer" numberOfLines={1} adjustsFontSizeToFit style={[styles.timer, { fontSize: diameter * 0.182 }]}>{formatClock(countUp ? seconds : Math.ceil(seconds))}</Text>}
					<Text accessibilityLiveRegion="polite" style={styles.eyebrow}>{pomodoro.isPaused ? 'PAUSED' : pomodoro.timerHidden ? 'FOCUSING' : countUp ? 'ELAPSED' : 'REMAINING'}</Text>
				</Animated.View>
				{mode !== 'wall' && !pomodoro.controlsHidden && <Text style={styles.detail}>{step ? 'Next · ' + step.title : current ? current.subgoals.length ? 'All steps checked. Mark the task done below.' : 'Stay with this task until the timer ends.' : pomodoro.status === 'countdown-break' ? 'Rest your eyes and stretch before the next session.' : copy.detail}</Text>}
				{!pomodoro.controlsHidden ?
					<View style={styles.controls}>
						<TimerActions panel={panel} onToggle={next => setPanel(value => value === next ? undefined : next)} />
						{panel === 'capture' && <CaptureTask draft={draft} setDraft={setDraft} />}
						{panel === 'options' && <>
						{mode !== 'wall' && !countUp &&
							<View style={styles.adjustments}>
								{[-600, -60, -10, 10, 60, 600].map(amount => <Chip key={amount} label={`${amount > 0 ? '+' : ''}${Math.abs(amount) >= 60 ? `${amount / 60}m` : `${amount}s`}`} onPress={() => pomodoro.adjustTime(amount)} />)}
							</View>
						}
						{mode === 'pomodoro' && pomodoro.status !== 'countdown-break' ?
							<View style={styles.actions}>
								<ActionButton cue={false} tone="secondary" label={`Break · ${pomodoro.shortBreakSeconds / 60} min`} onPress={() => { setPanel(undefined); setShowStats(false); pomodoro.endSession(true); pomodoro.startBreak('short'); }} />
								<ActionButton cue={false} tone="secondary" label={`Break · ${pomodoro.longBreakSeconds / 60} min`} onPress={() => { setPanel(undefined); setShowStats(false); pomodoro.endSession(true); pomodoro.startBreak('long'); }} />
							</View>
						: null}
						<View style={styles.actions}>
							{!lockedIn && mode !== 'wall' && <ActionButton compact tone="quiet" label={showStats ? 'Hide stats' : 'Show stats'} onPress={() => setShowStats(value => !value)} />}
							<ActionButton compact tone="quiet" label="Hide controls" onPress={() => { setPanel(undefined); pomodoro.setControlsHidden(true); }} />
						</View>
						</>}
						{!lockedIn && showStats && mode !== 'wall' && <SessionStats />}
					</View>
				: <ActionButton tone="quiet" label="Show controls" onPress={() => pomodoro.setControlsHidden(false)} />}
				{!pomodoro.controlsHidden && current && <Card style={styles.goals}>
					<Text style={styles.goalsTitle}>In focus · {pinnedGoals.length}</Text>
					{pinnedGoals.map(goal => <View key={goal.id}><View style={styles.goalRow}>
						<Text style={styles.goalTitle}>{goal.title}</Text>
						<ActionButton cue={lockedIn ? 'select' : 'reward'} compact disabled={goal.subgoals.some(step => !step.completedAt)} label="Done" accessibilityLabel={'Complete ' + goal.title} onPress={() => completeGoal(goal.id)} />
					</View><GoalChecklist goal={goal} />
					</View>)}
				</Card>}

			</>}
			</ScrollView>
		</SafeAreaView>
	);
}

const DialMarks = memo(function DialMarks({ filled }: { filled: number }) {
	return <View pointerEvents="none" style={styles.marks}>
		{Array.from({ length: 60 }, (_, index) => (
			<View key={index} style={[styles.markArm, { transform: [{ rotate: (index * 6) + 'deg' }] }]}>
				<View style={[styles.mark, index % 5 === 0 && styles.major, index < filled && styles.filled]} />
			</View>
		))}
	</View>;
});

const formatClock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
