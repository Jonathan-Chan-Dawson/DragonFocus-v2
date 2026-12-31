import { formatDragonAge } from '@/data/world-data/dragon-growth';
import { focusTime } from '@/components/pages/earth/living/week';
import { useStatsStore } from '@/store/useStatsStore';
import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon, type ShellIconName } from './ShellIcon';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { formatFury } from '@/components/pages/lair/format-fury';
import { displayFuryStage } from '@/components/ui/fury-display';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { calculateAverageCrimsonHeartCharge, calculateFuryChange } from '@/data/calculations/formula-resources';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { worldMilestone } from '@/data/world-data/milestones';
import { SPELL_SIZES } from '@/data/world-data/spells';
import { useOfflineProgressStore } from '@/store/store-offline-progress/_useOfflineProgressStore';

import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { pomodoroActivity } from '@/store/store-productivity/createPomodoroSlice';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { AppActivity } from '@/types/world.types';
import { formatDecimal } from '@/utils/decimal';
import { memo, useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

export type PanelMode = 'focus' | 'world' | 'population' | 'goals' | 'resources' | 'spells';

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
export function SecondaryPanel({ mode }: { mode: PanelMode }) {
	switch (mode) {
		case 'resources': return <ResourcePanel />;
		case 'population': return <PopulationPanel />;
		case 'goals': return <GoalsPanel />;
		case 'spells': return <SpellsPanel />;
		case 'focus': return <FocusPanel />;
		case 'world': return <WorldPanel />;
	}
}

function ResourcePanel() {
	const { resources, totalAllTime } = useWorldStore(useShallow(state => ({
		resources: state.resourceStore.resources, totalAllTime: state.resourceStore.totalAllTime,
	})));
	const charge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const progression = calculateProgressionPreview(charge);
	const entries = RESOURCE_TILES.filter(tile => tile.id === 'energy' || totalAllTime[tile.id as ResourcePanelId].gt(0)).map(tile => {
			if (tile.id !== 'energy') return { ...tile, value: formatDecimal(resources[tile.id as ResourcePanelId]) };
			const rate = formatDecimal(progression.energyPerTick.times(progression.heartTicksPerSecond));
			return { ...tile, label: 'Production', value: `${rate}/s`, description: `You’re gaining ${rate} Energy per second. ${tile.description}` };
		});
	return <Panel entries={entries} />;
}

function FocusPanel() {
	const total = useStatsStore(state => state.pomodoroSeconds);
	const sessions = useStatsStore(state => state.pomodoroSessions);
	const best = useStatsStore(state => state.longestPomodoroSeconds);
	return <Panel entries={[
		{ id: 'total', label: 'Focus time', value: focusTime(total), icon: 'timer', color: colors.gold, description: 'Time spent focusing across saved sessions. Breaks and pauses are excluded.' },
		{ id: 'sessions', label: 'Sessions', value: formatDecimal(sessions, 0), icon: 'loop', color: colors.blue, description: 'The number of focus sessions you’ve saved.' },
		{ id: 'best', label: 'Longest', value: focusTime(best), icon: 'spark', color: colors.violet, description: 'Your longest saved focus session.' },
	]} />;
}

function GoalsPanel() {
	const goals = useProductivityStore(state => state.goals);
	const surveys = useProductivityStore(state => state.surveys);
	return <Panel entries={[
			{ id: 'habits', label: 'Habits', value: `${goals.incompleteHabits.length}`, icon: 'loop', color: colors.gold, description: 'Complete a habit on schedule to keep its streak.' },
			{ id: 'tasks', label: 'Tasks', value: `${goals.incompleteTasks.length}`, icon: 'tasks', color: colors.blue, description: 'Finish a task once, then collect its reward on Earth.' },
			{ id: 'special', label: 'Surveys', value: [surveys.checkInCompleted, surveys.checkOutCompleted].filter(Boolean).length + '/2', icon: 'spark', color: colors.crimsonBright, description: 'Check in to set a priority. Check out to review it. Both surveys build their own streaks.' },
			{ id: 'streaks', label: 'Streaks', value: `${surveys.checkInStreak} · ${surveys.checkOutStreak}`, icon: 'sun', color: colors.gold, description: `Check-in streak ${surveys.checkInStreak} days · Check-out streak ${surveys.checkOutStreak} days` },
		]} />;
}

function SpellsPanel() {
	const spells = useProductionSpecialStore(state => state.spells.spellInventory);
	const active = useProductionSpecialStore(state => state.spells.activeSpells.length);
	const counts = new Map<number, number>();
	for (const spell of spells) counts.set(spell.size, (counts.get(spell.size) ?? 0) + 1);
	const sizes = SPELL_SIZES.filter(size => counts.has(size.size));
	return <Panel entries={[
		{ id: 'stored', label: 'Stored', value: String(spells.length), icon: 'scrolls', color: colors.gold, description: 'Open the backpack to inspect or cast a spell.' },
		{ id: 'active', label: 'Active', value: String(active), icon: 'spark', color: colors.green, description: 'Casting the same spell at the same size extends its duration.' },
		{ id: 'sizes', label: 'Sizes', value: `${sizes.length}/${SPELL_SIZES.length}`, icon: 'grid', color: colors.violet, description: sizes.map(size => `${size.name} ×${counts.get(size.size)}`).join(' · ') || 'No spells in your backpack.' },
	]} />;
}

function PopulationPanel() {
	const { resources, deaths, hostiles } = useWorldStore(useShallow(state => ({
		resources: state.resourceStore.resources, deaths: state.resourceStore.populationDead, hostiles: state.populationStore,
	})));
	const charge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const progression = calculateProgressionPreview(charge);
	return <Panel entries={[
			{ id: 'population', label: 'Population', value: formatDecimal(resources.population, 3, 'short'), icon: 'people', color: colors.blue, description: 'The number of people alive on Earth. Focus to help them grow.' },
			{ id: 'population-growth', label: 'Per tick', value: `+${formatDecimal(progression.populationPerTick, 1, 'short')}`, icon: 'growth', color: colors.green, description: `${formatDecimal(progression.populationPerTick)} people per tick at ${formatDecimal(progression.heartTicksPerSecond, 3)} ticks per second. High Fury costs lives.` },
			...(hostiles.zombies.gt(0) || hostiles.cyborgs.gt(0) ? [
				{ id: 'threats', label: 'Threats', value: `${formatDecimal(hostiles.zombies)} · ${formatDecimal(hostiles.cyborgs)}`, icon: 'warning', color: colors.crimsonBright, description: 'Zombies and cyborgs threaten the population.' },
			] as const : []),
			{ id: 'deaths', label: 'Deaths', value: formatDecimal(deaths), icon: 'skull', color: colors.muted, description: 'The total population lost to threats and Fury effects during this run.' },
		]} />;
}

function WorldPanel() {
	const { fury, ageDays, angerShields, getFuryBand } = useWorldStore(useShallow(state => ({
		fury: formatFury(state.resourceStore.resources.fury.toNumber()),
		ageDays: state.resourceStore.dragon.ageDays < 1 / 1440 ? '<1m' : formatDragonAge(state.resourceStore.dragon.ageDays).split(' ')[0],
		angerShields: state.dragonStore.angerShields, getFuryBand: state.dragonStore.getFuryBand,
	})));
	const goals = useProductivityStore(state => state.goals);
	const surveys = useProductivityStore(state => state.surveys);
	const heart = useProductionSpecialStore(useShallow(state => ({ charge: state.crimsonHeart.charge, getTargetCharge: state.crimsonHeart.getTargetCharge, getChargeRate: state.crimsonHeart.getChargeRate, getDischargeRate: state.crimsonHeart.getDischargeRate })));
	const offline = useOfflineProgressStore(useShallow(state => ({ offAppSeconds: state.offAppSeconds, allowedAppSeconds: state.allowedAppSeconds, blockedAppSeconds: state.blockedAppSeconds })));
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const configuredActivity = useWorldStore(state => state.optionsStore.activity);
	const furyBand = getFuryBand();
	const furyStage = displayFuryStage(furyBand, angerShields);
	const milestone = useWorldStore(worldMilestone);
	const activity = useProductivityStore(state => pomodoroActivity(state.pomodoro, configuredActivity));
	const activeGoalPressure = Math.max(0, goals.incompleteHabits.length - 20) + Math.max(0, goals.incompleteTasks.length - 20);
	const heartTarget = heart.getTargetCharge(activity);
	const heartRate = heartTarget < heart.charge ? heart.getDischargeRate(activity) : heart.getChargeRate();
	const averageHeart = calculateAverageCrimsonHeartCharge(heart.charge, heartTarget, 3_600, heartRate);
	const estimatedFuryPerHour = gameMode !== 'invincible' ? calculateFuryChange(FURY_RATES[activity], WORLD_CONSTANTS.gameModes.furyMultiplier[gameMode], 3_600, activeGoalPressure, 1).times(Math.max(1, averageHeart)) : undefined;
	const pendingGoals = useMemo(() => {
		const pending = new Set(goals.pendingHarvestIds);
		return goals.completed.filter(goal => pending.has(goal.id)).length +
			goals.specialHabits.filter(goal => goal.status === 'completed' && pending.has(goal.id)).length;
	}, [goals.completed, goals.pendingHarvestIds, goals.specialHabits]);
	const offlineSeconds = offline.offAppSeconds + offline.allowedAppSeconds + offline.blockedAppSeconds;
	return <Panel entries={[
		...(milestone >= 0.25 ? [
			{ id: 'heart', label: 'Heart', value: formatDecimal(heart.charge, 2) + '/s', icon: 'heart', color: colors.crimsonBright, description: 'Focus to charge the Heart. Each tick powers buildings and grows the population.' },
			{ id: 'fury', label: 'Fury', value: fury, icon: 'fire', color: colors.crimsonBright, description: `${furyStage} · ${estimatedFuryPerHour ? formatDecimal(estimatedFuryPerHour) + ' Fury per hour while ' + activityLabel(activity) : 'Paused'}. Shields protect your population.` },
		] as const : []),
		...(milestone >= 0.5 ? [
			{ id: 'streak', label: 'Streak', value: `${surveys.checkInStreak} · ${surveys.checkOutStreak}`, icon: 'loop', color: colors.gold, description: `Survey streaks: ${surveys.checkInStreak} check-in and ${surveys.checkOutStreak} check-out. Complete the daily survey cycle to keep both streaks moving.` },
		] as const : []),
		{ id: 'important', label: 'Age', value: ageDays, icon: 'info', color: colors.violet, description: `Dragon age determines growth. Current activity: ${activityLabel(activity)}. Stored offline time: ${durationLabel(offlineSeconds)}. ${pendingGoals} completed goal${pendingGoals === 1 ? '' : 's'} waiting to be harvested.` },
	]} />;
}

function Panel({ entries }: { entries: PanelEntry[] }) {
	const panelLayout = useAppStore(state => state.secondaryPanelLayout);
	const [selectedId, setSelectedId] = useState<string>();
	const { width, fontScale } = useWindowDimensions();
	const narrow = width < 360 * fontScale;
	const compact = entries.length === 3 || (entries.length === 4 && entries.every(item => item.label.length <= 8));
	const vertical = panelLayout === 'vertical' || (compact && narrow);
	const selectedEntry = entries.find(entry => entry.id === selectedId);
	const toggle = useCallback((id: string) => setSelectedId(current => current === id ? undefined : id), []);

	return (
		<View style={styles.panel}>
			<View style={styles.entryContent}>
				{entries.map(entry => <PanelItem key={entry.id} {...entry} selected={selectedId === entry.id} vertical={vertical} compact={compact} toggle={toggle} />)}
			</View>
			{selectedEntry ? <PanelDescription entry={selectedEntry} /> : null}
		</View>
	);
}

const PanelItem = memo(function PanelItem({ selected, vertical, compact, toggle, ...entry }: PanelEntry & {
	selected: boolean; vertical: boolean; compact: boolean; toggle: (id: string) => void;
}) {
	return (
		<CuePressable accessibilityRole="button" accessibilityLabel={`${entry.label}, ${entry.value ?? ''}`} accessibilityState={{ expanded: selected }} onPress={() => toggle(entry.id)} style={({ pressed }) => [styles.panelItem, compact && styles.compact, vertical && styles.panelItemColumn, compact && vertical && styles.compactColumn, selected && { borderColor: entry.color }, (pressed || selected) && styles.pressed]}>
			<ShellIcon name={entry.icon} color={entry.color} size={compact ? 14 : 16} />
			<View style={[styles.panelCopy, vertical && styles.panelCopyColumn]}>
			<Text numberOfLines={2} adjustsFontSizeToFit style={[styles.panelLabel, vertical && styles.centered]}>{entry.label}</Text>
			<Text numberOfLines={1} adjustsFontSizeToFit style={[styles.panelValue, vertical && styles.centered, { color: entry.color }]}>{entry.value ?? ''}</Text>
			</View>
		</CuePressable>
	);
});

function PanelDescription({ entry }: { entry: PanelEntry }) {
	return (
		<Animated.View entering={FadeInDown.duration(180)} style={styles.description}>
			<Text style={[styles.descriptionTitle, { color: entry.color }]}>{entry.label}  ·  {entry.value}</Text>
			<Text style={styles.descriptionText}>{entry.description}</Text>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	panel: { width: '100%' },
	entryContent: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
	panelItem: { flexGrow: 1, flexBasis: 103, minHeight: 51, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, paddingHorizontal: 3, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
	compact: { flexBasis: 72 },
	compactColumn: { flexBasis: 62 },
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
