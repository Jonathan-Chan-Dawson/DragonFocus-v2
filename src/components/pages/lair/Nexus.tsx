import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeOutUp, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { focusTime } from '@/components/pages/earth/living/week';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { DRAGON_CLICKERS } from '@/data/production-data';
import { MILESTONES, milestoneForEnergy } from '@/data/world-data/milestones';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { formatDecimal } from '@/utils/decimal';
import { ClickerList } from './ClickerList';
import { DragonInsight } from './companion/DragonInsight';
import { useNexusLine } from './companion/useCompanion';
import { MilestonePreview } from './MilestonePreview';
import { styles } from './lair.styles';

const { colors } = dragonTheme;
const COSMETIC_GLOWS = { classic: colors.crimsonSoft, ember: '#7A2D16', astral: '#40276B' } as const;
const feedbackLeft = (x: number, width: number, stageWidth: number) => stageWidth ? Math.max(8, Math.min(x - width / 2, stageWidth - width - 8)) : x - width / 2;
const feedbackTop = (y: number) => Math.max(8, y - 10);

export function Nexus() {
	const focused = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	const target = [30, 900, 1800, 2700, 3600].find(seconds => seconds > focused);
	const showFury = useWorldStore(state => state.optionsStore.nexusSettings.showFury);
	const showAge = useWorldStore(state => state.optionsStore.nexusSettings.showAge);
	const numberFormat = useAppStore(state => state.numberFormat);
	const noSpritesMode = useAppStore(state => state.noSpritesMode);
	const cosmetic = useAppStore(state => state.dragonCosmetic);
	const heroFormat = numberFormat === 'scientific' ? 'scientific' : 'long';
	const resources = useWorldStore(state => state.resourceStore.resources);
	const heartCharge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const totalAllTimeEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const worldDragon = useWorldStore(state => state.dragonStore);
	const currentMilestone = milestoneForEnergy(totalAllTimeEnergy);
	const nextMilestone = MILESTONES.find(candidate => candidate.id > currentMilestone);
	const progression = calculateProgressionPreview(heartCharge);
	const stage = WORLD_CONSTANTS.dragonStages.find(item => item.id === dragon.stage) ?? WORLD_CONSTANTS.dragonStages[0];
	const nextStage = WORLD_CONSTANTS.dragonStages.find(item => item.minimumAgeDays > dragon.ageDays);
	const minutesLeft = nextStage ? Math.ceil((nextStage.minimumAgeDays - dragon.ageDays) * 1440) : 0;
	const timeLeft = minutesLeft < 60 ? minutesLeft + ' min' : minutesLeft < 1440 ? Math.ceil(minutesLeft / 60) + ' hr' : Math.ceil(minutesLeft / 1440) + ' days';
	const tap = useSharedValue(1);
	const reduced = useReducedMotion();
	const line = useNexusLine(dragon.stage, focused);
	const [stageWidth, setStageWidth] = useState(0);
	const [clickFeedback, setClickFeedback] = useState<{ id: number; x: number; y: number; energy: string; fury: string }>();
	const animated = useAnimatedStyle(() => ({ transform: [{ scale: tap.value }] }));
	return (
		<>
			<CuePressable
				cue="gather"
				accessibilityRole="button"
				accessibilityLabel={`Gather Energy from ${dragon.name}, ${stage.label}. ${line ?? ''}`}
				style={[styles.dragonStage, noSpritesMode && { minHeight: 0 }]}
				onLayout={event => setStageWidth(event.nativeEvent.layout.width)}
				onPress={event => {
					const reward = worldDragon.clickDragon();
					if (reward) {
						if (!reduced) tap.set(withSequence(withSpring(0.94), withSpring(1.03), withSpring(1)));
						const id = Date.now();
						setClickFeedback({ id, x: event.nativeEvent.locationX, y: event.nativeEvent.locationY, energy: reward.energy, fury: reward.fury });
						setTimeout(() => setClickFeedback(current => (current?.id === id ? undefined : current)), reduced ? 900 : 16);
					}
					return Boolean(reward);
				}}>
				{!noSpritesMode && <Scenery />}
				<View pointerEvents="none" style={styles.energyBadge}>
					<Text numberOfLines={1} adjustsFontSizeToFit style={styles.badgeText}>{formatDecimal(resources.energy, 2, heroFormat)} Energy</Text>
				</View>
				<View style={[styles.dragonHalo, { backgroundColor: COSMETIC_GLOWS[cosmetic] }]} />
				<Animated.View style={[styles.dragonWrap, { alignItems: 'center', justifyContent: 'center', height: noSpritesMode ? 126 : 232 }, animated]}>
					{noSpritesMode ?
						<ShellIcon name="lair" size={94} color={colors.gold} />
					:	<DragonSprite stage={dragon.stage} size={232} />}
				</Animated.View>
				{clickFeedback ?
					<Animated.Text key={clickFeedback.id} exiting={reduced ? undefined : FadeOutUp.duration(900)} style={[styles.clickFeedback, { left: feedbackLeft(clickFeedback.x, 220, stageWidth), top: feedbackTop(clickFeedback.y) }]}>
						+{formatDecimal(clickFeedback.energy)} Energy{currentMilestone >= 0.25 ? ` · +${formatDecimal(clickFeedback.fury, 3)} Fury` : ''}
					</Animated.Text>
				:	null}
				<View pointerEvents="none" style={styles.dragonCaption}>
					<Text style={styles.dragonName} numberOfLines={1} adjustsFontSizeToFit>{dragon.name}</Text>
					<Text style={styles.dragonMeta}>{stage.label}  ·  Tap to gather Energy</Text>
					{showFury && currentMilestone >= 0.25 && <Text style={styles.dragonMeta}>{formatDecimal(dragon.fury, 1)} Fury · {worldDragon.getFuryBand()}</Text>}
					{line && <Text style={styles.dragonQuote}>“{line}”</Text>}
				</View>
				{showAge && nextStage && <View pointerEvents="none" style={styles.growth}>
					<ProgressBar value={dragon.ageDays - stage.minimumAgeDays} max={nextStage.minimumAgeDays - stage.minimumAgeDays} color={colors.violet} label={nextStage.label + ' in ' + timeLeft} />
				</View>}
			</CuePressable>
			<DragonInsight />
			<Card style={styles.energyHero}>
				<MilestonePreview next={nextMilestone} energy={totalAllTimeEnergy} />
				{currentMilestone < 0.25 ?
					<Text style={uiStyles.muted}>Unlock production and the Crimson Heart at 50 Energy. Tap your dragon or save a focus session for 10 Energy per full minute.</Text>
				: progression.heartTicksPerSecond <= 0 ?
					<View style={styles.heartWarning}>
						<Text style={styles.heartWarningTitle}>Heart at rest</Text>
						<Text style={styles.heartWarningText}>Start a focus session to power your buildings.</Text>
					</View>
				: 		<View style={styles.generationStats}>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Energy / tick</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.energyPerTick, 2, heroFormat)}</Text>
						</View>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Heart ticks / second</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.heartTicksPerSecond, 3, heroFormat)}</Text>
						</View>
					</View>}
			</Card>
			{currentMilestone >= 0.25 ? <>
				<SectionTitle title="Dragon upgrades" detail="Tap upgrades stay with your dragon across resets." />
				<ClickerList items={DRAGON_CLICKERS} />
			</> : null}
			<Card>
				<SectionTitle title="Today’s focus" detail={target ? focusTime(focused) + ' saved · Next ritual at ' + focusTime(target) : 'All five rituals complete today.'} />
				{target && <ProgressBar value={focused} max={target} color={colors.gold} />}
				<ActionButton tone="secondary" label="Plan a session" onPress={() => router.navigate('/(_tabs)/earth?tab=focus')} />
			</Card>
		</>
	);
}
