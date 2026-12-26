import { useAppStore } from '@/store/useAppStore';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

export function Scenery({ dim = false }: { dim?: boolean }) {
	const visible = useAppStore(state => state.showScenery);
	if (!visible) return null;
	return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
		<Image accessible={false} source={require('@/assets/images/cavern.png')}
		style={{ width: '100%', height: '100%', opacity: dim ? 0.16 : 1 }} />
	</View>;
}

const stages = ['egg', 'hatchling', 'dragonet', 'juvenile', 'young-adult', 'elder-dragon', 'great-wyrm', 'heart-of-chaos', 'sun'];

export function DragonSprite({ stage, size }: { stage: string; size: number }) {
	const hidden = useAppStore(state => state.noSpritesMode);
	if (hidden) return null;
	const index = Math.max(0, stages.indexOf(stage));
	// The atlas has slightly uneven gutters. Clip at the empty pixels between poses.
	const side = size * 3;
	const left = [0, 0.322, 0.655][index % 3];
	const top = [0, 0.318, 0.65][Math.floor(index / 3)];
	return <Animated.View key={stage} entering={FadeInUp.duration(420)} pointerEvents="none" style={{ alignSelf: 'center' }}>
		<View style={{ width: size, height: size, overflow: 'hidden' }}>
			<Image accessible={false} resizeMode="stretch" source={require('@/assets/images/stages.png')}
				style={{ position: 'absolute', width: side, height: side, left: -side * left, top: -side * top }} />
		</View>
	</Animated.View>;
}
