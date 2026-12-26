import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { ShellIcon, type ShellIconName } from './ShellIcon';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

const { colors } = dragonTheme;

export function BottomTabIcon({ symbol, label, focused, warning = false }: { symbol: ShellIconName; label: string; focused: boolean; warning?: boolean }) {
	const color = focused ? colors.gold : colors.muted;
	return (
		<View style={styles.wrap}>
			{focused && <Animated.View entering={FadeIn.duration(190)} style={styles.highlight} />}
			<ShellIcon name={symbol} color={color} size={22} />
			{warning && <Animated.View entering={ZoomIn.duration(200)} accessibilityLabel="Needs attention" style={styles.warning} />}
			<Text numberOfLines={1} style={[styles.label, { color }]}>{label}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: { alignItems: 'center', justifyContent: 'center', gap: 3, width: 72, height: 56 },
	highlight: { ...StyleSheet.absoluteFill, borderRadius: 18, backgroundColor: '#FBAF5418', borderColor: '#FFBE693D', borderWidth: 1 },
	label: { fontFamily: appFonts.semibold, fontSize: 11 },
	warning: { position: 'absolute', top: 5, right: 15, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold, borderColor: colors.canvas, borderWidth: 1.5 },
});
