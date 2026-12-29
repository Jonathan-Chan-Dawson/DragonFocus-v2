import { earthAccess } from './earth-tabs';
import type { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { SavedFocus } from '@/components/pages/earth/living/SavedFocus';
import { localDay } from '@/store/store-productivity/focus-history';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, PageIntro, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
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
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { FocusSetup } from '@/components/pages/focus/FocusSetup';
import { SavedSessionNote } from '@/components/pages/focus/NextNote';
import { LivingEarth } from './living/LivingEarth';
import { focusTime } from './living/week';

export function FocusCave({ plan, showHoard, milestone }: {
	plan: ReturnType<typeof useFocusPlan>; showHoard: boolean; milestone: number;
}) {
	const { world, hoard } = earthAccess(milestone);
	const [hoardOpen, setHoardOpen] = useState(showHoard);
	const dismissNotice = useAppStore(state => state.dismissPageUnlockNotice);
	const charge = useProductionSpecialStore(state => Math.floor(100 * state.crimsonHeart.charge / state.crimsonHeart.getMaximumCharge()));
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const saved = !plan.initialPillar && pomodoro.lastSessionReward;
	const activeSession = pomodoro.status !== 'idle';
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
				{mode !== 'lock-in' && saved.bonusGoals.length > 0 && <Text style={uiStyles.muted}>Rituals completed · {saved.bonusGoals.join(', ')}</Text>}
			</Card>}
			<FocusSetup plan={plan} />
			<View style={uiStyles.row}>
				<Text style={uiStyles.muted}>{focusTime(pomodoro.dailyFocusDate === localDay(new Date()) ? pomodoro.dailyFocusedSeconds : 0)} today</Text>
				<LivingEarth compact />
			</View>
			{mode !== 'lock-in' && <>
				{world && <CuePressable accessibilityRole="button" style={styles.command}
					onPress={() => router.navigate('/(_tabs)/lair?tab=upgrades&view=heart')}>
					<ShellIcon name="heart" color={dragonTheme.colors.crimsonBright} />
					<Text style={styles.commandLabel}>Crimson Heart · {charge}%</Text>
					<ShellIcon name="right" color={dragonTheme.colors.muted} size={15} />
				</CuePressable>}
				<FocusBoosts />
				{hoard && <ActionButton tone="quiet" label={hoardOpen ? 'Close offline hoard' : 'Offline hoard'}
					accessibilityState={{ expanded: hoardOpen }} onPress={() => { setHoardOpen(!hoardOpen); dismissNotice('hoards-cave'); }} />}
				{hoard && hoardOpen && <HoardCave />}
			</>}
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

const formatDuration = focusTime;

const formatSessionGains = (gains: { energy: string; darkEnergy: string; plasma: string; chaosEnergy: string; shards: string; population: string }) => {
	const labels = { energy: 'Energy', darkEnergy: 'Dark Energy', plasma: 'Plasma', chaosEnergy: 'Chaos Energy', shards: 'Shards', population: 'Population' } as const;
	const entries = (Object.keys(labels) as (keyof typeof labels)[]).filter(key => Number(gains[key]) > 0).map(key => `${labels[key]} +${formatDecimal(gains[key])}`);
	return entries.join(' · ');
};
