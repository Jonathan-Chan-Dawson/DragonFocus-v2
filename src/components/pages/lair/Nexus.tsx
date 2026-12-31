import { NewsBar } from '@/components/app-shell/NewsBar';
import { GatherBurst, ResourceTotal, TapGain, useGatherMotion, useTapReward } from '@/components/ui/TapReward';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { canNameDragon, formatDragonAge, growthStages } from '@/data/world-data/dragon-growth';
import { DragonDetails } from './DragonDetails';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { focusTime } from '@/components/pages/earth/living/week';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, ProgressBar, SectionTitle } from '@/components/ui/DragonUI';
import { displayFuryStage } from '@/components/ui/fury-display';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { DRAGON_CLICKERS } from '@/data/production-data';
import { worldMilestone } from '@/data/world-data/milestones';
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

const { colors, radius, space } = dragonTheme;
const glows = { classic: '#FF7858', ember: '#FFB959', astral: '#AD9BFF' };
const Backdrop = memo(Scenery);
const Sprite = memo(DragonSprite);
const shade = `linear-gradient(180deg, ${colors.canvas}F0 0%, ${colors.canvas}00 30%, ${colors.canvas}00 62%, ${colors.canvas}F0 87%, ${colors.canvas} 100%)`;

function DragonStage({ focused, showFury, showAge, milestone, explain, explainFury }: {
	focused: number; showFury: boolean; showAge: boolean; milestone: number; explain: () => void; explainFury: () => void;
}) {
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
	const { animate, pose, progress } = useGatherMotion();
	const { total: reward, gather } = useTapReward(animate);
	const line = useNexusLine(stageId, focused, !!reward);

	return <View style={styles.stage}>
		{!minimal && <Backdrop />}
		<View pointerEvents="none" style={styles.shade} />
		<CuePressable style={styles.identity} accessibilityRole="button" accessibilityLabel={name + ' stage details'} onPress={explain}>
			<View style={[styles.row, { width: '100%' }]}>
				<Text style={[styles.name, { flexShrink: 1 }, name.length > 16 && width < 450 && { fontSize: 20 }]} numberOfLines={2} adjustsFontSizeToFit>{name}</Text>
				<ShellIcon name="info" size={16} color={colors.gold} />
			</View>
			{canNameDragon(stageId) && <Text style={styles.meta}>{name === stage.label ? 'Name your dragon' : stage.label}</Text>}
		</CuePressable>
		{showAge && <Growth explain={explain} />}
		<ResourceTotal resource="energy" />
		<CuePressable cue={false} accessibilityRole="button" onPress={() => gather(clickDragon)}
			accessibilityLabel={'Gather Energy from ' + name + '. ' + (line ?? '')}
			accessibilityValue={reward ? { text: '+' + formatDecimal(reward.gain) + ' Energy' } : undefined}
			style={{ alignItems: 'center', width: '100%' }}>
			<View pointerEvents="none" style={[styles.art, { height: size, width: size }]}>
				{!minimal && <View style={[styles.glow, { backgroundColor: glow, boxShadow: '0 0 45px 24px ' + glow }]} />}
				{!reduced && <GatherBurst progress={progress} size={size * .93} color={glow} />}
				<TapGain total={reward} energy />
				<Animated.View renderToHardwareTextureAndroid={!!reward && !reduced} style={pose}>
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
		<View style={styles.progress}>
			{showFury && <Fury explain={explainFury} />}
			<MilestonePreview milestone={milestone} />
		</View>
	</View>;
}

function Growth({ explain }: { explain: () => void }) {
	const id = useWorldStore(state => state.resourceStore.dragon.stage);
	const index = growthStages.findIndex(item => item.id === id);
	const next = growthStages[index + 1];
	const seconds = useWorldStore(state => Math.floor(state.resourceStore.dragon.ageDays * WORLD_CONSTANTS.secondsPerDay + 0.00001));
	const age = seconds / WORLD_CONSTANTS.secondsPerDay;
	const label = 'Age ' + formatDragonAge(age) + (next ? ' / ' + formatDragonAge(next.minimumAgeDays) : ' · Final form');
	return <CuePressable style={[styles.metric, styles.row]} accessibilityRole="button" accessibilityLabel={label + (next ? ' to ' + next.label : '') + '. How dragon growth works'} onPress={explain}>
		<ShellIcon name="hourglass" size={17} color={colors.violet} />
		<View style={{ flex: 1 }}>
			<ProgressBar value={next ? age : 1} max={next ? next.minimumAgeDays : 1} color={colors.violet} label={label} />
		</View>
		<ShellIcon name="info" size={16} color={colors.gold} />
	</CuePressable>;
}

function Fury({ explain }: { explain: () => void }) {
	const fury = useWorldStore(state => state.resourceStore.dragon.fury.toNumber());
	const threshold = useWorldStore(state => state.resourceStore.dragon.furyThreshold.toNumber());
	const mood = useWorldStore(state => displayFuryStage(state.dragonStore.getFuryBand(), state.dragonStore.angerShields));
	return <CuePressable style={[styles.metric, styles.row]} accessibilityRole="button" accessibilityLabel="How Fury works" onPress={explain}>
		<ShellIcon name="fire" size={18} color={colors.crimsonBright} />
		<View style={{ flex: 1 }}>
			<ProgressBar value={fury} max={threshold} color={colors.crimsonBright}
				label={'Fury ' + formatFury(fury) + ' / ' + formatDecimal(threshold) + ' · ' + mood} />
		</View>
		<ShellIcon name="info" size={16} color={colors.gold} />
	</CuePressable>;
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
		<DragonStage explain={explain} explainFury={() => setDetails('fury')} focused={focused}
			showAge={showAge} showFury={unlocked && showFury} milestone={milestone} />
		{details && <DragonDetails kind={details} close={() => setDetails(undefined)} />}
		<CuePressable accessibilityRole="button" accessibilityLabel="Open focus timers" style={styles.focusLink}
			onPress={() => router.navigate('/(_tabs)/earth?tab=focus')}>
			<ShellIcon name="timer" size={18} color={colors.gold} />
			<Text style={styles.hint}>Focus timers</Text>
			<Text style={[styles.meta, { flex: 1, textAlign: 'right', color: colors.muted }]}>{focusTime(focused)} today</Text>
			<ShellIcon name="right" size={16} color={colors.gold} />
		</CuePressable>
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
	stage: { alignItems: 'center', paddingTop: space.md, paddingHorizontal: space.md, paddingBottom: space.md, gap: 6, overflow: 'hidden', backgroundColor: colors.canvasRaised, borderRadius: radius.medium, borderWidth: 1, borderColor: colors.line },
	shade: { ...StyleSheet.absoluteFill, ...(Platform.OS === 'web' ? { backgroundImage: shade } : { experimental_backgroundImage: shade }) },
	identity: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.xs, width: '100%' },
	name: { color: colors.ink, fontFamily: appFonts.display, fontSize: 27, textAlign: 'center' },
	meta: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, textAlign: 'center' },
	art: { alignItems: 'center', justifyContent: 'center' },
	glow: { position: 'absolute', width: '58%', height: '58%', opacity: 0.2, borderRadius: 200 },
	caption: { width: '100%', maxWidth: 480, alignItems: 'center', gap: space.xs, paddingHorizontal: space.sm },
	row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
	quote: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 21, textAlign: 'center' },
	hint: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, flexShrink: 1, textAlign: 'center' },
	metric: { width: '100%', maxWidth: 400, alignSelf: 'center', minHeight: 44, paddingHorizontal: space.md, paddingVertical: space.sm, borderWidth: 1, borderColor: colors.line, borderRadius: radius.medium, backgroundColor: '#100A1BEF' },
	progress: { width: '100%', gap: space.sm, paddingTop: space.sm },
	focusLink: { flexDirection: 'row', gap: 8, alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 8, minHeight: 44 },
});
