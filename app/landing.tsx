import { QuickTask } from '@/components/pages/earth/QuickTask';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { colors } = dragonTheme;

export default function LandingRoute() {
	const [planning, setPlanning] = useState(false);
	const wide = useWindowDimensions().width >= 840;
	const enter = (play = false) => {
		useAppStore.getState().startGame();
		router.replace(play ? '/(_tabs)/lair?tab=nexus' : '/(_tabs)/earth?tab=today');
	};
	return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
		<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
			<View style={[styles.frame, wide && { flexDirection: 'row' }]}>
				<Animated.View entering={FadeIn.duration(650)} style={wide ? { width: '52%', minHeight: 540 } : { aspectRatio: 1.52, width: '100%' }}>
					<Image source={require('@/assets/images/dawn.png')} style={{ width: '100%', height: '100%', position: 'absolute' }} />
				</Animated.View>
				<Animated.View key={String(planning)} entering={FadeInDown.duration(320)} style={[styles.content, wide && { flex: 1, padding: 36 }]}>
					<Text style={styles.kicker}>{planning ? '02   /   FIRST TASK' : '01   /   THE AWAKENING'}</Text>
					<Text accessibilityRole="header" style={styles.title}>{planning ? 'One small win' : 'Dragon Focus'}</Text>
					<Text style={styles.copy}>{planning ? 'What would you like to finish today? Your task will appear inside the timer.' : 'Raise a dragon as you work. Pick a task, give it your attention, then harvest rewards to grow your world.'}</Text>
					{planning ? <>
						<QuickTask onSaved={() => enter()} />
						<ActionButton tone="quiet" label="Choose later" onPress={() => enter()} />
					</> : <>
						<ActionButton label="Plan my first task" onPress={() => setPlanning(true)} />
						<ActionButton tone="secondary" label="Explore the Lair" onPress={() => enter(true)} />
					</>}
					<Text style={[uiStyles.muted, { textAlign: 'center' }]}>Progress saves on this device.</Text>
				</Animated.View>
			</View>
		</ScrollView>
	</SafeAreaView>;
}

const styles = StyleSheet.create({
	frame: { width: '100%', maxWidth: 1020, alignSelf: 'center', overflow: 'hidden', backgroundColor: colors.surface, borderRadius: 28 },
	content: { justifyContent: 'center', gap: 15, padding: 24 },
	kicker: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 2.4 },
	title: { color: colors.ink, fontFamily: appFonts.black, fontSize: 38, letterSpacing: -1.5, lineHeight: 46 },
	copy: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 24, marginBottom: 5 },
});
