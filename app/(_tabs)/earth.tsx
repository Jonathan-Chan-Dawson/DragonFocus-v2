import { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { pillars } from '@/components/pages/earth/living/pillars';
import { SavedFocus } from '@/components/pages/earth/living/SavedFocus';
import { localDay } from '@/store/store-productivity/focus-history';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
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
import { worldMilestone, milestoneLabel } from '@/data/world-data/milestones';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useStatsStore } from '@/store/useStatsStore';
import { formatDecimal } from '@/utils/decimal';
import { Today } from '@/components/pages/earth/Today';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;

export default function EarthRoute() {
	const params = useLocalSearchParams<{ tab?: EarthTab; pillar?: string }>();
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const milestone = useWorldStore(state => state.dragonStore.dragonSpawned && !lockIn ? worldMilestone(state) : 0);
	const hasHarvestableGoals = useProductivityStore(state => state.goals.pendingHarvestIds.length > 0);
	const hasHistory = useProductivityStore(state => state.goals.completed.length + state.goals.archived.length > 0);
	const hasSurvey = useProductivityStore(state => state.surveys.checkInCompleted || state.surveys.checkOutCompleted);
	const command = EARTH_TABS.find(item => item.id === 'command')!;
	const worldAvailable = milestone >= command.unlockMilestone;
	// Command is a section of Today. Old bookmarks still reach the world controls.
	const tabs = EARTH_TABS.filter(item => {
		if (item.id === 'command' || (lockIn && item.id === 'hoard')) return false;
		// Keep every tool reachable from the globe or Planner, including direct links.
		if (item.id === params.tab) return true;
		if (item.id === 'finished') return hasHistory || hasHarvestableGoals || worldAvailable;
		if (item.id === 'surveys') return hasSurvey || worldAvailable || lockIn;
		return true;
	}).map(item => {
		if (item.id === 'today' && worldAvailable) return { ...item, noticeId: command.noticeId };
		if (item.id !== 'finished') return item;
		return lockIn ? { ...item, label: 'Completed goals', short: 'Done', icon: 'check' as const, noticeId: undefined }
			: { ...item, actionWarning: hasHarvestableGoals };
	});
	const tab = tabs.find(item => item.id === params.tab)?.id ?? 'today';
	const setTab = (next: EarthTab) => router.setParams({ tab: next, pillar: undefined });
	const pillar = pillars.find(item => item.id === params.pillar)?.id;
	const requiredMilestone = EARTH_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	return (
		<DragonAppScreen key={tab === 'focus' ? 'today' : tab} title={lockIn ? 'Today' : 'Earth'} scrollProps={{ automaticallyAdjustKeyboardInsets: true }} simple={tab !== 'hoard'} panel={tab === 'active' || tab === 'finished' || tab === 'surveys' ? 'goals' : 'population'}>
			<TabStrip tabs={tabs} value={tab} onChange={setTab} milestone={milestone} />
			{tab === 'today' || tab === 'focus' ?
				<FocusTools key={pillar} tab={tab} open={setTab} pillar={pillar}>
					{worldAvailable && <CommandCenter key={params.tab} initiallyOpen={params.tab === 'command'} />}
				</FocusTools>
			: milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Earth chamber sealed" description={`Unlocks at Milestone ${milestoneLabel(requiredMilestone)}.`} />
			: tab === 'surveys' ?
				<SurveyCenter />
			: tab === 'active' ?
				<GoalBoard key={String(lockIn)} completed={false} onReview={() => setTab('finished')} />
			: tab === 'finished' ?
				<GoalBoard completed />
			:	<HoardCave />}
		</DragonAppScreen>
	);
}

// Switching from the quick launcher to a different timer keeps the draft, goal and duration.
function FocusTools({ tab, open, pillar, children }: PropsWithChildren<{
	tab: 'today' | 'focus'; open: (tab: EarthTab) => void; pillar?: (typeof pillars)[number]['id'];
}>) {
	const plan = useFocusPlan(pillar);
	return tab === 'today' ? <Today open={open} plan={plan}>{children}</Today> : <FocusCave plan={plan} />;
}

function CommandCenter({ initiallyOpen }: { initiallyOpen: boolean }) {
	const [expanded, setExpanded] = useState(initiallyOpen);
	const reduced = useReducedMotion();
	const [gain, setGain] = useState<{ amount: string }>();
	const population = useWorldStore(state => formatDecimal(state.resourceStore.resources.population, 2, 'short'));
	const alive = useWorldStore(state => state.resourceStore.dragon.isAlive);
	const clickWorld = useWorldStore(state => state.dragonStore.clickWorld);
	useEffect(() => {
		if (!gain) return;
		const timeout = setTimeout(() => setGain(undefined), 500);
		return () => clearTimeout(timeout);
	}, [gain]);
	return <>
		<View style={styles.populationStrip}>
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.command}>
				<ShellIcon name="earth" color={colors.blue} />
				<View style={{ flex: 1 }}>
					<Text style={styles.commandLabel}>Command Center</Text>
					<Text style={uiStyles.muted}>{population} people</Text>
				</View>
				<ShellIcon name={expanded ? 'up' : 'down'} color={colors.muted} size={16} />
			</CuePressable>
			<CuePressable accessibilityRole="button" accessibilityLabel="Grow the world" cue="gather" disabled={!alive}
				style={({ pressed }) => [styles.grow, (pressed || !alive) && { opacity: 0.65 }]} onPress={() => {
					const amount = clickWorld();
					if (amount) setGain({ amount });
					return !!amount;
				}}>
				<ShellIcon name="tap" color={colors.gold} size={18} />
				<Text style={styles.growLabel}>Grow</Text>
				{gain && <Animated.Text pointerEvents="none" exiting={reduced ? undefined : FadeOutUp.duration(300)} style={styles.clickFeedback}>+{formatDecimal(gain.amount, 2, 'short')}</Animated.Text>}
			</CuePressable>
		</View>
		{expanded && <WorldDetails />}
	</>;
}

function WorldDetails() {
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
	const furyBand = getFuryBand();
	const furyStage = displayFuryStage(furyBand, angerShields);
	const furyThreshold = dragon.furyThreshold.toNumber();
	const [showFury, setShowFury] = useState(false);
	return (
		<>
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
				<SectionTitle title="Dragon’s Fury" detail={`${angerShields.toFixed(0)} / ${formatDecimal(furyThreshold, 0)} shields`} />
				<ProgressBar value={resources.fury.toNumber()} max={furyThreshold} color={colors.crimsonBright} label={`${furyStage} · ${formatDecimal(resources.fury)} / ${formatDecimal(furyThreshold, 0)} Fury`} />
				<ActionButton compact tone="quiet" label={showFury ? "Hide Fury guide" : "How Fury works"} accessibilityState={{ expanded: showFury }} onPress={() => setShowFury(!showFury)} />
				{showFury && <>
				<Text style={uiStyles.muted}>Focus lowers Fury. Missed goals raise it. Shields absorb Fury and keep the dragon calm.</Text>
					<Text style={uiStyles.muted}>At {formatDecimal(furyThreshold)} Fury, Energy stops and Population falls. At {formatDecimal(furyThreshold * 2)}, the loss doubles. Crossing the Fury cap triggers Supernova.</Text>
				</>}
				{furyBand === 'supernova' ? <Text style={styles.furyDanger}>Supernova took your dragon. Return to the Nexus.</Text> : null}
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
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const hard = mode === 'hard' || mode === 'hard-plus';
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const canCheckOut = !(requireCheckIn || hard) || survey.checkOutAvailable;
	const pending = useProductivityStore(state => state.goals.pendingHarvestIds.length);
	return (
		<>
			<PageIntro eyebrow="Daily routine" title="Surveys" description={hard ? 'Check in and check out to open the Lair each day.' : 'Choose your goals, then return to reflect on your day.'} />
			<Card accent="gold">
				<SectionTitle title="Check in" detail={survey.checkInCompleted ? `Complete · ${survey.checkInStreak} day streak` : 'Set an intention and plan your day.'} />
				{survey.activeSession.checkIn?.reflection ? <Text style={uiStyles.body}>{survey.activeSession.checkIn.reflection}</Text> : null}
				<ActionButton tone={survey.checkInCompleted ? 'quiet' : 'primary'} label={survey.checkOutCompleted ? 'Start a new cycle' : survey.checkInCompleted ? 'Edit check-in' : 'Check in'} onPress={() => router.push('/check-in-survey')} />
			</Card>
			<Card accent="violet">
				<SectionTitle title="Check out" detail={survey.checkOutCompleted ? `Complete · ${survey.checkOutStreak} day streak` : !canCheckOut ? 'Check in first to unlock your reflection.' : mode === 'lock-in' ? 'Review your goals and reflect on the day.' : `Review goals and collect rewards · ${pending} ready`} />
				{survey.activeSession.checkOut?.reflection ? <Text style={uiStyles.body}>{survey.activeSession.checkOut.reflection}</Text> : null}
				<ActionButton label={survey.checkOutCompleted ? 'Checked out' : 'Check out'} disabled={survey.checkOutCompleted || !canCheckOut} onPress={() => router.push('/check-out-survey')} />
			</Card>
			<Text style={uiStyles.muted}>Change the questions and their order in Options.</Text>
		</>
	);
}

function FocusCave({ plan }: { plan: ReturnType<typeof useFocusPlan> }) {
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const [focusTab, setFocusTab] = useState<'pomodoro' | 'stopwatch' | 'timer' | 'wall'>('pomodoro');
	const [breakSettings, setBreakSettings] = useState(false);
	const { minutes: focusMinutes, setMinutes: setFocusMinutes } = plan;
	const focusTabs = [
		{ id: 'pomodoro', label: 'Pomodoro' },
		{ id: 'stopwatch', label: 'Stopwatch' },
		{ id: 'timer', label: 'Timer' },
		{ id: 'wall', label: 'Quiet focus' },
	] as const;
	const startSession = (sessionMode: typeof focusTab, wallCountdown = false) => {
		const ids = plan.resolve();
		if (!ids) return false;
		const pillar = ids.length ? undefined : plan.pillar;
		const started = sessionMode === 'stopwatch' || (sessionMode === 'wall' && !wallCountdown)
			? pomodoro.startCountUp(sessionMode, ids, pillar)
			: pomodoro.startCountdown(focusMinutes, sessionMode, ids, pillar);
		if (started) router.push({ pathname: '/focus-session', params: { mode: sessionMode, wallCountdown: wallCountdown ? 'true' : 'false' } });
	};
	const activeSession = pomodoro.status !== 'idle';
	if (activeSession) return <Card accent="crimson">
		<SectionTitle title="Session in progress" detail={`${pomodoro.sessionMode} · ${pomodoro.isPaused ? 'paused' : 'running'} · ${formatDuration(pomodoro.elapsedSeconds)} elapsed`} />
	</Card>;
	return (
		<>
			<PageIntro eyebrow={formatDuration(pomodoro.dailyFocusDate === localDay(new Date()) ? pomodoro.dailyFocusedSeconds : 0) + " focused today"} title="Focus" />
			{pomodoro.lastSessionReward && !plan.initialPillar ?
				<Card accent="gold">
					<SectionTitle title={`${formatDuration(pomodoro.lastSessionReward.seconds)} focused`} detail="Last saved session" action={<ActionButton compact tone="quiet" label="Dismiss" onPress={pomodoro.clearLastSessionReward} />} />
					<SavedFocus />
					{pomodoro.lastSessionReward.mode === 'pomodoro' && <View style={styles.timerActions}>
						{(['short', 'long'] as const).map(kind => <ActionButton cue={false} key={kind} compact tone="quiet" label={`Break · ${(kind === 'short' ? pomodoro.shortBreakSeconds : pomodoro.longBreakSeconds) / 60} min`} onPress={() => { if (pomodoro.startBreak(kind)) router.push('/focus-session'); }} />)}
					</View>}
					{mode !== 'lock-in' && <Text style={uiStyles.body}>{formatSessionGains(pomodoro.lastSessionReward.gains)}</Text>}
					{mode !== 'lock-in' && pomodoro.lastSessionReward.bonusGoals.length > 0 && <Text style={uiStyles.muted}>Rituals completed · {pomodoro.lastSessionReward.bonusGoals.join(', ')}</Text>}
				</Card>
			: null}
			<TabStrip tabs={focusTabs} value={focusTab} onChange={setFocusTab} />
			<Card accent={focusTab === 'pomodoro' || focusTab === 'timer' ? 'gold' : 'violet'}>
				{plan.selector}
				<SectionTitle title={focusTab === 'pomodoro' ? `${focusMinutes}-minute Pomodoro` : focusTab === 'stopwatch' ? 'Open stopwatch' : focusTab === 'timer' ? `${focusMinutes}-minute timer` : 'Quiet focus'} detail={focusTab === 'wall' ? 'Choose an untimed session or an optional hidden countdown.' : undefined} />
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
						<ActionButton cue={false} label="Start without countdown" onPress={() => startSession('wall', false)} />
						<ActionButton cue={false} tone="secondary" label={`Start ${focusMinutes}-minute countdown`} onPress={() => startSession('wall', true)} />
					</View>
				: <ActionButton cue={false} label={`${plan.drafting ? 'Add task & start' : 'Start'} ${focusTab === 'pomodoro' ? 'Pomodoro' : focusTab}`} onPress={() => startSession(focusTab)} />}
			</Card>
			{mode !== 'lock-in' && <FocusBoosts />}
		</>
	);
}

function FocusBoosts() {
	const pomodoro = useProductivityStore(state => state.pomodoro);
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
	const selectableBoosts = POMODORO_BOOST_UPGRADES.filter(boost => boost.id !== 'dual-boost' && boost.id !== 'trio-boost' && (levels[boost.id] ?? 0) > 0);
	if (!selectableBoosts.length) return null;
	const toggleSessionBoost = (id: string) => pomodoro.setActiveBoosts(pomodoro.activeBoostIds.includes(id) ? pomodoro.activeBoostIds.filter(boostId => boostId !== id) : [...pomodoro.activeBoostIds, id]);
	const toggleOfflineBoost = (id: string) => offline.setOfflineBoosts(offline.activeBoostIds.includes(id) ? offline.activeBoostIds.filter(boostId => boostId !== id) : [...offline.activeBoostIds, id]);
	return <>
		<Card>
			<SectionTitle title="Session boosts" detail="Choose up to 3 owned boosts. Selections lock when your session starts." />
			<View style={uiStyles.wrap}>{selectableBoosts.map(boost => <Chip key={boost.id} label={`${boost.name} Lv ${levels[boost.id]}`} selected={pomodoro.activeBoostIds.includes(boost.id)} onPress={() => toggleSessionBoost(boost.id)} />)}</View>
			<Text style={uiStyles.muted}>Boosts start at 30 seconds. Dual needs two boosts and 15 minutes. Trio needs three and 30 minutes.</Text>
		</Card>
		<Card accent="gold">
			<SectionTitle title="Offline rewards" detail={`${formatDuration(offline.offAppSeconds + offline.allowedAppSeconds + offline.blockedAppSeconds)} stored · weekly spell progress ${formatDuration(offline.offlineRewardSeconds)}`} />
			<Text style={uiStyles.muted}>Off-phone and allowed-app time earn progress. Blocked-app time is tracked but does not earn production.</Text>
			<SectionTitle title="Offline boosts" detail={`${offline.activeBoostIds.length}/${offline.unlockedOfflineBoostSlots} slots selected`} />
			<View style={uiStyles.wrap}>{selectableBoosts.map(boost => <Chip key={boost.id} label={boost.name} selected={offline.activeBoostIds.includes(boost.id)} onPress={() => toggleOfflineBoost(boost.id)} disabled={offline.unlockedOfflineBoostSlots === 0} />)}</View>
		</Card>
	</>;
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
