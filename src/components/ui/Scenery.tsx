import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { dragonArt } from '@/constants/dragon-art';
import { useAppStore } from '@/store/useAppStore';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeInUp, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

const landscapes = {
	nexus: require('@/assets/images/cavern.png'),
	ember: require('@/assets/images/ember.png'),
	void: require('@/assets/images/void.png'),
};

const sheets = {
	base: require('@/assets/images/stages.png'),
	ascended: require('@/assets/images/ascended.png'),
};

function Ember({ offset, phase }: { offset: number; phase: number }) {
	const time = useSharedValue(0);
	useEffect(() => {
		time.set(withRepeat(withTiming(1, { duration: 4400 + phase * 2300, easing: Easing.linear }), -1));
		return () => cancelAnimation(time);
	}, [phase, time]);
	const motion = useAnimatedStyle(() => {
		const progress = (time.get() + phase) % 1;
		return {
			opacity: interpolate(progress, [0, .2, .65, 1], [0, .9, .65, 0]),
			transform: [{ translateY: -progress * 145 }, { translateX: Math.sin(progress * 7 + offset) * 10 }],
		};
	});
	return <Animated.View style={[styles.ember, { left: `${offset}%` }, motion]} />;
}

export function useMinimalArtwork() {
	const normal = useAppStore(state => state.noSpritesMode);
	return useWorldStore(state => state.optionsStore.gameMode === 'lock-in' ? state.optionsStore.lockInMinimalist : normal);
}

export function Scenery({ dim = false, sky }: { dim?: boolean; sky?: 'dawn' | 'night' }) {
	const focused = useIsFocused();
	const landscape = useAppStore(state => state.backgroundStyle);
	const visible = useAppStore(state => state.showScenery);
	const cosmetic = useAppStore(state => state.dragonCosmetic);
	const reduceMotion = useReducedMotion();
	if (!visible) return null;
	return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
		<Image accessible={false} source={sky === 'dawn' ? require('@/assets/images/dawn.png') : sky === 'night' ? require('@/assets/images/world/observatory.png') : landscapes[landscape]}
			style={{ width: '100%', height: '100%', opacity: dim ? 0.16 : 1 }} />
		{!dim && cosmetic !== 'classic' && <View style={[StyleSheet.absoluteFill, { backgroundColor: cosmetic === 'astral' ? '#37229166' : '#F64E133D' }]} />}
		{/* Avoid redrawing the Android scene continuously for four ambient particles. */}
		{Platform.OS !== 'android' && focused && !dim && !reduceMotion && [9, 27, 72, 92].map((offset, index) =>
			<Ember key={offset} offset={offset} phase={index * .37 % 1} />)}
	</View>;
}

export function DragonSprite({ stage, size }: { stage: string; size: number }) {
	const hidden = useMinimalArtwork();
	const reduceMotion = useReducedMotion();
	if (hidden) return null;
	const [sheet, x, y, w, h] = dragonArt[stage as keyof typeof dragonArt] ?? dragonArt.egg;
	const side = size / Math.max(w, h);
	return <Animated.View key={stage} entering={reduceMotion ? undefined : FadeInUp.duration(520)} pointerEvents="none"
		style={{ alignSelf: 'center', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
		<View style={{ width: side * w, height: side * h, overflow: 'hidden' }}>
			<Image accessible={false} resizeMode="stretch" source={sheets[sheet]}
				style={{ position: 'absolute', width: side, height: side, left: -side * x, top: -side * y }} />
		</View>
	</Animated.View>;
}

const styles = StyleSheet.create({
	ember: { position: 'absolute', bottom: '16%', width: 3, height: 4, borderRadius: 3, backgroundColor: '#FFE4A2', boxShadow: '0 0 6px 2px #FF952D' },
});
