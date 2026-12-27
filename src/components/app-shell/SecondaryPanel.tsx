import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon, type ShellIconName } from './ShellIcon';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { spellSizeIcon } from '@/components/app-shell/spell-icons';
import { PrimaryMetricsPanel } from '@/components/app-shell/PrimaryMetricsPanel';
import { displayFuryStage } from '@/components/ui/fury-display';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { calculateAverageCrimsonHeartCharge, calculateFuryChange } from '@/data/calculations/formula-resources';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { worldMilestone, milestoneLabel } from '@/data/world-data/milestones';
import { SPELL_SIZES } from '@/data/world-data/spells';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';

import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { pomodoroActivity } from '@/store/store-productivity/createPomodoroSlice';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { AppActivity } from '@/types/world.types';
import { formatDecimal } from '@/utils/decimal';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

export type PanelMode = 'world' | 'population' | 'goals' | 'resources' | 'spells';

const { colors, space } = dragonTheme;

type ResourcePanelId = 'energy' | 'darkEnergy' | 'plasma' | 'darkPlasma' | 'anomaly' | 'chaosEnergy' | 'shards' | 'quarks';
type PanelEntry = { id: string; label: string; value?: string; icon: ShellIconName; color: string; description: string };

const RESOURCE_TILES: readonly PanelEntry[] = [
	{ id: 'energy', label: 'Energy', icon: 'energy', color: colors.gold, description: 'Spend Energy on producers, Amplifiers and tap upgrades.' },
	{ id: 'darkEnergy', label: 'Dark Energy', icon: 'darkEnergy', color: colors.violet, description: 'Collect it from goals in Rewards. Spend it on upgrades in the Lair.' },
	{ id: 'plasma', label: 'Plasma', icon: 'plasma', color: colors.crimsonBright, description: 'End a run with Armageddon to earn Plasma for monuments and upgrades.' },
	{ id: 'darkPlasma', label: 'Dark Plasma', icon: 'darkPlasma', color: colors.violet, description: 'Earn it through Transcension. Spend it on evolutions and permanent upgrades.' },
	{ id: 'anomaly', label: 'Anomaly', icon: 'anomaly', color: colors.blue, description: 'Transcension awards Anomalies. Use them to summon Olympians and Titans or unlock refunds.' },
	{ id: 'chaosEnergy', label: 'Chaos Energy', icon: 'chaosEnergy', color: colors.crimsonBright, description: 'Kronos generates Chaos Energy. Your Titans turn it into stronger bonuses.' },
	{ id: 'quarks', label: 'Quarks', icon: 'quarks', color: colors.blue, description: 'Earn Quarks from Quantum Challenges. Spend them on evolution, shrines or trades.' },
];

const FURY_RATES: Record<AppActivity, number> = {
	pomodoro: -1 / 60,
	'pomodoro-break': -0.5 / 60,
	'off-app': 0.5 / 3600,
	'allowed-app': 1 / 3600,
	idle: 1 / 3600,
	'blocked-app': 5 / 3600,
};
const activityLabel = (activity: AppActivity) => activity.replaceAll('-', ' ');
const durationLabel = (seconds: number) => `${(seconds / 3600).toFixed(1)}h`;
const PANEL_COPY: Record<PanelMode, string> = {
	world: 'World overview',
	population: 'Population',
	goals: 'Goals & rituals',
	resources: 'Production',
	spells: 'Spell inventory',
};

export function SecondaryPanel({ mode, configure }: { mode: PanelMode; configure: () => void }) {
	const { resources, totalAllTime, deaths, dragon, hostiles, angerShields, getFuryBand } = useWorldStore(useShallow(state => ({ resources: state.resourceStore.resources, totalAllTime: state.resourceStore.totalAllTime, deaths: state.resourceStore.populationDead, dragon: state.resourceStore.dragon, hostiles: state.populationStore, angerShields: state.dragonStore.angerShields, getFuryBand: state.dragonStore.getFuryBand })));
	const goals = useProductivityStore(state => state.goals);
	const surveys = useProductivityStore(state => state.surveys);
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const spells = useProductionSpecialStore(state => state.spells.spellInventory);
	const heart = useProductionSpecialStore(useShallow(state => ({ charge: state.crimsonHeart.charge, getTargetCharge: state.crimsonHeart.getTargetCharge, getChargeRate: state.crimsonHeart.getChargeRate, getDischargeRate: state.crimsonHeart.getDischargeRate })));
	const offline = useOfflineProgressStore(useShallow(state => ({ offAppSeconds: state.offAppSeconds, allowedAppSeconds: state.allowedAppSeconds, blockedAppSeconds: state.blockedAppSeconds })));
	const panelLayout = useAppStore(state => state.secondaryPanelLayout);
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const configuredActivity = useWorldStore(state => state.optionsStore.activity);
	const furyBand = getFuryBand();
	const furyStage = displayFuryStage(furyBand, angerShields);
	const milestone = useWorldStore(worldMilestone);
	const activity: AppActivity = pomodoroActivity(pomodoro, configuredActivity);
	const activeGoalPressure = Math.max(0, goals.incompleteHabits.length - 20) + Math.max(0, goals.incompleteTasks.length - 20);
	const heartTarget = mode === 'world' ? heart.getTargetCharge(activity) : 0;
	const heartRate = heartTarget < heart.charge ? heart.getDischargeRate(activity) : heart.getChargeRate();
	const averageHeart = mode === 'world' ? calculateAverageCrimsonHeartCharge(heart.charge, heartTarget, 3_600, heartRate) : 0;
	const estimatedFuryPerHour = mode === 'world' && gameMode !== 'invincible' ? calculateFuryChange(FURY_RATES[activity], WORLD_CONSTANTS.gameModes.furyMultiplier[gameMode], 3_600, activeGoalPressure, 1).times(Math.max(1, averageHeart)) : undefined;
	const progression = mode === 'population' || mode === 'resources' ? calculateProgressionPreview(heart.charge) : undefined;
	const pendingGoals = mode === 'world' ? [...goals.completed, ...goals.specialHabits.filter(goal => goal.status === 'completed')].filter(goal => goals.pendingHarvestIds.includes(goal.id)) : [];
	const offlineSeconds = offline.offAppSeconds + offline.allowedAppSeconds + offline.blockedAppSeconds;
	const [selectedId, setSelectedId] = useState<string>();
	const panelCopy = PANEL_COPY[mode];

	const entries: PanelEntry[] = mode === 'resources' ?
		RESOURCE_TILES.filter(tile => tile.id === 'energy' || totalAllTime[tile.id as ResourcePanelId].gt(0)).map(tile => {
			const amount = formatDecimal(resources[tile.id as ResourcePanelId]);
			if (tile.id !== 'energy') return { ...tile, value: amount };
			const rate = formatDecimal(progression!.energyPerTick.times(progression!.heartTicksPerSecond));
			return { ...tile, value: `${amount} · ${rate}/s`, description: `You’re gaining ${rate} Energy per second. ${tile.description}` };
		})
	: mode === 'goals' ?
		[
			{ id: 'habits', label: 'Habits', value: `${goals.incompleteHabits.length}`, icon: 'loop', color: colors.gold, description: 'Complete a habit on schedule to keep its streak.' },
			{ id: 'tasks', label: 'Tasks', value: `${goals.incompleteTasks.length}`, icon: 'tasks', color: colors.blue, description: 'Finish a task once, then collect its reward on Earth.' },
			{ id: 'special', label: 'Dragon Rituals', value: `${goals.specialHabits.filter(goal => goal.status === 'incomplete').length}`, icon: 'spark', color: colors.crimsonBright, description: 'Focus and surveys complete these rituals automatically.' },
			{ id: 'check-in-streak', label: 'Check-In streak', value: `${surveys.checkInStreak}`, icon: 'sun', color: colors.gold, description: 'Consecutive daily check-in cycles completed.' },
			{ id: 'check-out-streak', label: 'Check-Out streak', value: `${surveys.checkOutStreak}`, icon: 'moon', color: colors.violet, description: 'Consecutive daily check-out cycles completed.' },
		]
	: mode === 'spells' ?
		[
			{ id: 'backpack', label: 'Backpack', value: `${spells.length}`, icon: 'backpack', color: colors.gold, description: 'Your current spell inventory. Open the backpack in the Effects panel to inspect or activate spells.' },
			...SPELL_SIZES.map(size => ({ id: `spell-${size.size}`, label: size.name, value: `${spells.filter(spell => spell.size === size.size).length}`, icon: spellSizeIcon(size.size), color: colors.violet, description: `${size.name} spells have a ×${size.multiplier} base effect and can be combined through the Convertor when their recipe allows it.` })),
		]
	: mode === 'population' ?
		[
			{ id: 'population', label: 'Population', value: formatDecimal(resources.population), icon: 'people', color: colors.blue, description: 'The number of people alive on Earth. Focus to help them grow.' },
			{ id: 'population-growth', label: 'Growth', value: `+${formatDecimal(progression!.populationPerTick)} / tick`, icon: 'growth', color: colors.green, description: `${formatDecimal(progression!.populationPerTick)} people per tick at ${formatDecimal(progression!.heartTicksPerSecond, 3)} ticks per second. High Fury costs lives.` },
			{ id: 'threats', label: 'Threats', value: `${formatDecimal(hostiles.zombies)} · ${formatDecimal(hostiles.cyborgs)}`, icon: 'warning', color: colors.crimsonBright, description: 'Zombies and cyborgs are population threats. Their growth and effects change with Fury stages and world modifiers.' },
			{ id: 'deaths', label: 'Deaths', value: formatDecimal(deaths), icon: 'skull', color: colors.muted, description: 'The total population lost to threats and Fury effects during this run.' },
		]
	: [
			...(milestone >= 0.25 ? [
				{ id: 'milestone', label: 'Milestone', value: milestoneLabel(milestone), icon: 'trophy', color: colors.gold, description: 'Lifetime Energy unlocks new features and Shards. Spending it won’t set you back.' },
				{ id: 'fury', label: 'Fury Trend', value: estimatedFuryPerHour ? `${estimatedFuryPerHour.gte(0) ? '+' : ''}${formatDecimal(estimatedFuryPerHour)} / hr` : 'Paused', icon: 'fire', color: colors.crimsonBright, description: `The dragon is currently ${furyStage}. This estimate assumes ${activityLabel(activity)} and factors in Heart speed, game mode and active goals.` },
			] as const : []),
			...(milestone >= 0.5 ? [
				{ id: 'streak', label: 'Streak', value: `${surveys.checkInStreak} · ${surveys.checkOutStreak}`, icon: 'loop', color: colors.gold, description: `Survey streaks: ${surveys.checkInStreak} check-in and ${surveys.checkOutStreak} check-out. Complete the daily survey cycle to keep both streaks moving.` },
			] as const : []),
				{ id: 'important', label: 'World Status', value: `${dragon.ageDays.toFixed(1)}d · ${durationLabel(offlineSeconds)}`, icon: 'info', color: colors.violet, description: `Current activity: ${activityLabel(activity)}. Stored offline time: ${durationLabel(offlineSeconds)}. ${pendingGoals.length} completed goal${pendingGoals.length === 1 ? '' : 's'} waiting to be harvested.` },
	];
	const selectedEntry = entries.find(entry => entry.id === selectedId);

	return (
		<View style={styles.panel}>
			<CuePressable accessibilityRole="button" accessibilityLabel="Configure information panel" onPress={configure}
				style={({ pressed }) => [styles.heading, pressed && styles.pressed]}>
				<Text style={styles.headingTitle}>{panelCopy}</Text>
				<View style={styles.configure}><Text style={styles.change}>Switch panel</Text><ShellIcon name="sliders" color={colors.gold} size={17} /></View>
			</CuePressable>
			<View style={styles.entryContent}>
				{entries.map(entry => <PanelItem key={entry.id} entry={entry} selected={selectedId === entry.id} vertical={panelLayout === 'vertical'} compact={mode === 'goals' || mode === 'spells'} onPress={() => setSelectedId(current => current === entry.id ? undefined : entry.id)} />)}
			</View>
			{selectedEntry ? <PanelDescription entry={selectedEntry} /> : null}
			<PrimaryMetricsPanel />
		</View>
	);
}

function PanelItem({ entry, selected, vertical = false, compact = false, onPress }: { entry: PanelEntry; selected: boolean; vertical?: boolean; compact?: boolean; onPress: () => void }) {
	return (
		<CuePressable accessibilityRole="button" accessibilityLabel={`${entry.label}, ${entry.value ?? ''}`} accessibilityState={{ expanded: selected }} onPress={onPress} style={({ pressed }) => [styles.panelItem, compact && styles.compact, vertical && styles.panelItemColumn, selected && { borderColor: entry.color }, (pressed || selected) && styles.pressed]}>
			<ShellIcon name={entry.icon} color={entry.color} size={18} />
			<View style={[styles.panelCopy, vertical && styles.panelCopyColumn]}>
			<Text numberOfLines={2} adjustsFontSizeToFit style={[styles.panelLabel, vertical && styles.centered]}>{entry.label}</Text>
			<Text numberOfLines={1} adjustsFontSizeToFit style={[styles.panelValue, vertical && styles.centered, { color: entry.color }]}>{entry.value ?? ''}</Text>
			</View>
		</CuePressable>
	);
}

function PanelDescription({ entry }: { entry: PanelEntry }) {
	return (
		<Animated.View entering={FadeInDown.duration(180)} style={styles.description}>
			<Text style={[styles.descriptionTitle, { color: entry.color }]}>{entry.label}  ·  {entry.value}</Text>
			<Text style={styles.descriptionText}>{entry.description}</Text>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	panel: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: space.md, paddingBottom: space.sm, gap: 6 },
	heading: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
	headingTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 15, flexShrink: 1 },
	configure: { flexDirection: 'row', gap: 7, alignItems: 'center' },
	change: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 11 },
	entryContent: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
	panelItem: { flexGrow: 1, flexBasis: 128, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#171121', borderRadius: 12, borderWidth: 1, borderColor: 'transparent' },
	compact: { flexBasis: 98 },
	panelItemColumn: { flexDirection: 'column', justifyContent: 'center', gap: 1 },
	pressed: { backgroundColor: colors.surfaceRaised },
	panelCopy: { flexShrink: 1, gap: 1 },
	panelCopyColumn: { width: '100%', alignItems: 'center' },
	centered: { textAlign: 'center' },
	panelLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11 },
	panelValue: { fontFamily: appFonts.bold, fontSize: 13 },
	description: { paddingVertical: space.sm, paddingHorizontal: space.xs, gap: 3 },
	descriptionTitle: { fontFamily: appFonts.semibold, fontSize: 13 },
	descriptionText: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18 },
});
