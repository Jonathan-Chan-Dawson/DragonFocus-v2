import { ShellIcon } from './ShellIcon';
import type { GoalReward } from '@/types/goals.types';
import { CuePressable } from '@/components/ui/CuePressable';
import { DragonSprite } from '@/components/ui/Scenery';
import { createProgressClock } from '@/store/progress-clock';
import { flushSaves, takeTimerSavedAt } from '@/store/persistence';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SpecialRewardNotification } from '@/store/store-productivity/createGoalSlice';
import { useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDecimal, setDefaultDecimalFormat } from '@/utils/decimal';
import { declassifiedLogs } from '@/data/world-data/government-logs';
import { ReportText } from '@/components/pages/archives/ReportText';
import { MILESTONES, worldMilestone, milestoneLabel } from '@/data/world-data/milestones';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { unlockedPageNoticeIds } from '@/data/world-data/page-unlocks';

// A foreground tick must never overwrite a partially restored timer or world.
const stores = [useAppStore, ...Object.values(appStoreSlices)].filter(store => 'persist' in store);
const hydrated = () => stores.every(store => store.persist.hasHydrated());
const subscribeHydration = (notify: () => void) => {
	const unsubscribe = stores.flatMap(store => [store.persist.onHydrate(notify), store.persist.onFinishHydration(notify)]);
	return () => unsubscribe.forEach(stop => stop());
};

/** One clock owns both sides of the foreground/background boundary. */
function NewGameManager() {
	const hasEntered = useAppStore(state => state.hasEntered);
	useEffect(() => {
		if (!hasEntered) return;
		const clock = createProgressClock(appStoreSlices, takeTimerSavedAt());
		let active: boolean | undefined;
		let frame: number | undefined;
		let timeout: ReturnType<typeof setTimeout> | undefined;
		let interval = 1000 / useAppStore.getState().progressUpdateFrequencyHz;
		let next = 0;
		function cancel() {
			if (frame !== undefined) cancelAnimationFrame(frame);
			clearTimeout(timeout);
			frame = timeout = undefined;
		}
		function schedule() {
			if (!active) return;
			if (interval <= 20) frame = requestAnimationFrame(run);
			else timeout = setTimeout(run, Math.max(1, next - Date.now()));
		}
		function run() {
			if (!active) return;
			const now = Date.now();
			if (now >= next || next - now > interval) {
				next = now < next ? now + interval : next + (Math.floor((now - next) / interval) + 1) * interval;
				clock.advance(now);
			}
			schedule();
		}
		function change(visible: boolean) {
			if (active === visible) return;
			const opening = active === false && visible;
			active = visible;
			if (visible) {
				next = Date.now() + interval;
				clock.resume();
				if (opening) useAppStore.getState().markOpened();
				schedule();
			} else {
				cancel();
				clock.suspend();
				void flushSaves();
			}
		}
		change(AppState.currentState === 'active');
		const subscription = AppState.addEventListener('change', state => change(state === 'active'));
		const preferences = useAppStore.subscribe((state, prev) => {
			if (state.progressUpdateFrequencyHz === prev.progressUpdateFrequencyHz) return;
			cancel();
			interval = 1000 / state.progressUpdateFrequencyHz;
			next = Date.now() + interval;
			schedule();
		});
		const hide = () => change(false);
		const show = () => change(AppState.currentState === 'active');
		if (Platform.OS === 'web') {
			window.addEventListener('pagehide', hide);
			window.addEventListener('pageshow', show);
		}
		return () => {
			active = false;
			cancel();
			clock.stop();
			subscription.remove();
			preferences();
			if (Platform.OS === 'web') {
				window.removeEventListener('pagehide', hide);
				window.removeEventListener('pageshow', show);
			}
		};
	}, [hasEntered]);
	return null;
}

export function AppManagers() {
	const numberFormat = useAppStore(state => state.numberFormat);
	setDefaultDecimalFormat(numberFormat);
	const hasEntered = useAppStore(state => state.hasEntered);
	const seen = useAppStore(state => state.seenGovernmentLogIds);
	const noticesInitialized = useAppStore(state => state.pageUnlockNoticesInitialized);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	// The lifecycle prompt only needs the dragon's changing stats after death.
	const dragon = useWorldStore(state => state.resourceStore.dragon.isAlive ? undefined : state.resourceStore.dragon);
	const milestone = useWorldStore(worldMilestone);
	const unlockStoresHydrated = useSyncExternalStore(subscribeHydration, hydrated, () => false);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const specialReward = useProductivityStore(state => state.goals.specialRewardNotifications[0]);
	const harvestReward = useProductivityStore(state => state.goals.harvestRewardNotifications[0]);
	const [buriedDeathKey, setBuriedDeathKey] = useState<string>();
	useEffect(() => {
		if (!unlockStoresHydrated || !hasEntered || noticesInitialized) return;
		useAppStore.getState().initializePageUnlockNotices(unlockedPageNoticeIds(milestone, dragonSpawned));
	}, [dragonSpawned, hasEntered, milestone, noticesInitialized, unlockStoresHydrated]);
	useEffect(() => {
		if (!unlockStoresHydrated || !hasEntered) return;
		const { claimedMilestones, claimMilestone } = useWorldStore.getState();
		const claimed = new Set(claimedMilestones);
		for (const { id } of MILESTONES) {
			if (id > milestone) break;
			if (id > 0 && !claimed.has(id)) claimMilestone(id);
		}
	}, [hasEntered, milestone, unlockStoresHydrated]);
	const focusing = useProductivityStore(state => state.pomodoro.status !== "idle");
	const pendingLogs = hasEntered ? declassifiedLogs(milestone, dragonSpawned).filter(item => !seen.includes(item.id)) : [];
	const log = pendingLogs[pendingLogs.length - 1];
	const closeReport = () => pendingLogs.forEach(item => useAppStore.getState().dismissGovernmentLog(item.id));
	const deathKey = dragon && (dragon.lastDeathAt ?? `${dragon.name}-${dragon.ageDays}`);
	const lifecyclePhase = !unlockStoresHydrated || !hasEntered ? undefined
		: !dragonSpawned ? 'spawn'
		: dragon ? buriedDeathKey === deathKey ? 'respawn' : 'bury'
		: undefined;
	const showSpecialReward = unlockStoresHydrated && !lockedIn && !focusing && !lifecyclePhase && !log && !!specialReward;
	// Older queued notifications only identified the habit in their ID.
	const surveyKind = (['survey-check-in', 'survey-check-out'] as const).find(kind =>
		specialReward?.specialKind ? specialReward.specialKind === kind : specialReward?.id.startsWith(`special-${kind}-`),
	);
	const lifecycleCopy = lifecyclePhase === 'spawn' ? {
		eyebrow: 'RIVERSIDE  /  NIGHT WATCH',
		title: 'A spark in the shell',
		body: 'The egg hatches at 25 minutes of dragon age. Tap to gather Energy.',
		button: 'Begin together',
	} : lifecyclePhase === 'bury' && dragon ? {
		eyebrow: 'DRAGON FALLEN',
		title: `Bury ${dragon.name}`,
		body: `${dragon.name} fell at age ${dragon.ageDays.toFixed(1)} days${dragon.deathReason === 'manual' ? ' when you ended your commitment' : dragon.deathReason ? ` after ${dragon.deathReason === 'fury' ? 'a Supernova' : 'the population collapsed'}` : ''}. Their name lives on in the Dragon Graveyard.`,
		button: 'Bury Dragon',
	} : lifecyclePhase === 'respawn' ? {
		eyebrow: 'THE NEXUS ANSWERS',
		title: 'Call your dragon home',
		body: 'Your dragon returns with no Fury. For a short time, the population recovers faster.',
		button: 'Return to the Nexus',
	} : undefined;
	const handleLifecycleAction = () => {
		if (lifecyclePhase === 'spawn') {
			useAppStore.getState().dismissGovernmentLog('nexus-directive');
			useWorldStore.getState().dragonStore.spawnDragon();
		}
		else if (lifecyclePhase === 'bury') setBuriedDeathKey(deathKey);
		else if (lifecyclePhase === 'respawn') useWorldStore.getState().dragonStore.reviveDragon();
	};
	return (
		<>
			{unlockStoresHydrated && <NewGameManager />}
			<Modal visible={Boolean(lifecycleCopy)} transparent animationType="fade" onRequestClose={() => undefined}>
				<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[managerStyles.scrim, { flex: undefined, flexGrow: 1 }]}>
					<View style={[managerStyles.card, lifecyclePhase !== 'spawn' && managerStyles.deathCard]}>
						{lifecyclePhase === 'spawn' ? <DragonSprite stage="egg" size={132} /> : <View style={managerStyles.lifecycleIcon}><ShellIcon name={lifecyclePhase === 'bury' ? 'skull' : 'spark'} color={dragonTheme.colors.gold} size={44} /></View>}
						<Text style={managerStyles.eyebrow}>{lifecycleCopy?.eyebrow}</Text>
						<Text style={managerStyles.title}>{lifecycleCopy?.title}</Text>
						<Text style={managerStyles.body}>{lifecycleCopy?.body}</Text>
						<CuePressable cue={lifecyclePhase === 'bury' ? 'tap' : false} accessibilityRole="button" style={managerStyles.button} onPress={handleLifecycleAction}>
							<Text style={managerStyles.buttonText}>{lifecycleCopy?.button}</Text>
						</CuePressable>
					</View>
				</ScrollView>
			</Modal>
			<Modal visible={unlockStoresHydrated && !lockedIn && !focusing && !lifecycleCopy && Boolean(log)} transparent animationType="fade" onRequestClose={closeReport}>
				<ScrollView contentContainerStyle={[managerStyles.scrim, { flex: undefined, flexGrow: 1 }]}>
					<Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={closeReport} />
					<View style={managerStyles.card}>
						<View style={managerStyles.reportHeader}>
							<Text style={[managerStyles.eyebrow, { flex: 1 }]}>{log?.milestone ? 'MILESTONE ' + milestoneLabel(log.milestone) + ' REACHED' : 'MINISTRY BRIEFING'}</Text>
							<CuePressable accessibilityLabel="Close report" accessibilityRole="button" onPress={closeReport} hitSlop={10}>
								<ShellIcon name="close" size={22} color={dragonTheme.colors.muted} />
							</CuePressable>
						</View>
						<Text accessibilityRole="header" style={managerStyles.title}>{log?.title}</Text>
						{log && <ReportText key={log.id} file={log} />}
						{pendingLogs.length > 1 && <Text style={managerStyles.body}>{pendingLogs.length} new files saved. {milestone >= 1 ? 'Read them in Archives under Secrets.' : 'Archives open at Milestone 1.'}</Text>}
						<CuePressable accessibilityRole="button" style={managerStyles.button} onPress={closeReport}>
							<Text style={managerStyles.buttonText}>Continue</Text>
						</CuePressable>
					</View>
				</ScrollView>
			</Modal>
			{showSpecialReward && surveyKind && (
				<SurveyRewardToast key={specialReward.id} notification={specialReward} title={surveyKind === 'survey-check-in' ? 'Check-in saved' : 'Check-out saved'} />
			)}
			<Modal visible={showSpecialReward && !surveyKind} transparent animationType="fade" onRequestClose={() => useProductivityStore.getState().goals.dismissSpecialRewardNotification()}>
				<View style={managerStyles.scrim}>
					<Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => useProductivityStore.getState().goals.dismissSpecialRewardNotification()} />
					<View style={managerStyles.card}>
						<Text style={managerStyles.eyebrow}>SPECIAL REWARD HARVESTED</Text>
						<Text style={managerStyles.title}>{specialReward?.title}</Text>
						<Text style={managerStyles.body}>Completed automatically · Streak {specialReward?.streak ?? 0}</Text>
						{specialReward && <RewardList reward={specialReward.reward} special />}
						<CuePressable cue="reward" style={managerStyles.button} onPress={() => useProductivityStore.getState().goals.dismissSpecialRewardNotification()}><Text style={managerStyles.buttonText}>Collect</Text></CuePressable>
					</View>
				</View>
			</Modal>
			<Modal visible={unlockStoresHydrated && !lockedIn && !focusing && !lifecycleCopy && !specialReward && Boolean(harvestReward) && !log} transparent animationType="fade" onRequestClose={() => useProductivityStore.getState().goals.dismissHarvestRewardNotification()}>
				<View style={managerStyles.scrim}>
					<Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => useProductivityStore.getState().goals.dismissHarvestRewardNotification()} />
					<View style={managerStyles.card}>
						<Text style={managerStyles.eyebrow}>GOAL REWARDS HARVESTED</Text>
						<Text style={managerStyles.title}>{harvestReward?.title}</Text>
						<Text style={managerStyles.body}>Your end-of-day Auto-Harvest completed while you were away.</Text>
						{harvestReward && <RewardList reward={harvestReward.reward} />}
						<CuePressable cue="reward" style={managerStyles.button} onPress={() => useProductivityStore.getState().goals.dismissHarvestRewardNotification()}><Text style={managerStyles.buttonText}>Collect</Text></CuePressable>
					</View>
				</View>
			</Modal>
		</>
	);
}

function SurveyRewardToast({ notification, title }: { notification: SpecialRewardNotification; title: string }) {
	const [section] = useSegments();
	const insets = useSafeAreaInsets();
	const { id, reward, streak } = notification;
	// Wait until the full-screen survey has closed before starting the timer.
	const visible = section === '(_tabs)';
	useEffect(() => {
		if (!visible) return;
		const timeout = setTimeout(() => {
			const goals = useProductivityStore.getState().goals;
			if (goals.specialRewardNotifications[0]?.id === id) goals.dismissSpecialRewardNotification();
		}, 3500);
		return () => clearTimeout(timeout);
	}, [id, visible]);
	if (!visible) return null;
	return (
		<View pointerEvents="none" accessible accessibilityLiveRegion="polite" style={[managerStyles.toast, { top: insets.top + 8 }]}>
			<ShellIcon name="check" color={dragonTheme.colors.green} size={21} />
			<View style={{ flexShrink: 1 }}>
				<Text style={managerStyles.toastTitle}>{title}{streak > 1 ? ` · ${streak}-day streak` : ''}</Text>
				<Text style={managerStyles.toastDetail}>+{formatDecimal(reward.darkEnergy)} Dark Energy · +{formatDecimal(reward.shards)} {reward.shards === '1' ? 'Shard' : 'Shards'}</Text>
			</View>
		</View>
	);
}

const rewardRows = [
	['xp', 'spark', 'Goal Power XP'],
	['darkEnergy', 'darkEnergy', 'Dark Energy'],
	['shards', 'shard', 'Crimson Shards'],
	['quarks', 'quarks', 'Quarks'],
	['furyReduction', 'fire', 'Fury'],
] as const;

function RewardList({ reward, special = false }: { reward: GoalReward; special?: boolean }) {
	return (
		<View style={managerStyles.rewards}>
			{rewardRows.map(([id, icon, label]) => {
				if (reward[id] === '0' || (special && (id === 'quarks' || id === 'furyReduction'))) return null;
				return (
					<View key={id} style={managerStyles.rewardRow}>
						<ShellIcon name={icon} color={dragonTheme.colors.gold} size={18} />
						<Text style={managerStyles.reward}>{id === 'furyReduction' ? '−' : '+'}{formatDecimal(reward[id])} {label}</Text>
					</View>
				);
			})}
		</View>
	);
}

const managerStyles = StyleSheet.create({
	reportHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
	toast: { position: 'absolute', alignSelf: 'center', zIndex: 100, elevation: 8, maxWidth: '92%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 16, borderRadius: dragonTheme.radius.medium, borderWidth: 1, borderColor: dragonTheme.colors.lineStrong, backgroundColor: dragonTheme.colors.surfaceRaised },
	toastTitle: { color: dragonTheme.colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	toastDetail: { color: dragonTheme.colors.gold, fontFamily: appFonts.medium, fontSize: 12 },
	scrim: { flex: 1, backgroundColor: '#050308E8', justifyContent: 'center', padding: 24 },
	name: { padding: 14, fontSize: 16, color: dragonTheme.colors.ink, borderRadius: 14, backgroundColor: dragonTheme.colors.surfaceRaised },
	card: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: dragonTheme.colors.canvasRaised, borderColor: dragonTheme.colors.gold, borderWidth: 1, borderRadius: 20, padding: 24, gap: 16 },
	deathCard: { borderColor: dragonTheme.colors.crimsonBright },
	lifecycleIcon: { alignSelf: 'center' },
	eyebrow: { color: dragonTheme.colors.gold, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
	title: { color: dragonTheme.colors.ink, fontSize: 24, fontWeight: '800' },
	body: { color: dragonTheme.colors.muted, fontSize: 15, lineHeight: 23 },
	rewards: { gap: 8, paddingVertical: 4 },
	rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	reward: { flexShrink: 1, color: dragonTheme.colors.ink, fontSize: 16, fontWeight: '700' },
	button: { backgroundColor: dragonTheme.colors.crimson, borderRadius: 12, padding: 14, alignItems: 'center' },
	buttonText: { color: dragonTheme.colors.ink, fontWeight: '700' },
});
