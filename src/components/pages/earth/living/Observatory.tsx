import { Image } from 'expo-image';
import { fromByteArray } from 'base64-js';
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useAppStore } from '@/store/useAppStore';
import { lights } from './week';

// Normalized coordinates keep the glow aligned with windows in the 2:1 panorama.
const stars = [[7, 13], [14, 9], [19, 14], [28, 12], [34, 20], [43, 15], [51, 7]];

function sky(count: number, days: boolean[]) {
	const windows = lights.filter(light => count >= light.at).map(({ x, y }) =>
		`<circle cx="${x}" cy="${y / 2}" r="4" fill="url(#light)"/><circle cx="${x}" cy="${y / 2}" r=".55" fill="#fffaca"/>`).join('');
	const active = stars.filter((_, i) => days[i]);
	const path = active.map(([x, y]) => x + ',' + y / 2).join(' ');
	const points = active.map(([x, y]) => `<g transform="translate(${x} ${y / 2})"><circle r="2.6" fill="url(#light)"/><path fill="#fff8da" d="M0 -1.45 L.3 -.3 1.1 0 .3 .3 0 1.45 -.3 .3 -1.1 0 -.3 -.3Z"/></g>`).join('');
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 100 50">
		<defs><radialGradient id="light"><stop stop-color="#fffbbe"/><stop offset=".3" stop-color="#ffb436" stop-opacity=".8"/><stop offset="1" stop-color="#ff9025" stop-opacity="0"/></radialGradient></defs>
		${windows}${active.length > 1 ? '<polyline points="' + path + '" stroke="#ffe6a5" stroke-opacity=".65" stroke-width=".22" fill="none"/>' : ''}${points}</svg>`;
	return 'data:image/svg+xml;base64,' + fromByteArray(new TextEncoder().encode(svg));
}

export const Observatory = memo(function Observatory({ count, days }: { count: number; days: boolean[] }) {
	const painted = useAppStore(state => state.showScenery);
	const minimal = useAppStore(state => state.noSpritesMode);
	const reduced = useReducedMotion();
	const uri = useMemo(() => sky(count, days), [count, days]);
	if (!painted || minimal) return null;
	return <View style={styles.scene} accessible={false} pointerEvents="none">
		<Image source={require('@/assets/images/world/observatory.png')} style={StyleSheet.absoluteFill} />
		<View style={[StyleSheet.absoluteFill, { backgroundColor: count ? '#0A082730' : '#100E3650' }]} />
		<Animated.View entering={reduced ? undefined : FadeIn.duration(650)} style={StyleSheet.absoluteFill}>
			<Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="fill" />
		</Animated.View>
	</View>;
});

const styles = StyleSheet.create({
	scene: { width: '100%', aspectRatio: 2, overflow: 'hidden', borderRadius: 18, backgroundColor: '#16142E' },
});
