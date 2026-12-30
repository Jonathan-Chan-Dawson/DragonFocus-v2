import { TapGain, useTapReward } from '@/components/ui/TapReward';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { Image } from 'expo-image';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { Epoch } from '@/features/earth/history';
import { DistrictLights } from './living/DistrictLights';
import { useEarthHistory } from './living/useEarthHistory';
import { lights } from './living/week';

// Beacons mirror the landmarks in the weekly review.
const beacons = [[44, 37], [51, 49], [34, 31], [69, 46], [59, 32], [46, 68], [76, 38], [28, 43]];

const { colors } = dragonTheme;

type GlobeProps = { size: number; minimal: boolean; unlocked: boolean };

export function EarthGlobe({ size, minimal, unlocked }: GlobeProps) {
	const canGrow = useWorldStore(state => state.optionsStore.gameMode !== 'lock-in' && state.dragonStore.dragonSpawned && state.resourceStore.dragon.isAlive);
	if (!unlocked || !canGrow) return minimal ? null : <CurrentEarth size={size} />;
	return <GrowthButton size={size} minimal={minimal} />;
}

function GrowthButton({ size, minimal }: Pick<GlobeProps, 'size' | 'minimal'>) {
	const grow = useWorldStore(state => state.dragonStore.clickWorld);
	const reduced = useReducedMotion();
	const pulse = useSharedValue(1);
	const bounce = useAnimatedStyle(() => ({
		transform: [{ scale: interpolate(pulse.get(), [0, 0.065, 0.21, 0.35, 0.47, 1], [1, 0.945, 1.042, 0.995, 1, 1]) }],
	}));
	const wave = useAnimatedStyle(() => ({
		opacity: interpolate(pulse.get(), [0, 0.1, 0.6, 1], [0, 0.92, 0, 0]),
		transform: [{ scale: interpolate(pulse.get(), [0, 0.6, 1], [0.89, 1.29, 1.29]) }],
	}));
	const animate = useCallback(() => {
		if (!reduced) {
			pulse.set(0);
			pulse.set(withTiming(1, { duration: 880, easing: Easing.linear }));
		}
	}, [pulse, reduced]);
	const { total, gather } = useTapReward(animate);
	return <CuePressable accessibilityRole="button" accessibilityLabel="Grow population" cue={false} onPress={() => gather(grow)}
		style={({ pressed }) => [styles.touch, minimal && styles.minimal, pressed && (reduced || minimal) && styles.pressed]}>
		{minimal ? <>
			<ShellIcon name="people" color={colors.blue} size={18} />
			<Text style={styles.label}>Grow population</Text>
		</> : <>
			{!reduced && <Animated.View pointerEvents="none" style={[styles.wave, wave]} />}
			<Animated.View pointerEvents="none" style={reduced ? undefined : bounce}>
				<CurrentEarth size={size} />
			</Animated.View>
			<View pointerEvents="none" style={styles.tapBadge}>
				<ShellIcon name="tap" color={colors.gold} size={17} />
			</View>
		</>}
		<TapGain total={total} />
	</CuePressable>;
}

function CurrentEarth({ size }: { size: number }) {
	const epoch = useEarthHistory();
	const count = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	return <GlobeArt size={size} count={lockIn ? 0 : count} epoch={lockIn ? undefined : epoch} />;
}

export function GlobeArt({ size, count, epoch }: { size: number; count: number; epoch?: Epoch }) {
	return <View pointerEvents="none" style={{ width: size, height: size }}>
		<Image accessible={false} source={require('@/assets/images/world/earth.png')} contentFit="contain" style={{ width: size, height: size }} />
		{epoch && <DistrictLights epoch={epoch} size={size} />}
		{lights.map(({ at }, index) => count >= at && <View key={at} style={{
			position: 'absolute', left: `${beacons[index][0]}%`, top: `${beacons[index][1]}%`,
			width: size * 0.029, height: size * 0.029, borderRadius: 10, backgroundColor: '#FFF6C4',
			borderWidth: 1, borderColor: '#FFBC59', shadowColor: '#FFA127', shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 },
		}} />)}
	</View>;
}

const styles = StyleSheet.create({
	touch: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
	minimal: { minHeight: 44, flexDirection: 'row', gap: 8, paddingHorizontal: 14 },
	pressed: { opacity: 0.7 },
	wave: { ...StyleSheet.absoluteFill, borderRadius: 999, borderWidth: 2, borderColor: '#B2E8FF', backgroundColor: '#8BD9FF26' },
	tapBadge: { position: 'absolute', bottom: '10%', right: '5%', borderRadius: 16, borderColor: '#936F49', borderWidth: 1, backgroundColor: '#180E24F0', padding: 6 },
	label: { fontFamily: appFonts.bold, fontSize: 14, color: colors.ink },
});
