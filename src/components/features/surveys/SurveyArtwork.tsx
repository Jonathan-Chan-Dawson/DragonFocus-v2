import { dragonTheme } from '@/constants/dragon-theme';
import { Image } from 'expo-image';
import { Platform, StyleSheet, View } from 'react-native';

const dawn = require('@/assets/images/surveys/check-in.jpg');
const moonrise = require('@/assets/images/surveys/check-out.jpg');
const ink = dragonTheme.colors.canvasRaised;
const shadow = (gradient: string) => Platform.OS === 'web'
	? { backgroundImage: gradient } : { experimental_backgroundImage: gradient };

export function SurveyArtwork({ morning, card = false, blocked = false }: {
	morning: boolean; card?: boolean; blocked?: boolean;
}) {
	return <View pointerEvents="none" style={[StyleSheet.absoluteFill, blocked && styles.dim]}>
		<Image accessible={false} source={morning ? dawn : moonrise}
			contentFit="cover" contentPosition="right center" style={StyleSheet.absoluteFill} />
		<View style={[StyleSheet.absoluteFill, card ? styles.card : styles.header]} />
		{!card && <View style={[StyleSheet.absoluteFill, styles.fade]} />}
	</View>;
}

const styles = StyleSheet.create({
	dim: { opacity: 0.4 },
	card: shadow(`linear-gradient(90deg, ${ink}F5 0%, ${ink}B0 48%, ${ink}15 90%)`),
	header: shadow(`linear-gradient(90deg, ${ink}E8 0%, ${ink}80 45%, ${ink}00 80%)`),
	fade: shadow(`linear-gradient(180deg, ${ink}00 32%, ${ink}50 58%, ${ink} 100%)`),
});
