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
import { DragonSprite, Scenery, useMinimalArtwork } from '@/components/ui/Scenery';
import { router } from 'expo-router';
import { memo, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

type FocusMode = 'pomodoro' | 'stopwatch' | 'timer' | 'wall';
const { colors } = dragonTheme;

const modeCopy: Record<FocusMode, { eyebrow: string; title: string; detail: string }> = {
	pomodoro: { eyebrow: 'POMODORO', title: 'Open focus', detail: 'A break is available when you finish.' },
	stopwatch: { eyebrow: 'STOPWATCH', title: 'Open focus', detail: 'Save whenever you finish.' },
	timer: { eyebrow: 'TIMER', title: 'Open focus', detail: 'Your time saves when the timer ends.' },
	wall: { eyebrow: 'QUIET FOCUS', title: 'Time to yourself', detail: '' },
};

export default function FocusSessionRoute() {
	const [confirm, setConfirm] = useState(false);
	const [panel, setPanel] = useState<TimerPanel>();
	const [draft, setDraft] = useState('');
	const [showStats, setShowStats] = useState(false);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const { width, height } = useWindowDimensions();
	const reduced = useReducedMotion();
	const minimal = useMinimalArtwork();
	const diameter = Math.max(190, Math.min(326, width - 56, height * 0.39));
	const audioMuted = useAppStore(state => state.audioMuted);
	const timerMuted = useAppStore(state => state.timerMuted);
	const setTimerMuted = useAppStore(state => state.setTimerMuted);
	// Subscribe to the displayed digits and filled marks. The timer keeps
	// full precision for expiry, early saves and the first enabled action.
	const pomodoro = useProductivityStore(useShallow(({ pomodoro: timer }) => ({
		status: timer.status,
		sessionMode: timer.sessionMode,
		isPaused: timer.isPaused,
		timerHidden: timer.timerHidden,
		controlsHidden: timer.controlsHidden,
		elapsedSeconds: Math.floor(timer.elapsedSeconds),
		secondsRemaining: Math.ceil(timer.secondsRemaining),
		canSave: timer.elapsedSeconds > 0,
		filled: timer.status === 'count-up' ? Math.floor(timer.elapsedSeconds % 60)
			: Math.floor(timer.elapsedSeconds / Math.max(1, timer.activeDurationSeconds) * 60),
		shortBreakSeconds: timer.shortBreakSeconds,
		longBreakSeconds: timer.longBreakSeconds,
		startBreak: timer.startBreak,
		endSession: timer.endSession,
		adjustTime: timer.adjustTime,
		setControlsHidden: timer.setControlsHidden,
	})));
	const mode: FocusMode = pomodoro.sessionMode === 'break' ? 'pomodoro' : pomodoro.sessionMode;
	const goalIds = useProductivityStore(state => state.pomodoro.activeFocus?.goalIds ?? state.pomodoro.pinnedGoalIds);
	const habits = useProductivityStore(state => state.goals.incompleteHabits);
	const tasks = useProductivityStore(state => state.goals.incompleteTasks);
	const pinnedGoals = useMemo(() => goalIds.map(id => habits.find(goal => goal.id === id) ?? tasks.find(goal => goal.id === id)).filter(goal => !!goal), [goalIds, habits, tasks]);
	const completeGoal = useProductivityStore(state => state.goals.completeGoal);
	useEffect(() => {
		if (pomodoro.status === 'idle') router.replace('/(_tabs)/earth?tab=focus');
	}, [pomodoro.status]);
	const seconds = pomodoro.status === 'count-up' ? pomodoro.elapsedSeconds : pomodoro.secondsRemaining;
	const resting = pomodoro.status === 'countdown-break';
	const countUp = pomodoro.status === "count-up";
	const copy = resting ? { eyebrow: 'BREAK', title: 'Time to rest', detail: 'Stretch your shoulders or look into the distance.' } : modeCopy[mode];
	const current = resting || mode === 'wall' ? undefined : pinnedGoals[0];
	const step = current?.subgoals.find(item => !item.completedAt);
	const detail = !current ? copy.detail : step ? 'Next · ' + step.title
		: current.subgoals.length ? 'All steps checked. Mark the task done below.'
		: current.type === 'task' ? current.nextFocusNote : undefined;
	const takeBreak = (kind: 'short' | 'long') => {
		if (!pomodoro.endSession(true)?.completed) return;
		setPanel(undefined);
		setShowStats(false);
		pomodoro.startBreak(kind);
	};
	if (pomodoro.status === 'idle') return <SafeAreaView style={styles.safe} />;

	return (
		<SafeAreaView style={styles.safe}>
			{mode !== 'wall' && !minimal && <Scenery dim />}
			<View style={styles.header}>
				<ActionButton compact tone="quiet" style={styles.headerButton} label={confirm ? 'Back' : 'End'} accessibilityLabel={confirm ? 'Back to timer' : resting ? 'End break' : 'End focus session'} onPress={() => setConfirm(!confirm)} />
				<CuePressable
					cue={false}
					accessibilityRole="button"
					accessibilityLabel={timerMuted ? 'Unmute timer' : 'Mute timer'}
					accessibilityHint="Saves your choice for focus sessions and breaks. App sound settings stay the same."
					onPress={() => setTimerMuted(!timerMuted)}
					style={({ pressed }) => [styles.muteButton, timerMuted && styles.muted, pressed && styles.pressed]}>
					<ShellIcon name={timerMuted ? 'muted' : 'speaker'} color={timerMuted ? colors.gold : colors.ink} />
				</CuePressable>
				<ActionButton compact tone="quiet" style={styles.headerButton} label="Hide" accessibilityLabel="Minimize session" onPress={() => router.canGoBack() ? router.back() : router.replace("/(_tabs)/earth?tab=command")} />
			</View>
			<ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.session}>
				<View style={styles.headerCopy}>
					<Text style={[styles.eyebrow, resting && styles.rest]}>{copy.eyebrow}</Text>
					<Text numberOfLines={2} style={styles.title}>{current?.title || copy.title}</Text>
					{audioMuted && <Text style={styles.detail}>All audio muted in Settings</Text>}
				</View>
				{confirm ? <Card style={styles.confirm}>
					<Text style={styles.title}>{resting ? 'End this break?' : 'Finish focusing?'}</Text>
					{!pomodoro.timerHidden && <Text style={styles.detail}>{formatClock(pomodoro.elapsedSeconds)} elapsed</Text>}
					{resting ? <ActionButton cue={false} label="End break" onPress={() => pomodoro.endSession(false)} />
					: <ActionButton cue={false} label="Save session" disabled={!pomodoro.canSave} onPress={() => pomodoro.endSession(true)} />}
					<ActionButton tone="quiet" label="Keep going" onPress={() => setConfirm(false)} />
					{!resting && <ActionButton cue={false} tone="danger" label="Discard session" onPress={() => pomodoro.endSession(false)} />}
				</Card> : <>
				<Animated.View key={pomodoro.status} entering={reduced ? undefined : FadeIn.duration(320)} style={[styles.dial, resting && styles.restDial, mode === 'wall' && styles.quiet, { width: diameter, height: diameter }]}>
					{mode !== 'wall' && <>
						{!pomodoro.timerHidden && <DialMarks resting={resting} filled={pomodoro.filled} />}
						<DragonSprite stage={resting ? 'sun' : 'heart-of-chaos'} size={diameter * 0.28} />
					</>}
					{pomodoro.timerHidden ?
						<Text style={styles.hiddenMessage}>{mode === 'wall' ? 'You can look away.' : 'Timer hidden'}</Text>
					: <Text accessibilityRole="timer" numberOfLines={1} adjustsFontSizeToFit style={[styles.timer, { fontSize: diameter * 0.182 }]}>{formatClock(seconds)}</Text>}
					<Text accessibilityLiveRegion="polite" style={[styles.eyebrow, resting && styles.rest]}>{pomodoro.isPaused ? 'PAUSED' : pomodoro.timerHidden ? resting ? 'RESTING' : 'FOCUSING' : countUp ? 'ELAPSED' : 'REMAINING'}</Text>
				</Animated.View>
				{!!detail && !pomodoro.controlsHidden && <Text style={styles.detail}>{detail}</Text>}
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
						{mode === 'pomodoro' && !resting && <>
							<Text style={styles.detail}>Save this session and take a break</Text>
							<View style={styles.actions}>
								{(['short', 'long'] as const).map(kind => <ActionButton key={kind} cue={false} tone="secondary" disabled={!pomodoro.canSave}
									label={'Break · ' + (kind === 'short' ? pomodoro.shortBreakSeconds : pomodoro.longBreakSeconds) / 60 + ' min'} onPress={() => takeBreak(kind)} />)}
							</View>
						</>}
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

const DialMarks = memo(function DialMarks({ filled, resting }: { filled: number; resting: boolean }) {
	return <View pointerEvents="none" style={styles.marks}>
		{Array.from({ length: 60 }, (_, index) => (
			<View key={index} style={[styles.markArm, { transform: [{ rotate: (index * 6) + 'deg' }] }]}>
				<View style={[styles.mark, index % 5 === 0 && styles.major, index < filled && (resting ? styles.restFilled : styles.filled)]} />
			</View>
		))}
	</View>;
});

const formatClock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
