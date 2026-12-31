import { InfoTip } from '@/components/ui/InfoTip';
import { ResourceTotal } from '@/components/ui/TapReward';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { Image } from 'expo-image';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { PropsWithChildren } from 'react';
import { EarthGlobe } from '../EarthGlobe';
import { lights } from './week';

const { colors, radius } = dragonTheme;

function useDaylight() {
	const follow = useAppStore(state => state.followDaylight && state.showScenery);
	const [hour, setHour] = useState(() => new Date().getHours());
	useEffect(() => {
		if (!follow) return;
		const refresh = () => setHour(new Date().getHours());
		refresh();
		const id = setInterval(refresh, 60_000);
		return () => clearInterval(id);
	}, [follow]);
	if (!follow) return;
	if (hour < 6 || hour >= 20) return 'night';
	if (hour < 11) return 'dawn';
}

export function EarthScene({ children }: PropsWithChildren) {
	const minimal = useMinimalArtwork();
	const scenery = useAppStore(state => state.showScenery);
	const sky = useDaylight();
	return <View style={styles.scene}>
		{scenery && !minimal && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
			<Image accessible={false} source={require('@/assets/images/world/orbit.png')} contentFit="cover" style={StyleSheet.absoluteFill} />
			<View style={[styles.tint, sky === 'dawn' && styles.dawn, sky === 'night' && styles.night]} />
		</View>}
		{children}
	</View>;
}

export function EarthOrbit({ unlocked, size, lockedIn }: { unlocked: boolean; size: number; lockedIn: boolean }) {
	const minimal = useMinimalArtwork();
	const opening = useWorldStore(state => Math.min(50, Math.floor(state.resourceStore.totalAllTime.energy.toNumber())));
	const count = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const latest = lights.filter(light => count >= light.at).at(-1);
	const signal = !unlocked ? 'Earth taps  ·  ' + opening + ' / 50 Energy'
		: !latest ? 'Save a session to light Earth'
		: lights.filter(light => count >= light.at).length + ' / ' + lights.length + ' landmarks lit';
	if (minimal && lockedIn) return null;
	return <View style={styles.stage}>
		<View style={styles.identity}>
			<ShellIcon name="earth" size={19} color={colors.blue} />
			<Text accessibilityRole="header" style={styles.title}>Earth</Text>
		</View>
		{!lockedIn && <ResourceTotal resource="population" />}
		<View style={styles.orbit}>
			{!minimal && <>
				<View pointerEvents="none" style={[styles.ring, { width: size + 14, height: size + 14 }]} />
				<View pointerEvents="none" style={[styles.ring, styles.faint, { width: size + 36, height: size + 36 }]} />
				<View pointerEvents="none" style={[styles.star, { transform: [{ translateX: (size + 14) * .4 }, { translateY: (size + 14) * -.3 }] }]} />
			</>}
			<EarthGlobe size={size} unlocked={unlocked} minimal={minimal} />
		</View>
		{!lockedIn && <View style={styles.signal}>
			<Text numberOfLines={2} style={styles.message}>{signal}</Text>
			{unlocked ? <InfoTip plain title="Earth lights" summary="Saving focus sessions lights up landmarks on Earth. These lights are cosmetic."
				effect={count + (count === 1 ? ' saved session' : ' saved sessions') + (latest ? ' · Latest landmark: ' + latest.name : '')}
				details="Open This week to see your focus history and the stars you earned."><ShellIcon name="spark" size={17} color={colors.gold} /></InfoTip>
			: <InfoTip plain title="Earth taps" summary="Earn 50 lifetime Energy to start growing your population by tapping Earth." effect={opening + " / 50 Energy"}><ShellIcon name="lock" size={17} color={colors.gold} /></InfoTip>}
		</View>}
	</View>;
}
const tint = (color: string) => {
	const shade = `linear-gradient(180deg, #09070D70 0%, #09070D00 25%, ${color} 56%, #120B1B99 100%)`;
	return Platform.OS === 'web' ? { backgroundImage: shade } : { experimental_backgroundImage: shade };
};
const styles = StyleSheet.create({
	scene: { backgroundColor: colors.canvasRaised, overflow: 'hidden', borderRadius: radius.medium, borderWidth: 1, borderColor: colors.line },
	stage: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 16, paddingBottom: 8 },
	tint: { ...StyleSheet.absoluteFill, ...tint('#377ADB12') },
	dawn: tint('#F672502D'),
	night: tint('#4823A01F'),
	identity: { flexDirection: 'row', alignItems: 'center', gap: 8 },
	title: { color: colors.ink, fontFamily: appFonts.display, fontSize: 27 },
	orbit: { alignItems: 'center', justifyContent: 'center' },
	ring: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#FFE6AF8C' },
	faint: { borderColor: '#FFDE9A40' },
	star: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFEDB7' },
	signal: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, backgroundColor: '#100A1BE8', paddingVertical: 6, borderRadius: radius.small, marginHorizontal: 12 },
	message: { flexShrink: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, textAlign: 'center' },
});
