import { ShellIcon } from './ShellIcon';
import type { GoalReward } from '@/types/goals.types';
import { CuePressable } from '@/components/ui/CuePressable';
import { DragonSprite } from '@/components/ui/Scenery';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';
import { useOnlineProgressStore } from '@/store/store-online-progress/_useOnlineProgressStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDecimal, setDefaultDecimalFormat } from '@/utils/decimal';
import { GOVERNMENT_LOGS } from '@/data/world-data/government-logs';
import { MILESTONES, milestoneForEnergy, milestoneLabel } from '@/data/world-data/milestones';
import { dragonTheme } from '@/constants/dragon-theme';
import { unlockedPageNoticeIds } from '@/data/world-data/page-unlocks';

const subscribeAppHydration = (notify: () => void) => {
	const stopStart = useAppStore.persist.onHydrate(notify);
	const stopFinish = useAppStore.persist.onFinishHydration(notify);
	return () => { stopStart(); stopFinish(); };
};
const subscribeWorldHydration = (notify: () => void) => {
	const stopStart = useWorldStore.persist.onHydrate(notify);
	const stopFinish = useWorldStore.persist.onFinishHydration(notify);
	return () => { stopStart(); stopFinish(); };
};

function useUnlockStoresHydrated() {
	const appHydrated = useSyncExternalStore(subscribeAppHydration, useAppStore.persist.hasHydrated, () => true);
	const worldHydrated = useSyncExternalStore(subscribeWorldHydration, useWorldStore.persist.hasHydrated, () => true);
	return appHydrated && worldHydrated;
}

/** One global clock owns online progress. Screens never create competing intervals. */
function NewGameManager() {
	const hasEntered = useAppStore(state => state.hasEntered);
	const updateFrequencyHz = useAppStore(state => state.progressUpdateFrequencyHz);
	useEffect(() => {
		if (!hasEntered) return;
		const requestedIntervalMs = 1_000 / updateFrequencyHz;
		let previousCommit = Date.now();
		let nextCommit = previousCommit + requestedIntervalMs;
		let active = AppState.currentState === 'active';
		let frame: number;
		const runFrame = () => {
			const now = Date.now();
			if (active && now >= nextCommit) {
				const seconds = Math.max(0, (now - previousCommit) / 1_000);
				previousCommit = now;
				const intervalsElapsed = Math.max(1, Math.floor((now - nextCommit) / requestedIntervalMs) + 1);
				nextCommit += intervalsElapsed * requestedIntervalMs;
				useWorldStore.getState().optionsStore.processGameModeTimer(new Date(now));
				useOnlineProgressStore.getState().tickWorld(seconds);
			}
			frame = requestAnimationFrame(runFrame);
		};
		frame = requestAnimationFrame(runFrame);
		const subscription = AppState.addEventListener('change', state => {
			active = state === 'active';
			previousCommit = Date.now();
			nextCommit = previousCommit + requestedIntervalMs;
		});
		return () => {
			cancelAnimationFrame(frame);
			subscription.remove();
		};
	}, [hasEntered, updateFrequencyHz]);
	return null;
}

/** AppState transitions delimit one O(1) offline progression calculation. */
function NewOfflineManager() {
	const hasEntered = useAppStore(state => state.hasEntered);
	const stateRef = useRef<AppStateStatus>(AppState.currentState);
	useEffect(() => {
		if (!hasEntered) return;
		useOnlineProgressStore.getState().giveOfflineProgress();
		const subscription = AppState.addEventListener('change', nextState => {
			const previous = stateRef.current;
			stateRef.current = nextState;
			if (previous === 'active' && (nextState === 'background' || nextState === 'inactive')) {
				useOfflineProgressStore.getState().markBackgrounded();
				useWorldStore.getState().optionsStore.setActivity('off-app');
			} else if (nextState === 'active' && previous !== 'active') {
				useOnlineProgressStore.getState().giveOfflineProgress();
				useWorldStore.getState().optionsStore.setActivity('idle');
				useAppStore.getState().markOpened();
			}
		});
		return () => subscription.remove();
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
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const totalEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const milestone = milestoneForEnergy(totalEnergy);
	const unlockStoresHydrated = useUnlockStoresHydrated();
	const specialReward = useProductivityStore(state => state.goals.specialRewardNotifications[0]);
	const harvestReward = useProductivityStore(state => state.goals.harvestRewardNotifications[0]);
	const [companionName, setCompanionName] = useState('');
	const [buriedDeathKey, setBuriedDeathKey] = useState<string>();
	useEffect(() => {
		if (!unlockStoresHydrated || !hasEntered || noticesInitialized) return;
		useAppStore.getState().initializePageUnlockNotices(unlockedPageNoticeIds(milestone, dragonSpawned));
	}, [dragonSpawned, hasEntered, milestone, noticesInitialized, unlockStoresHydrated]);
	useEffect(() => {
		if (!unlockStoresHydrated || !hasEntered) return;
		for (const reached of MILESTONES) {
			if (reached.id > 0 && reached.id <= milestone) useWorldStore.getState().claimMilestone(reached.id);
		}
	}, [hasEntered, milestone, unlockStoresHydrated]);
	const focusing = useProductivityStore(state => state.pomodoro.status !== "idle");
	const pendingLogs = hasEntered ? GOVERNMENT_LOGS.filter(item => !seen.includes(item.id) && milestone >= item.milestone && (!item.requiresDragon || dragonSpawned)) : [];
	const log = pendingLogs[pendingLogs.length - 1];
	const closeReport = () => pendingLogs.forEach(item => useAppStore.getState().dismissGovernmentLog(item.id));
	const deathKey = dragon.lastDeathAt ?? `${dragon.name}-${dragon.ageDays}`;
	const lifecyclePhase = !unlockStoresHydrated || !hasEntered ? undefined
		: !dragonSpawned ? 'spawn'
		: !dragon.isAlive ? buriedDeathKey === deathKey ? 'respawn' : 'bury'
		: undefined;
	const lifecycleCopy = lifecyclePhase === 'spawn' ? {
		eyebrow: 'YOUR COMPANION',
		title: 'A spark in the shell',
		body: 'A heartbeat stirs inside the egg. Give your dragon a name. It will hatch after 25 minutes of active play.',
		button: 'Begin together',
	} : lifecyclePhase === 'bury' ? {
		eyebrow: 'DRAGON FALLEN',
		title: `Bury ${dragon.name}`,
		body: `${dragon.name} fell at age ${dragon.ageDays.toFixed(1)} days${dragon.deathReason ? ` after ${dragon.deathReason === 'fury' ? 'a Supernova' : 'the population collapsed'}` : ''}. Their name lives on in the Dragon Graveyard.`,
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
			useWorldStore.getState().dragonStore.spawnDragon(companionName.trim() || 'Ember');
		}
		else if (lifecyclePhase === 'bury') setBuriedDeathKey(deathKey);
		else if (lifecyclePhase === 'respawn') useWorldStore.getState().dragonStore.reviveDragon();
	};
	return (
		<>
			<NewGameManager />
			<NewOfflineManager />
			<Modal visible={Boolean(lifecycleCopy)} transparent animationType="fade" onRequestClose={() => undefined}>
				<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[managerStyles.scrim, { flex: undefined, flexGrow: 1 }]}>
					<View style={[managerStyles.card, lifecyclePhase !== 'spawn' && managerStyles.deathCard]}>
						{lifecyclePhase === 'spawn' ? <DragonSprite stage="egg" size={132} /> : <View style={managerStyles.lifecycleIcon}><ShellIcon name={lifecyclePhase === 'bury' ? 'skull' : 'spark'} color={dragonTheme.colors.gold} size={44} /></View>}
						<Text style={managerStyles.eyebrow}>{lifecycleCopy?.eyebrow}</Text>
						<Text style={managerStyles.title}>{lifecycleCopy?.title}</Text>
						<Text style={managerStyles.body}>{lifecycleCopy?.body}</Text>
						{lifecyclePhase === "spawn" && <TextInput accessibilityLabel="Dragon name" maxLength={32} autoCapitalize="words" value={companionName} onChangeText={setCompanionName} returnKeyType="done" placeholder="Ember" placeholderTextColor={dragonTheme.colors.muted} style={managerStyles.name} />}
						<CuePressable cue={lifecyclePhase === 'bury' ? 'tap' : false} accessibilityRole="button" style={managerStyles.button} onPress={handleLifecycleAction}>
							<Text style={managerStyles.buttonText}>{lifecycleCopy?.button}</Text>
						</CuePressable>
					</View>
				</ScrollView>
			</Modal>
			<Modal visible={!focusing && !lifecycleCopy && Boolean(log)} transparent animationType="fade" onRequestClose={closeReport}>
				<ScrollView contentContainerStyle={[managerStyles.scrim, { flex: undefined, flexGrow: 1 }]}>
					<View style={managerStyles.card}>
						<Text style={managerStyles.eyebrow}>SECRET LOG · MILESTONE {log ? milestoneLabel(log.milestone) : ''}</Text>
						<Text style={managerStyles.title}>{log?.title}</Text>
						<Text style={managerStyles.body}>{log?.body}</Text>
						{log?.unlock && <Text style={managerStyles.hint}>{log.unlock}</Text>}
						{pendingLogs.length > 1 && <Text style={managerStyles.body}>{pendingLogs.length} new files saved. {milestone >= 1 ? 'Read them in the Scrolls.' : 'The Scrolls open at Milestone 1.'}</Text>}
						<CuePressable accessibilityRole="button" style={managerStyles.button} onPress={closeReport}>
							<Text style={managerStyles.buttonText}>Continue</Text>
						</CuePressable>
					</View>
				</ScrollView>
			</Modal>
			<Modal visible={!focusing && !lifecycleCopy && Boolean(specialReward) && !log} transparent animationType="fade" onRequestClose={() => useProductivityStore.getState().goals.dismissSpecialRewardNotification()}>
				<View style={managerStyles.scrim}>
					<View style={managerStyles.card}>
						<Text style={managerStyles.eyebrow}>SPECIAL REWARD HARVESTED</Text>
						<Text style={managerStyles.title}>{specialReward?.title}</Text>
						<Text style={managerStyles.body}>Completed automatically · Streak {specialReward?.streak ?? 0}</Text>
						{specialReward && <RewardList reward={specialReward.reward} special />}
						<CuePressable cue="reward" style={managerStyles.button} onPress={() => useProductivityStore.getState().goals.dismissSpecialRewardNotification()}><Text style={managerStyles.buttonText}>Collect</Text></CuePressable>
					</View>
				</View>
			</Modal>
			<Modal visible={!focusing && !lifecycleCopy && !specialReward && Boolean(harvestReward) && !log} transparent animationType="fade" onRequestClose={() => useProductivityStore.getState().goals.dismissHarvestRewardNotification()}>
				<View style={managerStyles.scrim}>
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
	scrim: { flex: 1, backgroundColor: '#050308E8', justifyContent: 'center', padding: 24 },
	name: { padding: 14, fontSize: 16, color: dragonTheme.colors.ink, borderRadius: 14, backgroundColor: dragonTheme.colors.surfaceRaised },
	card: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: dragonTheme.colors.canvasRaised, borderColor: dragonTheme.colors.gold, borderWidth: 1, borderRadius: 20, padding: 24, gap: 16 },
	deathCard: { borderColor: dragonTheme.colors.crimsonBright },
	lifecycleIcon: { alignSelf: 'center' },
	eyebrow: { color: dragonTheme.colors.gold, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
	title: { color: dragonTheme.colors.ink, fontSize: 24, fontWeight: '800' },
	hint: { color: dragonTheme.colors.gold, fontSize: 14, lineHeight: 21 },
	body: { color: dragonTheme.colors.muted, fontSize: 15, lineHeight: 23 },
	rewards: { gap: 8, paddingVertical: 4 },
	rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	reward: { flexShrink: 1, color: dragonTheme.colors.ink, fontSize: 16, fontWeight: '700' },
	button: { backgroundColor: dragonTheme.colors.crimson, borderRadius: 12, padding: 14, alignItems: 'center' },
	buttonText: { color: dragonTheme.colors.ink, fontWeight: '700' },
});
