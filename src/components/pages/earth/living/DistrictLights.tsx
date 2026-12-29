import { districtLevel, districts, type Epoch } from '@/features/earth/history';
import { View } from 'react-native';
import { pillars } from './pillars';

// Coordinates are fractions of the painted disc. Each ring of windows is a new tier.
export function DistrictLights({ epoch, size }: { epoch: Epoch; size: number }) {
	const dot = Math.max(2, size * .014);
	return <>{pillars.map(({ id, tint }) => {
		const { x, y } = districts[id];
		const level = districtLevel(epoch.byPillar[id]);
		if (!level) return null;
		const glow = size * (.08 + .012 * level);
		return <View key={id} pointerEvents="none" style={{ position: 'absolute', left: x * size / 100 - glow / 2, top: y * size / 100 - glow / 2,
			width: glow, height: glow, borderRadius: glow / 2, borderColor: tint + '88', borderWidth: 1, backgroundColor: tint + '42',
			justifyContent: 'center', alignItems: 'center' }}>
			<View style={{ width: dot * 1.7, height: dot * 1.7, borderRadius: dot, backgroundColor: tint, borderColor: '#FFF8DC', borderWidth: 1 }} />
			{Array.from({ length: level - 1 }, (_, n) => {
				const a = n * Math.PI / 3;
				return <View key={n} style={{ width: dot, height: dot, position: 'absolute', borderRadius: dot, backgroundColor: '#FFFDDD',
					transform: [{ translateX: Math.cos(a) * glow * .32 }, { translateY: Math.sin(a) * glow * .32 }] }} />;
			})}
		</View>;
	})}</>;
}
