import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { InfoTip } from '@/components/ui/InfoTip';
import { useCompanionName } from './companion/useCompanion';
import { heartLine } from './companion/voice';
import { styles } from './lair.styles';
import { Card, ProgressBar, SectionTitle, Stat } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { CRIMSON_HEART_UPGRADES } from '@/data/production-data';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';
import { DragonSprite } from '@/components/ui/Scenery';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { LairDetails } from './LairDetails';
import { ItemList } from './ItemList';

const { colors } = dragonTheme;

export function CrimsonHeart() {
	const minimal = useAppStore(state => state.noSpritesMode);
	const reduced = useReducedMotion();
	const name = useCompanionName();
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const heart = useProductionSpecialStore(useShallow(state => ({
		charge: state.crimsonHeart.charge,
		getMaximumCharge: state.crimsonHeart.getMaximumCharge,
		getTargetCharge: state.crimsonHeart.getTargetCharge,
	})));
	useProductionStore(state => state.levels);
	const pulse = useSharedValue(1);
	const [reply, setReply] = useState<{ taps: number; text: string }>();
	const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
	const onApp = heart.getTargetCharge('idle');
	const onPhone = heart.getTargetCharge('allowed-app');
	const blocked = heart.getTargetCharge('blocked-app');
	const offPhone = heart.getTargetCharge('off-app');
	const pomodoro = heart.getTargetCharge('pomodoro');
	const pomodoroBreak = heart.getTargetCharge('pomodoro-break');
	const maximumCharge = heart.getMaximumCharge();
	const heartPercent = maximumCharge > 0 ? Math.min(100, Math.max(0, heart.charge / maximumCharge * 100)) : 0;
	return (
		<>
			<Card accent="crimson">
				<SectionTitle title="Crimson Heart" detail="Focus to charge the Heart."
					action={<InfoTip title="Crimson Heart" summary="Each beat is a production tick. A faster Heart lets your buildings produce more Energy each second."
						effect={heart.charge.toFixed(1) + ' ticks per second · ' + heartPercent.toFixed(1) + '% charged'}
						details="Your target speed changes with your activity. Pomodoro focus has the highest target. Breaks and the stopwatch aim for half that speed. Open Target speeds to compare all activities." />} />
				<CuePressable
					accessibilityRole="button"
					accessibilityLabel="Listen to the Crimson Heart"
					onPress={() => {
						if (!reduced) pulse.set(withSequence(withSpring(0.94), withSpring(1.05), withSpring(1)));
						if (name) setReply(previous => {
							const taps = (previous?.taps ?? 0) + 1;
							return { taps, text: heartLine(stage, heart.charge, maximumCharge, taps) };
						});
					}}
					style={styles.heartStage}>
					<Animated.View style={heartStyle}>{minimal ? <ShellIcon name="heart" size={106} color={colors.crimsonBright} /> : <DragonSprite stage="heart-of-chaos" size={148} />}</Animated.View>
				</CuePressable>
				{name && <Text accessibilityLiveRegion="polite" style={styles.heartQuote}>
					{reply ? `“${reply.text}”` : `Tap the Heart to hear ${name}.`}
				</Text>}
				<Text style={styles.heartNumber}>{heartPercent.toFixed(1)}%</Text>
				<Text style={styles.heartChargeDetail}>{heart.charge.toFixed(1)} / {maximumCharge.toFixed(1)} ticks per second</Text>
				<ProgressBar value={heart.charge} max={maximumCharge} />
				<LairDetails icon="timer" label="Target speeds" summary={pomodoro.toFixed(1) + '/s in Pomodoro'}>
					<Text style={styles.heartChargeDetail}>Charge rises by 0.5 per second. At rest, excess charge falls by {WORLD_CONSTANTS.crimsonHeartDischargeRatePerSecond} per second.</Text>
					<View style={styles.heartStatsRow}>
						<Stat label="Idle" value={`${onApp.toFixed(1)}/s`} tone="crimson" />
						<Stat label="Allowed app" value={`${onPhone.toFixed(1)}/s`} tone="blue" />
						<Stat label="Off phone" value={`${offPhone.toFixed(1)}/s`} tone="gold" />
					</View>
					<View style={styles.heartStatsRow}>
						<Stat label="Blocked app" value={`${blocked.toFixed(1)}/s`} tone="crimson" />
						<Stat label="Pomodoro" value={`${pomodoro.toFixed(1)}/s`} tone="blue" />
						<Stat label="Break / stopwatch" value={`${pomodoroBreak.toFixed(1)}/s`} tone="gold" />
					</View>
				</LairDetails>
			</Card>
			<SectionTitle title="Heart upgrades" detail="Buy one level to reveal the next upgrade. These survive Transcension." />
			<ItemList items={CRIMSON_HEART_UPGRADES} revealSequentially />
		</>
	);
}
