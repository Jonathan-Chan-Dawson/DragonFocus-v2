import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { styles } from '@/components/pages/focus/focus-session.styles';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, ProgressBar } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { decimal, formatDecimal } from '@/utils/decimal';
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
	const [more, setMore] = useState(false);
	const { width, height, fontScale } = useWindowDimensions();
	const stackTitle = width < 375 * Math.max(1, fontScale);
	const diameter = Math.max(220, Math.min(326, width - 52, height * 0.43));
	const audioMuted = useAppStore(state => state.audioMuted);
	const setAudioMuted = useAppStore(state => state.setAudioMuted);
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode: FocusMode = pomodoro.sessionMode === 'break' ? 'pomodoro' : pomodoro.sessionMode;
	const pinnedGoals = useProductivityStore(useShallow(state => [...state.goals.incompleteHabits, ...state.goals.incompleteTasks].filter(goal => state.pomodoro.pinnedGoalIds.includes(goal.id))));
	const completeGoal = useProductivityStore(state => state.goals.completeGoal);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const heart = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const maximumHeart = useProductionSpecialStore(state => state.crimsonHeart.getMaximumCharge());
	useEffect(() => {
		if (pomodoro.status === 'idle') router.replace('/(_tabs)/earth?tab=focus');
	}, [pomodoro.status]);
	const seconds = pomodoro.status === 'count-up' ? pomodoro.elapsedSeconds : pomodoro.secondsRemaining;
	const endContainment = () => setConfirm(true);
	const countUp = pomodoro.status === "count-up";
	const progress = countUp ? (seconds % 60) / 60 : pomodoro.elapsedSeconds / Math.max(1, pomodoro.activeDurationSeconds);
	const copy = pomodoro.status === 'countdown-break' ? { eyebrow: 'RECOVERY INTERVAL', title: 'Pomodoro Break', detail: 'The Heart holds at break strength for five minutes, then returns to normal app charge.' } : modeCopy[mode];
	const liveGains = sessionGains(pomodoro.sessionStartResources, resources);
	const sessionTitle = (
		<View style={!stackTitle && styles.headerCopy}>
			<Text style={styles.eyebrow}>{copy.eyebrow}</Text>
			<Text style={styles.title}>{copy.title}</Text>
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
				<ActionButton compact tone="quiet" style={styles.headerButton} label="Hide" accessibilityLabel="Minimize session" onPress={() => router.canGoBack() ? router.back() : router.replace("/(_tabs)/earth?tab=today")} />
			</View>
			<ScrollView contentContainerStyle={styles.session}>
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
				{mode !== 'wall' && !pomodoro.controlsHidden && <Text style={styles.detail}>{copy.detail}</Text>}
				{!pomodoro.controlsHidden ?
					<View style={styles.controls}>
						<ActionButton cue={false} label={pomodoro.isPaused ? 'Resume' : 'Pause'} onPress={pomodoro.isPaused ? pomodoro.resume : pomodoro.pause} />
						<View style={styles.actions}>
							{mode !== 'wall' && <ActionButton compact tone="quiet" label={pomodoro.timerHidden ? 'Show timer' : 'Hide timer'} onPress={() => pomodoro.setTimerHidden(!pomodoro.timerHidden)} />}
							{mode !== 'wall' && !countUp && <ActionButton compact tone="quiet" label={more ? 'Less' : 'Adjust'} accessibilityState={{ expanded: more }} onPress={() => setMore(!more)} />}
							<ActionButton compact tone="quiet" label="Hide controls" onPress={() => pomodoro.setControlsHidden(true)} />
						</View>
						{more && mode !== 'wall' && !countUp &&
							<View style={styles.adjustments}>
								{[-600, -60, -10, 10, 60, 600].map(amount => <Chip key={amount} label={`${amount > 0 ? '+' : ''}${Math.abs(amount) >= 60 ? `${amount / 60}m` : `${amount}s`}`} onPress={() => pomodoro.adjustTime(amount)} />)}
							</View>
						}
						{more && mode === 'pomodoro' && pomodoro.status !== 'countdown-break' ?
							<View style={styles.actions}>
								<ActionButton cue={false} tone="secondary" label={`Break · ${pomodoro.shortBreakSeconds / 60} min`} onPress={() => { pomodoro.endSession(true); pomodoro.startBreak('short'); }} />
								<ActionButton cue={false} tone="secondary" label={`Break · ${pomodoro.longBreakSeconds / 60} min`} onPress={() => { pomodoro.endSession(true); pomodoro.startBreak('long'); }} />
							</View>
						: null}
					</View>
				: <ActionButton tone="quiet" label="Show controls" onPress={() => pomodoro.setControlsHidden(false)} />}
				{!pomodoro.controlsHidden && <>
				{pinnedGoals.length > 0 && <Card style={styles.goals}>
					<Text style={styles.goalsTitle}>Pinned goals · {pinnedGoals.length}</Text>
					{pinnedGoals.map(goal => <View key={goal.id} style={styles.goalRow}>
						<Text style={styles.goalTitle}>{goal.title}</Text>
						<ActionButton cue="reward" compact label="Done" accessibilityLabel={'Complete ' + goal.title} onPress={() => completeGoal(goal.id)} />
					</View>)}
				</Card>}
				{mode !== 'wall' && <Card style={styles.goals}>
					<ProgressBar value={heart} max={Math.max(0.1, maximumHeart)} color={colors.crimsonBright} label={`Crimson Heart · ${heart.toFixed(1)} / ${maximumHeart.toFixed(1)} charge`} />
					{gameMode !== 'lock-in' && <Text style={styles.reward}>Session gains · {formatGains(liveGains)}</Text>}
					{gameMode !== 'lock-in' && pomodoro.activeBoostIds.length > 0 && <Text style={styles.boosts}>Active boosts · {pomodoro.activeBoostIds.join(' · ')}</Text>}
				</Card>}
				</>}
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

const sessionGains = (start: { energy: string; darkEnergy: string; plasma: string; chaosEnergy: string; shards: string; population: string }, current: { energy: ReturnType<typeof decimal>; darkEnergy: ReturnType<typeof decimal>; plasma: ReturnType<typeof decimal>; chaosEnergy: ReturnType<typeof decimal>; shards: ReturnType<typeof decimal>; population: ReturnType<typeof decimal> }) => ({
	energy: current.energy.minus(start.energy).max(0),
	darkEnergy: current.darkEnergy.minus(start.darkEnergy).max(0),
	plasma: current.plasma.minus(start.plasma).max(0),
	chaosEnergy: current.chaosEnergy.minus(start.chaosEnergy).max(0),
	shards: current.shards.minus(start.shards).max(0),
	population: current.population.minus(start.population).max(0),
});

const formatGains = (gains: ReturnType<typeof sessionGains>) => {
	const entries = [
		['Energy', gains.energy],
		['Dark Energy', gains.darkEnergy],
		['Plasma', gains.plasma],
		['Chaos', gains.chaosEnergy],
		['Shards', gains.shards],
		['Population', gains.population],
	] as const;
	const positive = entries.filter(([, value]) => value.gt(0));
	return positive.length ? positive.map(([label, value]) => `${label} +${formatDecimal(value)}`).join(' · ') : 'none yet';
};
