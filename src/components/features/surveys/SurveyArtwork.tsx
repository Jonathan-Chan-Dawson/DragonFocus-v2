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
			contentFit="contain" contentPosition={card ? 'right center' : 'right top'} style={StyleSheet.absoluteFill} />
		<View style={[StyleSheet.absoluteFill, card ? styles.card : styles.header]} />
		{!card && <View style={[StyleSheet.absoluteFill, styles.fade]} />}
	</View>;
}

const styles = StyleSheet.create({
	dim: { opacity: 0.4 },
	card: shadow(`linear-gradient(90deg, ${ink} 0%, ${ink}CC 48%, ${ink}00 78%)`),
	header: shadow(`linear-gradient(90deg, ${ink} 0%, ${ink}AA 45%, ${ink}00 74%)`),
	fade: shadow(`linear-gradient(180deg, ${ink}00 36%, ${ink}EE 77%, ${ink} 100%)`),
});
