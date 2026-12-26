import { View } from 'react-native';
import { Image } from 'expo-image';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { lights } from './living/week';

// Beacons mirror the landmarks in the weekly review.
const beacons = [[44, 37], [51, 49], [34, 31], [69, 46], [59, 32], [46, 68], [76, 38], [28, 43]];

export function EarthGlobe({ size }: { size: number }) {
	const count = useProductivityStore(state => state.pomodoro.completedSessionCount);
	const minimal = useAppStore(state => state.noSpritesMode);
	if (minimal) return <ShellIcon name="earth" color={dragonTheme.colors.blue} size={size} />;
	return <View pointerEvents="none" style={{ width: size, height: size }}>
		<Image accessible={false} source={require('@/assets/images/world/earth.png')} contentFit="contain" style={{ width: size, height: size }} />
		{lights.map(({ at }, index) => count >= at && <View key={at} style={{
			position: 'absolute', left: `${beacons[index][0]}%`, top: `${beacons[index][1]}%`,
			width: size * 0.029, height: size * 0.029, borderRadius: 10, backgroundColor: '#FFF6C4',
			borderWidth: 1, borderColor: '#FFBC59', shadowColor: '#FFA127', shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 },
		}} />)}
	</View>;
}
