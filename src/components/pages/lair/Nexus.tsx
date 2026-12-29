import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { focusTime } from '@/components/pages/earth/living/week';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { DRAGON_CLICKERS } from '@/data/production-data';
import { MILESTONES, worldMilestone } from '@/data/world-data/milestones';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { formatDecimal } from '@/utils/decimal';
import { ClickerList } from './ClickerList';
import { DragonInsight } from './companion/DragonInsight';
import { NightShift, RoostMemories } from './companion/Roost';
import { useNexusLine } from './companion/useCompanion';
import { MilestonePreview } from './MilestonePreview';
import { LairDetails } from './LairDetails';

const { colors, radius } = dragonTheme;
const glows = { classic: '#FF7858', ember: '#FFB959', astral: '#AD9BFF' };

function DragonStage({ focused, unlocked }: { focused: number; unlocked: boolean }) {
	const { height, width } = useWindowDimensions();
	const minimal = useAppStore(state => state.noSpritesMode);
	const cosmetic = useAppStore(state => state.dragonCosmetic);
	const size = minimal ? 112 : Math.min(width - 74, 292, Math.max(192, height * 0.30));
	const glow = glows[cosmetic];
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const showFury = useWorldStore(state => state.optionsStore.nexusSettings.showFury) && unlocked;
	const energy = useWorldStore(state => state.resourceStore.resources.energy);
	const worldDragon = useWorldStore(state => state.dragonStore);
	const scientific = useAppStore(state => state.numberFormat === 'scientific');
	const stage = WORLD_CONSTANTS.dragonStages.find(item => item.id === dragon.stage) ?? WORLD_CONSTANTS.dragonStages[0];
	const reduced = useReducedMotion();
	const tap = useSharedValue(1);
	const pulse = useSharedValue(1);
	const pose = useAnimatedStyle(() => ({ transform: [{ scale: tap.get() }] }));
	const ring = useAnimatedStyle(() => ({ opacity: 1 - pulse.get(), transform: [{ scale: 0.65 + pulse.get() * 0.65 }] }));
	const [reward, setReward] = useState<ReturnType<typeof worldDragon.clickDragon>>();
	const line = useNexusLine(dragon.stage, focused, !!reward);
	useEffect(() => {
		if (!reward) return;
		const timer = setTimeout(() => setReward(undefined), 2000);
		return () => clearTimeout(timer);
	}, [reward]);

	function gather() {
		const result = worldDragon.clickDragon();
		if (!result) return false;
		setReward(result);
		if (!reduced) {
			tap.set(withSequence(withTiming(0.94, { duration: 70 }), withSpring(1, { damping: 10, stiffness: 260 })));
			pulse.set(0);
			pulse.set(withTiming(1, { duration: 580 }));
		}
	}

	return <CuePressable cue="gather" accessibilityRole="button" onPress={gather}
		accessibilityLabel={'Gather Energy from ' + dragon.name + ', ' + stage.label + '. ' + (line ?? '')}
		accessibilityValue={{ text: formatDecimal(energy) + ' Energy' }}
		style={styles.stage}>
		{!minimal && <Scenery />}
		<View pointerEvents="none" style={styles.energy}>
			<ShellIcon name="energy" size={23} color={colors.gold} />
			<Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{formatDecimal(energy, 2, scientific ? 'scientific' : 'long')} Energy</Text>
		</View>
		<View pointerEvents="none" style={[styles.art, { height: size, width: size }]}>
			{!minimal && <>
				<View style={[styles.glow, { backgroundColor: glow, boxShadow: '0 0 45px 24px ' + glow }]} />
				<Animated.View style={[styles.ring, { borderColor: glow }, ring]} />
			</>}
			<Animated.View style={pose}>
				{minimal ? <ShellIcon name="lair" size={88} color={colors.gold} /> : <DragonSprite stage={dragon.stage} size={size} />}
			</Animated.View>
		</View>
		<View pointerEvents="none" style={styles.caption}>
			<View style={styles.row}>
				<Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{dragon.name}’s Roost</Text>
				<Text style={styles.meta}>{stage.label}</Text>
			</View>
			{line && <Text style={styles.quote}>“{line}”</Text>}
			<View style={styles.row}>
				<ShellIcon name={reward ? 'energy' : 'tap'} size={15} color={colors.gold} />
				<Text accessibilityLiveRegion="polite" style={styles.hint}>
					{reward ? '+' + formatDecimal(reward.energy) + ' Energy' + (showFury ? '   ·   +' + formatDecimal(reward.fury, 3) + ' Fury' : '') : 'Tap to gather Energy'}
				</Text>
			</View>
		</View>
	</CuePressable>;
}

export function Nexus() {
	const focused = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	const target = [30, 900, 1800, 2700, 3600].find(seconds => seconds > focused);
	const { showFury, showAge } = useWorldStore(state => state.optionsStore.nexusSettings);
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const spawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const band = useWorldStore(state => state.dragonStore.getFuryBand());
	const charge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const total = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const milestone = useWorldStore(worldMilestone);
	const unlocked = milestone >= 0.25;
	const next = MILESTONES.find(candidate => candidate.id > milestone);
	const stage = WORLD_CONSTANTS.dragonStages.find(item => item.id === dragon.stage) ?? WORLD_CONSTANTS.dragonStages[0];
	const nextStage = WORLD_CONSTANTS.dragonStages.find(item => item.minimumAgeDays > dragon.ageDays);
	const minutesLeft = nextStage ? Math.ceil((nextStage.minimumAgeDays - dragon.ageDays) * 1440) : 0;
	const timeLeft = minutesLeft < 60 ? minutesLeft + ' min' : minutesLeft < 1440 ? Math.ceil(minutesLeft / 60) + ' hr' : Math.ceil(minutesLeft / 1440) + ' days';
	const { energyPerTick, energyBlocked } = calculateProgressionPreview(charge);
	const status = energyBlocked ? 'Production paused' : charge <= 0 ? 'Heart at rest' : formatDecimal(energyPerTick.times(charge)) + ' Energy/s';

	return <>
		<View style={styles.frame}>
			<DragonStage focused={focused} unlocked={unlocked} />
			<LairDetails icon={unlocked ? 'heart' : 'spark'} label={unlocked ? status : 'Nexus'} summary={unlocked && showFury ? formatDecimal(dragon.fury, 1) + ' Fury · ' + band : focusTime(focused) + ' today'}>
				{showAge && nextStage && <ProgressBar value={dragon.ageDays - stage.minimumAgeDays} max={nextStage.minimumAgeDays - stage.minimumAgeDays} color={colors.violet} label={nextStage.label + ' in ' + timeLeft} />}
				{unlocked && <Text style={uiStyles.body}>{formatDecimal(energyPerTick)} Energy per tick · {formatDecimal(charge, 3)} ticks/s</Text>}
				<Text style={uiStyles.muted}>{unlocked ? 'Focus charges the Crimson Heart. Each beat powers your buildings.' : 'The government asked you to raise a dragon to power Earth. Nobody will say what opened the Nexus.'}</Text>
				<DragonInsight />
				{unlocked && <MilestonePreview next={next} energy={total} />}
			</LairDetails>
			<RoostMemories />
			{spawned && milestone >= 0.75 && <NightShift milestone={milestone} />}
		</View>
		{unlocked ? <>
			<SectionTitle title="Dragon upgrades" detail="Tap upgrades survive resets." />
			<ClickerList items={DRAGON_CLICKERS} />
		</> : <Card>
			<MilestonePreview next={next} energy={total} />
			<Text style={uiStyles.muted}>Tap your dragon or save a focus session. Each full minute earns 10 Energy toward your first 50.</Text>
		</Card>}
		<Card>
			<SectionTitle title="Today’s focus" detail={target ? focusTime(focused) + ' saved · Next ritual at ' + focusTime(target) : 'All five rituals complete today.'} />
			{target && <ProgressBar value={focused} max={target} color={colors.gold} />}
			<ActionButton tone="secondary" label="Plan a session" onPress={() => router.navigate('/(_tabs)/earth?tab=focus')} />
		</Card>
	</>;
}

const styles = StyleSheet.create({
	frame: { backgroundColor: colors.surface, borderRadius: radius.large, borderColor: colors.line, borderWidth: 1, overflow: 'hidden' },
	stage: { alignItems: 'center', paddingTop: 13, paddingHorizontal: 12, paddingBottom: 10, overflow: 'hidden' },
	energy: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 30, paddingHorizontal: 16, paddingVertical: 3, backgroundColor: '#130D20E8', borderColor: '#FFCA7555', borderWidth: 1, maxWidth: '100%' },
	amount: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 25, flexShrink: 1 },
	art: { alignItems: 'center', justifyContent: 'center' },
	glow: { position: 'absolute', width: '58%', height: '58%', opacity: 0.2, borderRadius: 200 },
	ring: { position: 'absolute', width: '100%', height: '100%', borderRadius: 200, borderWidth: 2 },
	caption: { width: '100%', maxWidth: 480, alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.medium, backgroundColor: '#15121DEF', borderWidth: 1, borderColor: '#FFD29642' },
	row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
	name: { color: colors.ink, fontFamily: appFonts.display, fontSize: 23, flexShrink: 1 },
	meta: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, maxWidth: '50%' },
	quote: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 20, textAlign: 'center' },
	hint: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, flexShrink: 1, textAlign: 'center' },
});
