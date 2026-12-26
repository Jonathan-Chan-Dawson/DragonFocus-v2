import { LivingEarth } from '@/components/pages/earth/living/LivingEarth';
import { SavedFocus } from '@/components/pages/earth/living/SavedFocus';
import { localDay } from '@/store/store-productivity/focus-history';
import { EarthGlobe } from '@/components/pages/earth/EarthGlobe';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, EmptyState, PageIntro, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { displayFuryStage } from '@/components/ui/fury-display';
import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ClickerList } from '@/components/pages/lair/ClickerList';
import { EARTH_TABS, type EarthTab } from '@/components/pages/earth/earth-tabs';
import { styles } from '@/components/pages/earth/earth.styles';
import { GoalBoard } from '@/components/pages/earth/GoalBoard';
import { dragonTheme } from '@/constants/dragon-theme';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { EARTH_CLICKERS, POMODORO_BOOST_UPGRADES } from '@/data/production-data';
import { milestoneForEnergy, milestoneLabel } from '@/data/world-data/milestones';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useStatsStore } from '@/store/useStatsStore';
import { formatDecimal } from '@/utils/decimal';
import { Today } from '@/components/pages/earth/Today';
import { Scenery } from '@/components/ui/Scenery';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeOutUp, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;
const feedbackLeft = (x: number, width: number, stageWidth: number) => stageWidth ? Math.max(8, Math.min(x - width / 2, stageWidth - width - 8)) : x - width / 2;
const feedbackTop = (y: number) => Math.max(8, y - 10);

export default function EarthRoute() {
	const params = useLocalSearchParams<{ tab?: EarthTab }>();
	const totalEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const hasHarvestableGoals = useProductivityStore(state => state.goals.pendingHarvestIds.length > 0);
	const milestone = milestoneForEnergy(totalEnergy);
	const tab = EARTH_TABS.find(item => item.id === params.tab)?.id ?? 'today';
	const setTab = (next: EarthTab) => router.setParams({ tab: next });
	const requiredMilestone = EARTH_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	return (
		<DragonAppScreen key={tab} title="Earth" scrollProps={{ automaticallyAdjustKeyboardInsets: true }} simple={tab !== 'command' && tab !== 'hoard'} panel={tab === 'active' || tab === 'finished' || tab === 'surveys' ? 'goals' : 'population'}>
			<TabStrip tabs={EARTH_TABS.map(item => item.id === 'finished' ? { ...item, actionWarning: hasHarvestableGoals } : item)} value={tab} onChange={setTab} milestone={dragonSpawned ? milestone : 0} />
			{tab === 'today' ? <Today open={setTab} worldAvailable={dragonSpawned && milestone >= EARTH_TABS.find(item => item.id === 'command')!.unlockMilestone} /> : (dragonSpawned ? milestone : 0) < requiredMilestone ?
				<EmptyState icon="lock" title="Earth chamber sealed" description={`Unlocks at Milestone ${milestoneLabel(requiredMilestone)}.`} />
			: tab === 'command' ?
				<CommandCenter />
			: tab === 'surveys' ?
				<SurveyCenter />
			: tab === 'active' ?
				<GoalBoard completed={false} onReview={() => setTab('finished')} />
			: tab === 'finished' ?
				<GoalBoard completed />
			: tab === 'focus' ?
				<FocusCave />
			:	<HoardCave />}
		</DragonAppScreen>
	);
}

function CommandCenter() {
	const numberFormat = useAppStore(state => state.numberFormat);
	const heroFormat = numberFormat === 'scientific' ? 'scientific' : 'long';
	const resources = useWorldStore(state => state.resourceStore.resources);
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const angerShields = useWorldStore(state => state.dragonStore.angerShields);
	const getFuryBand = useWorldStore(state => state.dragonStore.getFuryBand);
	const deaths = useWorldStore(state => state.resourceStore.populationDead);
	const hostiles = useWorldStore(state => state.populationStore);
	const heartCharge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const progression = calculateProgressionPreview(heartCharge);
	const clickWorld = useWorldStore(state => state.dragonStore.clickWorld);
	const furyBand = getFuryBand();
	const furyStage = displayFuryStage(furyBand, angerShields);
	const furyThreshold = dragon.furyThreshold.toNumber();
	const pulse = useSharedValue(1);
	const [showFury, setShowFury] = useState(false);
	const [stageWidth, setStageWidth] = useState(0);
	const [clickFeedback, setClickFeedback] = useState<{ id: number; x: number; y: number; population: string }>();
	const earthStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
	const tapEarth = (x: number, y: number) => {
		// eslint-disable-next-line react-hooks/immutability
		pulse.value = withSequence(withSpring(0.94), withSpring(1.03), withSpring(1));
		const population = clickWorld();
		if (population) {
			const id = Date.now();
			setClickFeedback({ id, x, y, population });
			setTimeout(() => setClickFeedback(current => (current?.id === id ? undefined : current)), 16);
		}
		return Boolean(population);
	};
	return (
		<>
			<CuePressable
				cue="gather"
				accessibilityRole="button"
				accessibilityLabel="Grow the world"
				onLayout={event => setStageWidth(event.nativeEvent.layout.width)}
				onPress={event => tapEarth(event.nativeEvent.locationX, event.nativeEvent.locationY)}
				style={[styles.earthStage, { overflow: "hidden", borderRadius: 24 }]}>
				<Scenery />
				<View style={styles.orbitOuter}>
					<View style={styles.orbitInner} />
				</View>
				<Animated.View style={[styles.earthGlow, earthStyle]}>
					<EarthGlobe size={230} />
				</Animated.View>
				{clickFeedback ?
					<Animated.Text key={clickFeedback.id} exiting={FadeOutUp.duration(700)} style={[styles.clickFeedback, { left: feedbackLeft(clickFeedback.x, 220, stageWidth), top: feedbackTop(clickFeedback.y) }]}>
						+{formatDecimal(clickFeedback.population)} Population
					</Animated.Text>
				:	null}
				<Text style={styles.tapHint}>Command Center · Tap Earth to grow</Text>
			</CuePressable>
			<Card style={styles.populationCard}>
				<View style={styles.populationRow}>
					<View>
						<Text style={styles.metricLabel}>Population</Text>
						<Text style={styles.population}>{formatDecimal(resources.population, 2, heroFormat)}</Text>
					</View>
					<View style={styles.deathColumn}>
						<Text style={styles.metricLabel}>Recorded deaths</Text>
						<Text style={styles.deaths}>{formatDecimal(deaths, 2, heroFormat)}</Text>
					</View>
				</View>
				<LivingEarth />
				{hostiles.zombies.gt(0) || hostiles.cyborgs.gt(0) ?
					<Text style={uiStyles.muted}>
						Zombies {formatDecimal(hostiles.zombies, 2, heroFormat)} · Cyborgs {formatDecimal(hostiles.cyborgs, 2, heroFormat)}
					</Text>
				:	null}
				{progression.heartTicksPerSecond <= 0 ?
					<View style={styles.heartWarning}>
						<Text style={styles.heartWarningTitle}>Crimson Heart inactive</Text>
						<Text style={styles.heartWarningText}>Start a focus session to recharge the Heart.</Text>
					</View>
				: 		<View style={styles.generationStats}>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Population / tick</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.populationPerTick, 2, heroFormat)}</Text>
						</View>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Heart ticks / second</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.heartTicksPerSecond, 3, heroFormat)}</Text>
						</View>
					</View>}
			</Card>
			<Card accent="crimson">
				<SectionTitle title="Dragon’s Fury" detail={`Milestone 1 · ${furyStage} · ${angerShields.toFixed(0)} / ${formatDecimal(furyThreshold, 0)} shields`} />
				<ProgressBar value={resources.fury.toNumber()} max={furyThreshold} color={colors.crimsonBright} label={`${furyStage} · ${formatDecimal(resources.fury)} / ${formatDecimal(furyThreshold, 0)} Fury`} />
				<ActionButton compact tone="quiet" label={showFury ? "Hide Fury guide" : "How Fury works"} accessibilityState={{ expanded: showFury }} onPress={() => setShowFury(!showFury)} />
				{showFury && <>
				<Text style={uiStyles.muted}>Fury rises when goals are missed or the app is neglected. Shields make the stage Calm, protect against Angry or higher, and absorb Fury temporarily; Calm shield gain is ×½ and shields can stack up to the threshold. Without shields, 0–threshold is Normal, threshold–2× is Angry, and 2×–3× is Critical; exceeding the cap triggers Supernova mass destruction.</Text>
				<Text style={uiStyles.muted}>Angry stops Population growth and causes 1× population loss per tick; Critical causes 2×. Hard and Hard+ increase Fury gain and the cap in exchange for more Energy, while Invincible and Lock-In pause Fury. Eros can reduce Fury through the Convertor.</Text>
				</>}
				{furyBand === 'supernova' ? <Text style={styles.furyDanger}>Supernova: the dragon has succumbed to mass destruction.</Text> : null}
			</Card>
			<Card accent="blue">
				<SectionTitle title="Earth Clickers" detail="Keep these upgrades through both resets." />
				<Text style={uiStyles.muted}>Raise your base gain from 1 million to 1 billion people per tap.</Text>
				<Text style={uiStyles.muted}>Buy a level of the newest clicker to reveal the next one.</Text>
			</Card>
			<ClickerList items={EARTH_CLICKERS} />
		</>
	);
}

function SurveyCenter() {
	const survey = useProductivityStore(state => state.surveys);
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const canCheckOut = !requireCheckIn || survey.checkOutAvailable;
	const pending = useProductivityStore(state => state.goals.pendingHarvestIds.length);
	return (
		<>
			<PageIntro eyebrow="Daily rituals" title="Surveys" description="Choose your goals, then return to reflect on your day." />
			<Card accent="gold">
				<SectionTitle title="Check in" detail={survey.checkInCompleted ? `Complete · ${survey.checkInStreak} day streak` : 'Set an intention and plan your day.'} />
				{survey.activeSession.checkIn?.reflection ? <Text style={uiStyles.body}>{survey.activeSession.checkIn.reflection}</Text> : null}
				<ActionButton tone={survey.checkInCompleted ? 'quiet' : 'primary'} label={survey.checkOutCompleted ? 'Start a new cycle' : survey.checkInCompleted ? 'Edit check-in' : 'Check in'} onPress={() => router.push('/check-in-survey')} />
			</Card>
			<Card accent="violet">
				<SectionTitle title="Check out" detail={survey.checkOutCompleted ? `Complete · ${survey.checkOutStreak} day streak` : canCheckOut ? `Review goals and collect rewards · ${pending} ready` : 'Check in first to unlock your reflection.'} />
				{survey.activeSession.checkOut?.reflection ? <Text style={uiStyles.body}>{survey.activeSession.checkOut.reflection}</Text> : null}
				<ActionButton label={survey.checkOutCompleted ? 'Checked out' : 'Check out'} disabled={survey.checkOutCompleted || !canCheckOut} onPress={() => router.push('/check-out-survey')} />
			</Card>
			<Text style={uiStyles.muted}>Change the questions and their order in Options.</Text>
		</>
	);
}

function FocusCave() {
	const pending = useProductivityStore(state => state.goals.pendingHarvestIds.length);
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const goals = useProductivityStore(useShallow(state => [...state.goals.incompleteHabits, ...state.goals.incompleteTasks]));
	const levels = useProductionStore(state => state.levels);
	const offline = useOfflineProgressStore(
		useShallow(state => ({
			offAppSeconds: state.offAppSeconds,
			allowedAppSeconds: state.allowedAppSeconds,
			blockedAppSeconds: state.blockedAppSeconds,
			offlineRewardSeconds: state.offlineRewardSeconds,
			activeBoostIds: state.activeBoostIds,
			unlockedOfflineBoostSlots: state.unlockedOfflineBoostSlots,
			setOfflineBoosts: state.setOfflineBoosts,
		})),
	);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const [focusTab, setFocusTab] = useState<'pomodoro' | 'stopwatch' | 'timer' | 'wall'>('pomodoro');
	const [breakSettings, setBreakSettings] = useState(false);
	const [focusMinutes, setFocusMinutes] = useState(25);
	const focusTabs = [
		{ id: 'pomodoro', label: 'Pomodoro' },
		{ id: 'stopwatch', label: 'Stopwatch' },
		{ id: 'timer', label: 'Timer' },
		{ id: 'wall', label: 'Stare at a Wall' },
	] as const;
	const startSession = (sessionMode: typeof focusTab, wallCountdown = false) => {
		const started = sessionMode === 'stopwatch' || (sessionMode === 'wall' && !wallCountdown) ? pomodoro.startCountUp(sessionMode) : pomodoro.startCountdown(focusMinutes, sessionMode);
		if (started) router.push({ pathname: '/focus-session', params: { mode: sessionMode, wallCountdown: wallCountdown ? 'true' : 'false' } });
	};
	const selectableBoosts = POMODORO_BOOST_UPGRADES.filter(boost => boost.id !== 'dual-boost' && boost.id !== 'trio-boost' && (levels[boost.id] ?? 0) > 0);
	const toggleSessionBoost = (id: string) => pomodoro.setActiveBoosts(pomodoro.activeBoostIds.includes(id) ? pomodoro.activeBoostIds.filter(boostId => boostId !== id) : [...pomodoro.activeBoostIds, id]);
	const toggleOfflineBoost = (id: string) => offline.setOfflineBoosts(offline.activeBoostIds.includes(id) ? offline.activeBoostIds.filter(boostId => boostId !== id) : [...offline.activeBoostIds, id]);
	const activeSession = pomodoro.status !== 'idle';
	return (
		<>
			<PageIntro eyebrow={formatDuration(pomodoro.dailyFocusDate === localDay(new Date()) ? pomodoro.dailyFocusedSeconds : 0) + " focused today"} title="Pomodoro Cave" />
			{pomodoro.lastSessionReward && !activeSession ?
				<Card accent="gold">
					<SectionTitle title={`${formatDuration(pomodoro.lastSessionReward.seconds)} focused`} detail="Last saved session" action={<ActionButton compact tone="quiet" label="Dismiss" onPress={pomodoro.clearLastSessionReward} />} />
					<SavedFocus />
					{pomodoro.lastSessionReward.mode === 'pomodoro' && <View style={styles.timerActions}>
						{(['short', 'long'] as const).map(kind => <ActionButton cue={false} key={kind} compact tone="quiet" label={`Break · ${(kind === 'short' ? pomodoro.shortBreakSeconds : pomodoro.longBreakSeconds) / 60} min`} onPress={() => { if (pomodoro.startBreak(kind)) router.push('/focus-session'); }} />)}
					</View>}
					{mode !== "lock-in" && <Text style={uiStyles.body}>{formatSessionGains(pomodoro.lastSessionReward.gains)}</Text>}
					{pomodoro.lastSessionReward.bonusGoals.length > 0 && <Text style={uiStyles.muted}>Rituals completed · {pomodoro.lastSessionReward.bonusGoals.join(', ')}</Text>}
				</Card>
			: null}
			{pending > 0 && <ActionButton tone="secondary" label="Review completed goals" onPress={() => router.setParams({ tab: "finished" })} />}
			{activeSession ?
				<Card accent="crimson">
					<SectionTitle title="Session in progress" detail={`${pomodoro.sessionMode} · ${pomodoro.isPaused ? 'paused' : 'running'} · ${formatDuration(pomodoro.elapsedSeconds)} elapsed`} />
				</Card>
			: null}
			<TabStrip tabs={focusTabs} value={focusTab} onChange={setFocusTab} />
			<Card accent={focusTab === 'pomodoro' || focusTab === 'timer' ? 'gold' : 'violet'}>
				<SectionTitle title={focusTab === 'pomodoro' ? `${focusMinutes}-minute Pomodoro` : focusTab === 'stopwatch' ? 'Open stopwatch' : focusTab === 'timer' ? `${focusMinutes}-minute timer` : 'Quiet focus'} detail={focusTab === 'wall' ? 'Choose an untimed session or an optional hidden countdown.' : 'Hide the timer or adjust controls during your session.'} />
				{focusTab !== 'stopwatch' ? <View style={styles.adjustments}>{[-10, -1, 1, 10].map(minutes => <Chip key={minutes} label={`${minutes > 0 ? '+' : ''}${minutes}m`} onPress={() => setFocusMinutes(current => Math.max(1, current + minutes))} />)}</View> : null}
				{focusTab === 'pomodoro' ?
					<>
						<ActionButton compact tone="quiet" label={`Breaks · ${pomodoro.shortBreakSeconds / 60}m / ${pomodoro.longBreakSeconds / 60}m  ${breakSettings ? "▴" : "▾"}`} accessibilityState={{ expanded: breakSettings }} onPress={() => setBreakSettings(!breakSettings)} />
						{breakSettings && <View style={styles.adjustments}>
							<Chip label="Short −1m" disabled={pomodoro.shortBreakSeconds <= 60} onPress={() => pomodoro.setBreakDurations(pomodoro.shortBreakSeconds / 60 - 1, pomodoro.longBreakSeconds / 60)} />
							<Chip label="Short +1m" disabled={pomodoro.shortBreakSeconds + 60 >= pomodoro.longBreakSeconds} onPress={() => pomodoro.setBreakDurations(pomodoro.shortBreakSeconds / 60 + 1, pomodoro.longBreakSeconds / 60)} />
							<Chip label="Long −5m" disabled={pomodoro.longBreakSeconds <= 15 * 60 || pomodoro.longBreakSeconds - 300 <= pomodoro.shortBreakSeconds} onPress={() => pomodoro.setBreakDurations(pomodoro.shortBreakSeconds / 60, pomodoro.longBreakSeconds / 60 - 5)} />
							<Chip label="Long +5m" onPress={() => pomodoro.setBreakDurations(pomodoro.shortBreakSeconds / 60, pomodoro.longBreakSeconds / 60 + 5)} />
						</View>}
					</>
				: null}
				{focusTab === 'wall' ?
					<View style={styles.timerActions}>
						<ActionButton cue={false} label="Start without countdown" disabled={activeSession} onPress={() => startSession('wall', false)} />
						<ActionButton cue={false} tone="secondary" label={`Start ${focusMinutes}-minute countdown`} disabled={activeSession} onPress={() => startSession('wall', true)} />
					</View>
				: <ActionButton cue={false} label={`Start ${focusTab}`} disabled={activeSession} onPress={() => startSession(focusTab)} />}
			</Card>
			<Card>
				<SectionTitle title="Session boosts" detail={mode === 'lock-in' ? 'Boosts are disabled during Lock-In.' : 'Choose up to 3 owned boosts. Selections lock when your session starts.'} />
				<View style={uiStyles.wrap}>{selectableBoosts.length ? selectableBoosts.map(boost => <Chip key={boost.id} label={`${boost.name} Lv ${levels[boost.id]}`} selected={pomodoro.activeBoostIds.includes(boost.id)} onPress={() => toggleSessionBoost(boost.id)} disabled={activeSession || mode === 'lock-in'} />) : <Text style={uiStyles.muted}>Purchase Pomodoro boosts in Production to select them here.</Text>}</View>
				<Text style={uiStyles.muted}>One boost activates after 30 seconds. Dual takes 15 minutes with two selected, Trio takes 30 minutes with three.</Text>
			</Card>
			<Card accent="violet">
				<SectionTitle title="Pinned session goals" detail={`${goals.filter(goal => pomodoro.pinnedGoalIds.includes(goal.id)).length} pinned · Complete these goals inside the timer.`} />
				<View style={uiStyles.wrap}>{goals.length ? goals.map(goal => <Chip key={goal.id} label={goal.title} selected={pomodoro.pinnedGoalIds.includes(goal.id)} onPress={() => pomodoro.pinnedGoalIds.includes(goal.id) ? pomodoro.unpinGoal(goal.id) : pomodoro.pinGoal(goal.id)} />) : <Text style={uiStyles.muted}>Create an active habit or task to pin it here.</Text>}</View>
			</Card>
			<Card accent="gold">
				<SectionTitle title="Offline rewards" detail={`${formatDuration(offline.offAppSeconds + offline.allowedAppSeconds + offline.blockedAppSeconds)} stored · weekly spell progress ${formatDuration(offline.offlineRewardSeconds)}`} />
				<Text style={uiStyles.muted}>Off-phone and allowed-app time earn progress. Blocked-app time is tracked but does not earn production.</Text>
				<SectionTitle title="Offline boosts" detail={`${offline.activeBoostIds.length}/${offline.unlockedOfflineBoostSlots} slots selected`} />
				<View style={uiStyles.wrap}>{selectableBoosts.length ? selectableBoosts.map(boost => <Chip key={boost.id} label={boost.name} selected={offline.activeBoostIds.includes(boost.id)} onPress={() => toggleOfflineBoost(boost.id)} disabled={offline.unlockedOfflineBoostSlots === 0 || mode === 'lock-in'} />) : <Text style={uiStyles.muted}>Owned Pomodoro boosts also become available for offline slots.</Text>}</View>
			</Card>
		</>
	);
}

function HoardCave() {
	const offline = useOfflineProgressStore(
		useShallow(state => ({
			offAppSeconds: state.offAppSeconds,
			allowedAppSeconds: state.allowedAppSeconds,
			blockedAppSeconds: state.blockedAppSeconds,
			appBlockingMode: state.appBlockingMode,
			blockedApps: state.blockedApps,
			setAppBlockingMode: state.setAppBlockingMode,
			unlockedOfflineBoostSlots: state.unlockedOfflineBoostSlots,
			purchaseOfflineBoostSlot: state.purchaseOfflineBoostSlot,
		})),
	);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const shards = useWorldStore(state => state.resourceStore.resources.shards);
	const pomodoroSeconds = useStatsStore(state => state.pomodoroSeconds);
	const slotRequirements = [{ hours: 25, shards: 25 }, { hours: 250, shards: 250 }, { hours: 2_500, shards: 500 }] as const;
	const nextSlotRequirement = slotRequirements[offline.unlockedOfflineBoostSlots];
	const canUnlockSlot = Boolean(nextSlotRequirement && pomodoroSeconds >= nextSlotRequirement.hours * 3_600 && shards.gte(nextSlotRequirement.shards));
	return (
		<>
			<PageIntro eyebrow="Offline focus" title="Hoard's Cave" description="Collect progress for time spent away when you reopen the app." />
			<Card accent="gold">
				<SectionTitle title="Stored activity" detail="Off-phone and allowed-app time earn rewards." />
				<View style={styles.statsRow}>
					{[
						['Off phone', offline.offAppSeconds],
						['Allowed apps', offline.allowedAppSeconds],
						['Blocked apps', offline.blockedAppSeconds],
					].map(([label, seconds]) => (
						<View key={label}>
							<Text style={styles.metricLabel}>{label}</Text>
							<Text style={styles.hoardValue}>{formatDuration(Number(seconds))}</Text>
						</View>
					))}
				</View>
			</Card>
			<Card>
				<SectionTitle title="Offline boost slots" detail={`${offline.unlockedOfflineBoostSlots}/3 unlocked · costs: 25h + 25 shards, 250h + 250 shards, then 2,500h + 500 shards.`} />
				<ActionButton cue="purchase" label={!nextSlotRequirement ? 'All boost slots unlocked' : `Unlock slot ${offline.unlockedOfflineBoostSlots + 1} · ${nextSlotRequirement.hours.toLocaleString()}h + ${nextSlotRequirement.shards} shards`} disabled={!canUnlockSlot} onPress={offline.purchaseOfflineBoostSlot} />
			</Card>
			<Card>
				<SectionTitle title="App blocking" detail="These preferences are saved here. Device-level blocking is unavailable." />
				<View style={uiStyles.wrap}>
					{(['disabled', 'on-limit', 'always-on-blocked-app'] as const).map(value => (
						<Chip key={value} label={value.replaceAll('-', ' ')} selected={offline.appBlockingMode === value} onPress={() => offline.setAppBlockingMode(value, mode === 'hard' || mode === 'hard-plus')} />
					))}
				</View>
				{offline.blockedApps.length ?
					offline.blockedApps.map(app => (
						<Text key={app} style={uiStyles.body}>
							• {app}
						</Text>
					))
				:	<Text style={uiStyles.muted}>No blocked apps selected yet.</Text>}
			</Card>
		</>
	);
}

const formatDuration = (seconds: number) => (seconds < 60 ? `${Math.floor(seconds)}s` : `${Math.floor(seconds / 60)}m`);

const formatSessionGains = (gains: { energy: string; darkEnergy: string; plasma: string; chaosEnergy: string; shards: string; population: string }) => {
	const labels = { energy: 'Energy', darkEnergy: 'Dark Energy', plasma: 'Plasma', chaosEnergy: 'Chaos Energy', shards: 'Shards', population: 'Population' } as const;
	const entries = (Object.keys(labels) as (keyof typeof labels)[]).filter(key => Number(gains[key]) > 0).map(key => `${labels[key]} +${formatDecimal(gains[key])}`);
	return entries.length ? entries.join(' · ') : 'Focused time saved.';
};
