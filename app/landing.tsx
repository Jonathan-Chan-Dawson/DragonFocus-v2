import { beginJourney } from '@/features/first-visit';
import { createTask } from '@/features/goals/create-task';
import { launchFocus } from '@/features/focus/launch';
import { ActionButton, Chip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const { colors } = dragonTheme;

export default function LandingRoute() {
	const reduced = useReducedMotion();
	const [planning, setPlanning] = useState(false);
	const wide = useWindowDimensions().width >= 840;
	const [name, setName] = useState('');
	const [naming, setNaming] = useState(false);
	const [title, setTitle] = useState('');
	const [minutes, setMinutes] = useState(5);
	const [error, setError] = useState('');
	const enter = (focus: boolean) => {
		if (useAppStore.getState().hasEntered) return router.replace('/');
		const task = focus && title.trim() ? createTask({ title, estimatedMinutes: minutes, pin: true }) : undefined;
		if (focus && title.trim() && !task) return setError('Choose a shorter task or start without one.');
		if (!beginJourney(name)) return;
		if (!focus) return router.replace('/(_tabs)/lair?tab=nexus');
		useProductivityStore.getState().pomodoro.setPreferredMinutes(minutes);
		if (!launchFocus({ goalIds: task ? [task.id] : [], replace: true })) router.replace('/(_tabs)/earth?tab=focus');
	};
	return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
		<ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
			<View style={[styles.frame, wide && { flexDirection: 'row' }]}>
				<Animated.View entering={reduced ? undefined : FadeIn.duration(450)} style={wide ? { width: '52%', minHeight: 540 } : { aspectRatio: 1.52, width: '100%' }}>
					<Image source={require('@/assets/images/dawn.png')} style={{ width: '100%', height: '100%', position: 'absolute' }} />
				</Animated.View>
				<Animated.View key={String(planning)} entering={reduced ? undefined : FadeInDown.duration(280)} style={[styles.content, wide && { flex: 1, padding: 36 }]}>
					<Text style={styles.kicker}>{planning ? 'FIRST WATCH' : 'RIVERSIDE POWER STATION'}</Text>
					<Text accessibilityRole="header" style={styles.title}>{planning ? 'First focus' : 'Dragon Focus'}</Text>
					{planning ? <>
						<Text style={styles.copy}>Five saved minutes warm the egg and earn 50 Energy to unlock production.</Text>
						<TextInput accessibilityLabel="First task" maxLength={100} style={styles.input} placeholder="What will you work on? (optional)"
							placeholderTextColor={colors.muted} value={title} onChangeText={setTitle} returnKeyType="done" />
						<View style={uiStyles.wrap}>{[5, 15, 25].map(value => <Chip key={value} label={value + ' min'} selected={minutes === value} onPress={() => setMinutes(value)} />)}</View>
						{!!error && <Text accessibilityRole="alert" style={uiStyles.muted}>{error}</Text>}
						<ActionButton icon="play" label={'Start focus · ' + minutes + ' min'} onPress={() => enter(true)} />
						<ActionButton tone="quiet" label="Back" onPress={() => setPlanning(false)} />
					</> : <>
						<Text style={styles.copy}>Beneath Riverside, a dragon stirs. Focus to hatch the egg and bring the city back to life.</Text>
						{naming && <TextInput autoFocus accessibilityLabel="Dragon name" maxLength={32} style={styles.input} placeholder="Ember" placeholderTextColor={colors.muted} value={name} onChangeText={setName} />}
						<ActionButton icon="play" label="Start focusing" onPress={() => setPlanning(true)} />
						<ActionButton tone="secondary" icon="lair" label={'Meet ' + (name.trim() || 'Ember')} onPress={() => enter(false)} />
						{!naming && <ActionButton tone="quiet" compact label="Choose a dragon name" onPress={() => setNaming(true)} />}
					</>}
					<Text style={[uiStyles.muted, { textAlign: 'center' }]}>{planning && Platform.OS !== 'web' ? 'The timer runs with your screen locked. Allow notifications for the end chime.' : 'Progress saves on this device.'}</Text>
				</Animated.View>
			</View>
		</ScrollView>
	</SafeAreaView>;
}

const styles = StyleSheet.create({
	input: { borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, minHeight: 50, borderRadius: 14, color: colors.ink, backgroundColor: colors.canvas, fontFamily: appFonts.regular, fontSize: 16 },
	frame: { width: '100%', maxWidth: 1020, alignSelf: 'center', overflow: 'hidden', backgroundColor: colors.surface, borderRadius: 28 },
	content: { justifyContent: 'center', gap: 15, padding: 24 },
	kicker: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 2.4 },
	title: { color: colors.ink, fontFamily: appFonts.display, fontSize: 38, letterSpacing: -0.7, lineHeight: 45 },
	copy: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 24, marginBottom: 5 },
});
