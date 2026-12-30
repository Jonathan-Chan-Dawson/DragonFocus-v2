import { AudioManager } from '@/audio/AudioManager';
import { ActivityIndicator, Button, Text, View } from 'react-native';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { appStoreSlices, useAppStore } from '@/store/useAppStore';
import { AppManagers } from '@/components/app-shell/AppManagers';
import { dragonTheme } from '@/constants/dragon-theme';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const stores = [useAppStore, ...Object.values(appStoreSlices)].filter(store => 'persist' in store);
const restored = () => stores.every(store => store.persist.hasHydrated());
function subscribe(listener: () => void) {
	const stops = stores.map(store => store.persist.onFinishHydration(listener));
	return () => stops.forEach(stop => stop());
}

export default function RootLayout() {
	const [loaded, fontError] = useFonts({
		'Poppins-Regular': require('@/assets/fonts/Poppins-Regular.ttf'),
		'Poppins-Medium': require('@/assets/fonts/Poppins-Medium.ttf'),
		'Poppins-SemiBold': require('@/assets/fonts/Poppins-SemiBold.ttf'),
		'Poppins-Bold': require('@/assets/fonts/Poppins-Bold.ttf'),
		'Poppins-Black': require('@/assets/fonts/Poppins-Black.ttf'),
		SpaceMono: require('@/assets/fonts/SpaceMono-Regular.ttf'),
	});
	const ready = useSyncExternalStore(subscribe, restored, () => false);
	const [slow, setSlow] = useState(false);
	useEffect(() => {
		if (ready) return;
		const timeout = setTimeout(() => setSlow(true), 8000);
		return () => clearTimeout(timeout);
	}, [ready]);
	if ((!loaded && !fontError) || !ready) return (
		<View style={{ flex: 1, backgroundColor: dragonTheme.colors.canvas, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
			<ActivityIndicator color={dragonTheme.colors.gold} />
			{slow && !ready && <>
				<Text style={{ color: dragonTheme.colors.ink }}>Still waiting for your saved progress.</Text>
				<Button title="Retry loading" onPress={() => stores.forEach(store => { if (!store.persist.hasHydrated()) void store.persist.rehydrate(); })} />
			</>}
		</View>
	);
	return (
		<GestureHandlerRootView style={{ flex: 1, backgroundColor: dragonTheme.colors.canvas }}>
			<StatusBar style="light" />
			<AppManagers />
			<AudioManager />
			<Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: dragonTheme.colors.canvas }, animation: 'fade' }}>
				<Stack.Screen name="index" />
				<Stack.Screen name="landing" />
				<Stack.Screen name="(_tabs)" />
				<Stack.Screen name="(surveys)/check-in-survey" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
				<Stack.Screen name="(surveys)/check-out-survey" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
				<Stack.Screen name="focus-session" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
				<Stack.Screen name="tutorial" options={{ presentation: 'modal' }} />
			</Stack>
		</GestureHandlerRootView>
	);
}
