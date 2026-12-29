import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { Scenery, useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { EarthGlobe } from '../EarthGlobe';
import { lights } from './week';

const { colors, radius } = dragonTheme;

function useDaylight() {
	const follow = useAppStore(state => state.followDaylight && state.showScenery);
	const [hour, setHour] = useState(() => new Date().getHours());
	useEffect(() => {
		if (!follow) return;
		const id = setInterval(() => setHour(new Date().getHours()), 60_000);
		return () => clearInterval(id);
	}, [follow]);
	if (!follow) return;
	if (hour < 6 || hour >= 20) return 'night';
	if (hour < 11) return 'dawn';
}

export function EarthScene({ unlocked, size, lockedIn }: { unlocked: boolean; size: number; lockedIn: boolean }) {
	const minimal = useMinimalArtwork();
	const sky = useDaylight();
	const population = useWorldStore(state => formatDecimal(state.resourceStore.resources.population, 3, 'short'));
	const opening = useWorldStore(state => Math.min(50, Math.floor(state.resourceStore.totalAllTime.energy.toNumber())));
	const count = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const latest = lights.filter(light => count >= light.at).at(-1);
	const signal = !unlocked ? 'Earth taps at 50 Energy  ·  ' + opening + ' / 50'
		: !latest ? 'Save a session to light the Observatory'
		: latest.name + ' online  ·  ' + count + (count === 1 ? ' session' : ' sessions');
	if (minimal && lockedIn) return null;
	return <View style={[styles.stage, !minimal && { minHeight: size + 90 }]}>
		{!minimal && <><Scenery sky={sky} /><View pointerEvents="none" style={styles.tint} /></>}
		{!lockedIn && <View style={styles.reading}>
			<ShellIcon name={unlocked ? 'people' : 'spark'} color={colors.gold} size={16} />
			{unlocked ? <><Text style={styles.number}>{population}</Text><Text style={styles.unit}>Population</Text></>
				: <Text style={styles.kicker}>Riverside  /  {sky === 'night' ? 'Night shift' : 'Day watch'}</Text>}
		</View>}
		<View style={styles.orbit}>
			{!minimal && <>
				<View pointerEvents="none" style={[styles.ring, { width: size + 14, height: size + 14 }]} />
				<View pointerEvents="none" style={[styles.ring, styles.faint, { width: size + 36, height: size + 36 }]} />
				<View pointerEvents="none" style={[styles.star, { transform: [{ translateX: (size + 14) * .4 }, { translateY: (size + 14) * -.3 }] }]} />
			</>}
			<EarthGlobe size={size} unlocked={unlocked} minimal={minimal} />
		</View>
		{!lockedIn && <View style={styles.signal}>
			<ShellIcon name={unlocked ? 'spark' : 'lock'} size={14} color={colors.gold} />
			<Text numberOfLines={2} style={styles.message}>{signal}</Text>
		</View>}
	</View>;
}
const styles = StyleSheet.create({
	stage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.surface, paddingVertical: 12, overflow: 'hidden' },
	tint: { ...StyleSheet.absoluteFill, backgroundColor: '#150D2821' },
	orbit: { alignItems: 'center', justifyContent: 'center' },
	ring: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#FFE6AF8C' },
	faint: { borderColor: '#FFDE9A40' },
	star: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFEDB7' },
	reading: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: radius.large, minHeight: 35, backgroundColor: '#120D20DC' },
	number: { fontFamily: appFonts.semibold, fontSize: 17, color: colors.ink },
	unit: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 12 },
	kicker: { fontFamily: appFonts.semibold, textTransform: 'uppercase', letterSpacing: 1.5, fontSize: 10, color: colors.gold },
	signal: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, backgroundColor: '#100A1BE8', paddingVertical: 6, borderRadius: radius.medium, marginHorizontal: 12 },
	message: { flexShrink: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, textAlign: 'center' },
});
