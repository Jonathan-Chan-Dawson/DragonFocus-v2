import { earthAccess, type EarthDestination } from './earth-tabs';
import type { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { SavedFocus } from '@/components/pages/earth/living/SavedFocus';
import { localDay } from '@/store/store-productivity/focus-history';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { InfoTip } from '@/components/ui/InfoTip';
import { ActionButton, Card, Chip, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { styles } from '@/components/pages/earth/earth.styles';
import { dragonTheme } from '@/constants/dragon-theme';
import { POMODORO_BOOST_UPGRADES } from '@/data/production-data';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useStatsStore } from '@/store/useStatsStore';
import { formatDecimal } from '@/utils/decimal';
import { router } from 'expo-router';

import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { FocusSetup } from '@/components/pages/focus/FocusSetup';
import { SavedSessionNote } from '@/components/pages/focus/NextNote';
import { LivingEarth } from './living/LivingEarth';
import { focusTime } from './living/week';

export function FocusCave({ plan, showHoard, milestone, open }: {
	open: (tab: EarthDestination) => void;
	plan: ReturnType<typeof useFocusPlan>; showHoard: boolean; milestone: number;
}) {
	const { world, hoard } = earthAccess(milestone);
	const dismissNotice = useAppStore(state => state.dismissPageUnlockNotice);
	const charge = useProductionSpecialStore(state => Math.floor(100 * state.crimsonHeart.charge / state.crimsonHeart.getMaximumCharge()));
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const { saved } = plan;
	useEffect(() => {
		if (showHoard && hoard) dismissNotice('hoards-cave');
	}, [showHoard, hoard, dismissNotice]);
	const activeSession = pomodoro.status !== 'idle';
	if (showHoard && mode !== 'lock-in') return <>
		<CuePressable accessibilityRole="button" style={styles.command} onPress={() => open('focus')}>
			<ShellIcon name="left" color={dragonTheme.colors.gold} size={18} />
			<Text style={styles.commandLabel}>Focus timers</Text>
		</CuePressable>
		{hoard ? <HoardCave /> : <SectionTitle title="Hoard’s Cave" detail="Unlocks at 500 lifetime Energy." />}
	</>;
	if (activeSession) {
		const resting = pomodoro.sessionMode === 'break';
		const progress = pomodoro.timerHidden ? 'Time hidden' : formatDuration(pomodoro.elapsedSeconds) + ' elapsed';
		return <Card>
			<SectionTitle title={resting ? 'Taking a break' : 'Session in progress'} detail={pomodoro.isPaused ? 'Paused' : progress} />
		</Card>;
	}
	const gains = saved && mode !== 'lock-in' && formatSessionGains(saved.gains);
	return (
		<>
			{saved && <Card accent="gold">
				<SectionTitle title={formatDuration(saved.seconds) + ' focused'} detail={saved.breakTaken ? 'Break ended' : 'Session saved'}
					action={<ActionButton compact tone="quiet" label="Done" accessibilityLabel="Dismiss session summary" onPress={pomodoro.clearLastSessionReward} />} />
				<SavedSessionNote key={pomodoro.focusHistory[0]?.id} />
				{saved.mode === 'pomodoro' && !saved.breakTaken && <View style={styles.timerActions}>
					{(['short', 'long'] as const).map(kind => <ActionButton cue={false} key={kind} compact tone="secondary"
						label={'Break · ' + (kind === 'short' ? pomodoro.shortBreakSeconds : pomodoro.longBreakSeconds) / 60 + ' min'}
						onPress={() => { if (pomodoro.startBreak(kind)) router.push('/focus-session'); }} />)}
				</View>}
				<SavedFocus />
				{!!gains && <Text style={uiStyles.muted}>{gains}</Text>}
				{mode !== 'lock-in' && saved.bonusGoals.length > 0 && <Text style={uiStyles.muted}>Daily bonuses · {saved.bonusGoals.join(', ')}</Text>}
			</Card>}
			<FocusSetup plan={plan} />
			{mode !== 'lock-in' && <View style={styles.shortcuts}>
				{world && <CuePressable accessibilityRole="button" style={styles.shortcut}
					onPress={() => router.navigate('/(_tabs)/lair?tab=upgrades&view=heart')}>
					<ShellIcon name="heart" color={dragonTheme.colors.crimsonBright} size={20} />
					<View style={{ flex: 1 }}>
						<Text style={styles.commandLabel}>Crimson Heart</Text>
						<Text style={uiStyles.muted}>{charge}% charged</Text>
					</View>
				</CuePressable>}
				<CuePressable accessibilityRole="button" style={styles.shortcut} disabled={!hoard} accessibilityState={{ disabled: !hoard }}
					onPress={() => open('hoard')}>
					<ShellIcon name={hoard ? 'backpack' : 'lock'} color={hoard ? dragonTheme.colors.gold : dragonTheme.colors.muted} size={20} />
					<View style={{ flex: 1 }}>
						<Text style={styles.commandLabel}>Hoard’s Cave</Text>
						<Text style={uiStyles.muted}>{hoard ? 'Offline progress' : '500 Energy'}</Text>
					</View>
				</CuePressable>
			</View>}
			<View style={uiStyles.row}>
				<Text style={uiStyles.muted}>{focusTime(pomodoro.dailyFocusDate === localDay(new Date()) ? pomodoro.dailyFocusedSeconds : 0)} today</Text>
				<LivingEarth compact />
			</View>
			{mode !== 'lock-in' && <>
				<DailyBonuses />
				<FocusBoosts />
			</>}
		</>
	);
}

function DailyBonuses() {
	const seconds = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	const goals = [30, 900, 1800, 2700, 3600];
	const next = goals.find(value => value > seconds);
	return <View style={uiStyles.row}>
		<View style={{ flex: 1 }}>
			<ProgressBar value={seconds} max={next ?? 3600} color={dragonTheme.colors.gold}
				label={next ? 'Next focus bonus · ' + focusTime(next) : 'All five focus bonuses earned'} />
		</View>
		<InfoTip title="Daily focus bonuses" summary="Save 30 seconds, then 15, 30, 45 and 60 minutes of focus today. Each target pays once."
			effect={goals.filter(value => value <= seconds).length + ' of 5 reached'}
			details="Saved sessions add up across timers. Rewards include Dark Energy and Shards. Keep a streak for larger rewards." />
	</View>;
}

function FocusBoosts({ away = false }: { away?: boolean }) {
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const levels = useProductionStore(state => state.levels);
	const offline = useOfflineProgressStore(
		useShallow(state => ({
			activeBoostIds: state.activeBoostIds,
			unlockedOfflineBoostSlots: state.unlockedOfflineBoostSlots,
			setOfflineBoosts: state.setOfflineBoosts,
		})),
	);
	const selectableBoosts = POMODORO_BOOST_UPGRADES.filter(boost => boost.id !== 'dual-boost' && boost.id !== 'trio-boost' && (levels[boost.id] ?? 0) > 0);
	if (!selectableBoosts.length) return null;
	const toggleSessionBoost = (id: string) => pomodoro.setActiveBoosts(pomodoro.activeBoostIds.includes(id) ? pomodoro.activeBoostIds.filter(boostId => boostId !== id) : [...pomodoro.activeBoostIds, id]);
	const toggleOfflineBoost = (id: string) => offline.setOfflineBoosts(offline.activeBoostIds.includes(id) ? offline.activeBoostIds.filter(boostId => boostId !== id) : [...offline.activeBoostIds, id]);
	if (!away) return (
		<Card>
			<SectionTitle title="Session boosts" detail="Choose up to 3 owned boosts. Selections lock when your session starts." />
			<View style={uiStyles.wrap}>{selectableBoosts.map(boost => <Chip key={boost.id} label={`${boost.name} Lv ${levels[boost.id]}`} selected={pomodoro.activeBoostIds.includes(boost.id)} onPress={() => toggleSessionBoost(boost.id)} />)}</View>
			<Text style={uiStyles.muted}>Boosts start at 30 seconds. Dual needs two boosts and 15 minutes. Trio needs three and 30 minutes.</Text>
		</Card>
	);
	return <Card accent="gold">
			<SectionTitle title="Offline boosts" detail={`${offline.activeBoostIds.length}/${offline.unlockedOfflineBoostSlots} slots selected`} />
			<View style={uiStyles.wrap}>{selectableBoosts.map(boost => <Chip key={boost.id} label={boost.name} selected={offline.activeBoostIds.includes(boost.id)} onPress={() => toggleOfflineBoost(boost.id)} disabled={offline.unlockedOfflineBoostSlots === 0} />)}</View>
		</Card>;
}

function HoardCave() {
	const offline = useOfflineProgressStore(
		useShallow(state => ({
			offlineRewardSeconds: state.offlineRewardSeconds,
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
			<SectionTitle title="Hoard’s Cave" detail="Offline progress is collected when you return." />
			<Card accent="gold">
				<SectionTitle title="Offline progress" action={<InfoTip title="Offline progress" summary="Off-phone and allowed-app time count. Blocked time earns nothing."
					details="The counters clear on collection. Each seven days of eligible time earns a spell." />} />
				<ProgressBar value={offline.offlineRewardSeconds} max={604800} color={dragonTheme.colors.gold} label={'Weekly spell · ' + formatDuration(offline.offlineRewardSeconds) + ' / 168h'} />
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
			<FocusBoosts away />
			<Card>
				<SectionTitle title="Offline boost slots" detail={`${offline.unlockedOfflineBoostSlots}/3 unlocked · ${formatDuration(pomodoroSeconds)} saved focus`} />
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
				:	<Text style={uiStyles.muted}>No blocked apps.</Text>}
			</Card>
		</>
	);
}

const formatDuration = focusTime;

const formatSessionGains = (gains: { energy: string; darkEnergy: string; plasma: string; chaosEnergy: string; shards: string; population: string }) => {
	const labels = { energy: 'Energy', darkEnergy: 'Dark Energy', plasma: 'Plasma', chaosEnergy: 'Chaos Energy', shards: 'Shards', population: 'Population' } as const;
	const entries = (Object.keys(labels) as (keyof typeof labels)[]).filter(key => Number(gains[key]) > 0).map(key => `${labels[key]} +${formatDecimal(gains[key])}`);
	return entries.join(' · ');
};
