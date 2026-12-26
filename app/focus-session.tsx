import { styles } from '@/components/pages/focus/focus-session.styles';
import { ActionButton, Card, Chip, ProgressBar } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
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
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode: FocusMode = pomodoro.sessionMode === 'break' ? 'pomodoro' : pomodoro.sessionMode;
	const pinnedGoals = useProductivityStore(useShallow(state => [...state.goals.incompleteHabits, ...state.goals.incompleteTasks].filter(goal => state.pomodoro.pinnedGoalIds.includes(goal.id))));
	const completeGoal = useProductivityStore(state => state.goals.completeGoal);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const heart = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const maximumHeart = useProductionSpecialStore(state => state.crimsonHeart.getMaximumCharge());
	const heartPercent = Math.max(0, heart);
	const glow = useSharedValue(0.25);

	useEffect(() => {
		glow.value = withRepeat(withSequence(withTiming(0.75, { duration: 1_800 }), withTiming(0.25, { duration: 1_800 })), -1, true);
	}, [glow]);
	useEffect(() => {
		if (pomodoro.status === 'idle') router.replace('/(_tabs)/earth?tab=focus');
	}, [pomodoro.status]);
	const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 0.96 + glow.value * 0.06 }] }));
	const seconds = pomodoro.status === 'count-up' ? pomodoro.elapsedSeconds : pomodoro.secondsRemaining;
	const endContainment = () => setConfirm(true);
	const copy = pomodoro.status === 'countdown-break' ? { eyebrow: 'RECOVERY INTERVAL', title: 'Pomodoro Break', detail: 'The Heart holds at break strength for five minutes, then returns to normal app charge.' } : modeCopy[mode];
	const liveGains = sessionGains(pomodoro.sessionStartResources, resources);

	return (
		<SafeAreaView style={styles.safe}>
			{mode !== "wall" && <Scenery dim />}
			<View style={styles.header}>
				<ActionButton compact tone="quiet" label="×" accessibilityLabel="End focus session" onPress={endContainment} />
				<View style={styles.headerCopy}>
					<Text style={styles.eyebrow}>{copy.eyebrow}</Text>
					<Text style={styles.title}>{copy.title}</Text>
				</View>
				<View style={styles.headerSpacer} />
			</View>
			<ScrollView contentContainerStyle={styles.session}>
				{confirm ? <Card>
					<Text style={styles.goalsTitle}>End this session?</Text>
					{pomodoro.status !== "countdown-break" && <ActionButton label="Save focused time" onPress={() => pomodoro.endSession(true)} />}
					<ActionButton tone="danger" label={pomodoro.status === "countdown-break" ? "End break" : "Discard session"} onPress={() => pomodoro.endSession(false)} />
					<ActionButton tone="quiet" label="Keep going" onPress={() => setConfirm(false)} />
				</Card> : <>
				<Animated.View entering={FadeIn.duration(450)} style={[styles.glow, glowStyle]} />
				<View style={styles.heart}>
					{mode !== "wall" && <DragonSprite stage="heart-of-chaos" size={104} />}
					<Text style={styles.heartText}>{heartPercent.toFixed(1)}%</Text>
					<Text style={styles.heartChargeDetail}>{heart.toFixed(1)} / {maximumHeart.toFixed(1)} charge</Text>
				</View>
				{!pomodoro.timerHidden ? <Text style={styles.timer}>{formatClock(pomodoro.status === 'count-up' ? seconds : Math.ceil(seconds))}</Text> : <Text style={styles.hiddenMessage}>{mode === 'wall' ? 'Look away from the screen.' : 'Timer hidden'}</Text>}
				<Text style={styles.detail}>{pomodoro.isPaused ? 'Paused' : copy.detail}</Text>
				{!pomodoro.timerHidden && pomodoro.status !== 'count-up' && <View style={styles.heartBar}>
					<ProgressBar value={pomodoro.elapsedSeconds} max={pomodoro.activeDurationSeconds} color={colors.gold} label="Session progress" />
				</View>}
				<Text style={styles.reward}>Session gains · {formatGains(liveGains)}</Text>
				<View style={styles.heartBar}>
					<ProgressBar value={heart} max={Math.max(0.1, maximumHeart)} color={colors.crimsonBright} label={`Crimson Heart · ${heartPercent.toFixed(1)}%`} />
				</View>
				{!pomodoro.controlsHidden ?
					<Card style={styles.controls}>
						<View style={styles.actions}>
							<ActionButton label={pomodoro.isPaused ? 'Resume' : 'Pause'} onPress={pomodoro.isPaused ? pomodoro.resume : pomodoro.pause} />
							{mode !== 'wall' ? <ActionButton tone="quiet" label={pomodoro.timerHidden ? 'Show timer' : 'Hide timer'} onPress={() => pomodoro.setTimerHidden(!pomodoro.timerHidden)} /> : null}
						</View>
						{mode !== 'wall' && pomodoro.status !== 'count-up' ?
							<View style={styles.adjustments}>
								{[-600, -60, -10, 10, 60, 600].map(amount => <Chip key={amount} label={`${amount > 0 ? '+' : ''}${Math.abs(amount) >= 60 ? `${amount / 60}m` : `${amount}s`}`} onPress={() => pomodoro.adjustTime(amount)} />)}
							</View>
						: null}
						{mode === 'pomodoro' && pomodoro.status !== 'countdown-break' ?
							<View style={styles.actions}>
								<ActionButton tone="secondary" label="Short break" onPress={() => { pomodoro.endSession(true); pomodoro.startBreak('short'); }} />
								<ActionButton tone="secondary" label="Long break" onPress={() => { pomodoro.endSession(true); pomodoro.startBreak('long'); }} />
							</View>
						: null}
						<ActionButton compact tone="quiet" label="Hide controls" onPress={() => pomodoro.setControlsHidden(true)} />
						<ActionButton compact tone="danger" label="End session" onPress={endContainment} />
					</Card>
				: <ActionButton tone="quiet" label="Show controls" onPress={() => pomodoro.setControlsHidden(false)} />}
				{gameMode !== 'lock-in' && pomodoro.activeBoostIds.length ? <Text style={styles.boosts}>Active boosts · {pomodoro.activeBoostIds.join(' · ')}</Text> : null}
				<Card style={styles.goals}>
					<Text style={styles.goalsTitle}>Pinned goals · {pinnedGoals.length} remaining</Text>
					{pinnedGoals.length ? pinnedGoals.map(goal => <View key={goal.id} style={styles.goalRow}><Text style={styles.goalTitle}>{goal.title}</Text><ActionButton compact label="Done" onPress={() => completeGoal(goal.id)} /></View>) : <Text style={styles.detail}>All pinned goals are complete. Pin more from the Pomodoro Cave after containment.</Text>}
				</Card>
			</>}
			</ScrollView>
		</SafeAreaView>
	);
}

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
