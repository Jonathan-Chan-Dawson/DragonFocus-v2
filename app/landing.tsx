import { QuickTask } from '@/components/pages/earth/QuickTask';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { colors } = dragonTheme;

export default function LandingRoute() {
	const reduced = useReducedMotion();
	const [planning, setPlanning] = useState(false);
	const wide = useWindowDimensions().width >= 840;
	const enter = (play = false) => {
		if (!play && !useAppStore.getState().hasEntered) useProductivityStore.getState().pomodoro.setPreferredMinutes(5);
		useAppStore.getState().startGame();
		router.replace(play ? '/(_tabs)/lair?tab=nexus' : '/(_tabs)/earth?tab=command');
	};
	return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
		<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
			<View style={[styles.frame, wide && { flexDirection: 'row' }]}>
				<Animated.View entering={reduced ? undefined : FadeIn.duration(450)} style={wide ? { width: '52%', minHeight: 540 } : { aspectRatio: 1.52, width: '100%' }}>
					<Image source={require('@/assets/images/dawn.png')} style={{ width: '100%', height: '100%', position: 'absolute' }} />
				</Animated.View>
				<Animated.View key={String(planning)} entering={reduced ? undefined : FadeInDown.duration(280)} style={[styles.content, wide && { flex: 1, padding: 36 }]}>
					<Text style={styles.kicker}>{planning ? 'FIRST ASSIGNMENT' : 'RIVERSIDE POWER STATION'}</Text>
					<Text accessibilityRole="header" style={styles.title}>{planning ? 'Begin with five minutes' : 'Dragon Focus'}</Text>
					<Text style={styles.copy}>{planning ? 'Pick something to start. You can adjust the timer or work without a task.' : 'The Ministry has a secret beneath Riverside. You’ve been chosen to raise a cosmic dragon. Your focus powers the city and keeps its Fury in check.'}</Text>
					{planning ? <>
						<QuickTask minutes={5} onSaved={() => enter()} />
						<ActionButton tone="quiet" label="Continue without a task" onPress={() => enter()} />
					</> : <>
						<ActionButton icon="book" label="Plan my first task" onPress={() => setPlanning(true)} />
						<ActionButton tone="secondary" icon="lair" label="Explore the Lair" onPress={() => enter(true)} />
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
	title: { color: colors.ink, fontFamily: appFonts.display, fontSize: 38, letterSpacing: -0.7, lineHeight: 45 },
	copy: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 24, marginBottom: 5 },
});
