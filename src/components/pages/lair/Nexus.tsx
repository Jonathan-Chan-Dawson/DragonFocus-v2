import { NewsBar } from '@/components/app-shell/NewsBar';
import { ResourceTotal, TapGain, useTapReward } from '@/components/ui/TapReward';
import { router } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { canNameDragon, growthStages } from '@/data/world-data/dragon-growth';
import { DragonDetails } from './DragonDetails';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { focusTime } from '@/components/pages/earth/living/week';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, ProgressBar, SectionTitle } from '@/components/ui/DragonUI';
import { displayFuryStage } from '@/components/ui/fury-display';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { DRAGON_CLICKERS } from '@/data/production-data';
import { MILESTONES, worldMilestone } from '@/data/world-data/milestones';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { formatDecimal } from '@/utils/decimal';
import { ClickerList } from './ClickerList';
import { formatFury } from './format-fury';
import { DragonInsight } from './companion/DragonInsight';
import { NightShift, RoostMemories } from './companion/Roost';
import { useNexusLine } from './companion/useCompanion';
import { MilestonePreview } from './MilestonePreview';

const { colors, space } = dragonTheme;
const glows = { classic: '#FF7858', ember: '#FFB959', astral: '#AD9BFF' };
const Backdrop = memo(Scenery);
const Sprite = memo(DragonSprite);
const shade = `linear-gradient(180deg, ${colors.canvas}F0 0%, ${colors.canvas}00 30%, ${colors.canvas}00 62%, ${colors.canvas}F0 87%, ${colors.canvas} 100%)`;

function DragonStage({ focused, showFury, explain }: { focused: number; showFury: boolean; explain: () => void }) {
	const { height, width } = useWindowDimensions();
	const minimal = useAppStore(state => state.noSpritesMode);
	const cosmetic = useAppStore(state => state.dragonCosmetic);
	const size = minimal ? 112 : Math.max(1, Math.min(width - 32, 360, Math.max(208, height * 0.34)));
	const glow = glows[cosmetic];
	const savedName = useWorldStore(state => state.resourceStore.dragon.name);
	const stageId = useWorldStore(state => state.resourceStore.dragon.stage);
	const clickDragon = useWorldStore(state => state.dragonStore.clickDragon);
	const stage = WORLD_CONSTANTS.dragonStages.find(item => item.id === stageId) ?? WORLD_CONSTANTS.dragonStages[0];
	const name = canNameDragon(stageId) && savedName !== WORLD_CONSTANTS.dragon.defaultName ? savedName : stage.label;
	const reduced = useReducedMotion();
	const tap = useSharedValue(1);
	const pulse = useSharedValue(1);
	const pose = useAnimatedStyle(() => ({ transform: [{ scale: tap.get() }] }));
	const ring = useAnimatedStyle(() => ({ opacity: 1 - pulse.get(), transform: [{ scale: 0.65 + pulse.get() * 0.65 }] }));
	const animate = useCallback(() => {
		if (!reduced) {
			tap.set(withSequence(withTiming(0.94, { duration: 70 }), withSpring(1, { damping: 10, stiffness: 260 })));
			pulse.set(0);
			pulse.set(withTiming(1, { duration: 580 }));
		}
	}, [pulse, reduced, tap]);
	const { total: reward, gather } = useTapReward(animate);
	const line = useNexusLine(stageId, focused, !!reward);

	return <View style={styles.stage}>
		{!minimal && <Backdrop />}
		<View pointerEvents="none" style={styles.shade} />
		<CuePressable style={styles.identity} accessibilityRole="button" accessibilityLabel={stage.label + ' stage details'} onPress={explain}>
			<View style={[styles.row, { width: '100%' }]}>
				<Text style={[styles.name, { flexShrink: 1 }, name.length > 16 && width < 450 && { fontSize: 20 }]} numberOfLines={2} adjustsFontSizeToFit>{name}</Text>
				<ShellIcon name="info" size={16} color={colors.gold} />
			</View>
			{canNameDragon(stageId) && <Text style={styles.meta}>{name === stage.label ? 'Name your dragon' : stage.label}</Text>}
		</CuePressable>
		<ResourceTotal resource="energy" />
		<CuePressable cue={false} accessibilityRole="button" onPress={() => gather(clickDragon)}
			accessibilityLabel={'Gather Energy from ' + name + '. ' + (line ?? '')}
			accessibilityValue={reward ? { text: '+' + formatDecimal(reward.gain) + ' Energy' } : undefined}
			style={{ alignItems: 'center', width: '100%' }}>
			<View pointerEvents="none" style={[styles.art, { height: size, width: size }]}>
				{!minimal && <>
					<View style={[styles.glow, { backgroundColor: glow, boxShadow: '0 0 45px 24px ' + glow }]} />
					<Animated.View style={[styles.ring, { borderColor: glow }, ring]} />
				</>}
				<TapGain total={reward} energy />
				<Animated.View style={pose}>
					{minimal ? <ShellIcon name="lair" size={88} color={colors.gold} /> : <Sprite stage={stageId} size={size} />}
				</Animated.View>
			</View>
			<View pointerEvents="none" style={styles.caption}>
				{line && <Text style={styles.quote}>“{line}”</Text>}
				<View style={styles.row}>
					<ShellIcon name={reward && showFury ? 'energy' : 'tap'} size={15} color={colors.gold} />
					<Text accessibilityLiveRegion="polite" style={styles.hint}>
						{reward && showFury ? '+' + formatFury(reward.fury.toNumber()) + ' Fury' : 'Tap to gather Energy'}
					</Text>
				</View>
			</View>
		</CuePressable>
	</View>;
}

function Growth({ explain }: { explain: () => void }) {
	const id = useWorldStore(state => state.resourceStore.dragon.stage);
	const index = growthStages.findIndex(item => item.id === id);
	const next = growthStages[index + 1];
	const percent = useWorldStore(state => {
		if (!next) return 100;
		const energy = state.resourceStore.totalAllTime.energy;
		if (!index) return energy.toNumber() * 100 / next.energy.toNumber();
		const start = growthStages[index].energy;
		if (energy.lte(start)) return 0;
		return Math.floor(1000 * (energy.log10() - start.log10()) / (next.energy.log10() - start.log10())) / 10;
	});
	if (!next) return null;
	return <CuePressable style={styles.metric} accessibilityRole="button" accessibilityLabel="How dragon growth works" onPress={explain}>
		<ProgressBar value={percent} max={100} color={colors.violet}
			label={next.label + ' at ' + formatDecimal(next.energy) + ' Energy'} />
	</CuePressable>;
}

function Fury({ explain }: { explain: () => void }) {
	const fury = useWorldStore(state => state.resourceStore.dragon.fury.toNumber());
	const threshold = useWorldStore(state => state.resourceStore.dragon.furyThreshold.toNumber());
	const mood = useWorldStore(state => displayFuryStage(state.dragonStore.getFuryBand(), state.dragonStore.angerShields));
	return <CuePressable style={[styles.metric, styles.row]} accessibilityRole="button" accessibilityLabel="How Fury works" onPress={explain}>
		<View style={{ flex: 1 }}>
			<ProgressBar value={fury} max={threshold} color={colors.crimsonBright}
				label={'Fury ' + formatFury(fury) + ' / ' + formatDecimal(threshold) + ' · ' + mood} />
		</View>
		<ShellIcon name="info" size={16} color={colors.gold} />
	</CuePressable>;
}

function Discovery({ milestone }: { milestone: number }) {
	const total = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const next = MILESTONES.find(candidate => candidate.id > milestone);
	return <View style={styles.section}>
		<MilestonePreview next={next} energy={total} />
	</View>;
}

export function Nexus() {
	const [details, setDetails] = useState<'stage' | 'fury'>();
	const explain = () => setDetails('stage');
	const focused = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	const news = useAppStore(state => state.showNewsBar);
	const { showFury, showAge } = useWorldStore(state => state.optionsStore.nexusSettings);
	const spawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const milestone = useWorldStore(worldMilestone);
	const unlocked = milestone >= 0.25;
	const needsPanel = useProductionStore(state => !state.levels['solar-panel'] && !state.producerStore.bestLevels['solar-panel']);
	const panelPrice = useProductionStore(state => needsPanel && unlocked ? state.getCosts('solar-panel').energy?.toString() : undefined);
	const firstPanel = useWorldStore(state => !!panelPrice && state.resourceStore.resources.energy.gte(panelPrice) && state.resourceStore.totalAllTime.energy.lt(1000));
	return <>
		<View style={styles.frame}>
			<DragonStage explain={explain} focused={focused} showFury={unlocked && showFury} />
			{(showAge || unlocked && showFury) && <View style={styles.metrics}>
				{showAge && <Growth explain={explain} />}
				{unlocked && showFury && <Fury explain={() => setDetails('fury')} />}
			</View>}
		</View>
		{details && <DragonDetails kind={details} close={() => setDetails(undefined)} />}
		<CuePressable accessibilityRole="button" accessibilityLabel="Open focus timers" style={styles.focusLink}
			onPress={() => router.navigate('/(_tabs)/earth?tab=focus')}>
			<ShellIcon name="timer" size={18} color={colors.gold} />
			<Text style={styles.hint}>Focus timers</Text>
			<Text style={[styles.meta, { flex: 1, textAlign: 'right', color: colors.muted }]}>{focusTime(focused)} today</Text>
			<ShellIcon name="right" size={16} color={colors.gold} />
		</CuePressable>
		{milestone < MILESTONES[MILESTONES.length - 1].id && <Discovery milestone={milestone} />}
		{firstPanel && <ActionButton tone="secondary" icon="energy" label={'View Solar Panel · ' + formatDecimal(panelPrice ?? 0) + ' Energy'} onPress={() => router.setParams({ tab: 'production', view: 'producers' })} />}
		{unlocked && <>
			<SectionTitle title="Dragon upgrades" />
			<ClickerList items={DRAGON_CLICKERS} />
		</>}
		{news && <NewsBar milestone={milestone} />}
		<DragonInsight />
		<RoostMemories />
		{spawned && milestone >= 0.75 && <NightShift milestone={milestone} />}
	</>;
}

const styles = StyleSheet.create({
	frame: { marginHorizontal: -space.md, backgroundColor: colors.canvas },
	stage: { alignItems: 'center', paddingTop: space.md, paddingHorizontal: space.md, paddingBottom: space.sm, overflow: 'hidden' },
	shade: { ...StyleSheet.absoluteFill, ...(Platform.OS === 'web' ? { backgroundImage: shade } : { experimental_backgroundImage: shade }) },
	identity: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.xs, width: '100%' },
	name: { color: colors.ink, fontFamily: appFonts.display, fontSize: 27, textAlign: 'center' },
	meta: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, textAlign: 'center' },
	art: { alignItems: 'center', justifyContent: 'center' },
	glow: { position: 'absolute', width: '58%', height: '58%', opacity: 0.2, borderRadius: 200 },
	ring: { position: 'absolute', width: '100%', height: '100%', borderRadius: 200, borderWidth: 2 },
	caption: { width: '100%', maxWidth: 480, alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm },
	row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
	quote: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 21, textAlign: 'center' },
	hint: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, flexShrink: 1, textAlign: 'center' },
	metrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md },
	metric: { minHeight: 44, justifyContent: 'center', flexGrow: 1, flexBasis: 144 },
	focusLink: { flexDirection: 'row', gap: 8, alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 8, minHeight: 44 },
	section: { gap: space.sm, paddingVertical: space.sm },
});
