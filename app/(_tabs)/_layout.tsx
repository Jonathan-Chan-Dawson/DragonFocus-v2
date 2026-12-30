import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { playCue } from '@/audio/cues';
import { BottomTabIcon } from '@/components/app-shell/BottomTabIcon';
import { SelectedTab } from '@/components/app-shell/DragonAppScreen';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { useShallow } from 'zustand/react/shallow';
import { hasUnvisitedPageInSection } from '@/data/world-data/page-unlocks';
import { worldMilestone } from '@/data/world-data/milestones';

export default function TabLayout() {
	const { width } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const entered = useAppStore(state => state.hasEntered);
	const focusSessionActive = useProductivityStore(state => state.pomodoro.status !== 'idle');
	const hasHarvestableGoals = useProductivityStore(state => state.goals.pendingHarvestIds.length > 0);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const { noticesInitialized, seenNoticeIds, dismissNotice } = useAppStore(useShallow(state => ({
		noticesInitialized: state.pageUnlockNoticesInitialized,
		seenNoticeIds: state.seenPageUnlockNoticeIds,
		dismissNotice: state.dismissPageUnlockNotice,
	})));
	const milestone = useWorldStore(worldMilestone);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const scrollsUnlocked = !lockedIn && dragonSpawned && milestone >= 1;
	const earthWarning = (hasHarvestableGoals || noticesInitialized && hasUnvisitedPageInSection('earth', milestone, dragonSpawned, seenNoticeIds));
	const lairWarning = noticesInitialized && hasUnvisitedPageInSection('lair', milestone, dragonSpawned, seenNoticeIds);
	const scrollsWarning = noticesInitialized && hasUnvisitedPageInSection('archives', milestone, dragonSpawned, seenNoticeIds);
	if (!entered) return <Redirect href="/landing" />;
	return (
		<Tabs
			layout={({ state, children }) => <SelectedTab value={state.routes[state.index].key}>{children}</SelectedTab>}
			screenListeners={({ route }) => ({
				tabPress: () => {
					if (route.name !== 'archives' || scrollsUnlocked) playCue('select');
				},
			})}
			screenOptions={{
				headerShown: false,
				tabBarShowLabel: false,
				tabBarIconStyle: { width: 72, height: 56 },
				tabBarHideOnKeyboard: true,
				sceneStyle: { backgroundColor: dragonTheme.colors.canvas },
				tabBarStyle: { display: focusSessionActive ? 'none' : 'flex', position: 'absolute', height: 70 + insets.bottom, paddingTop: 6, paddingBottom: 6 + insets.bottom, paddingHorizontal: Math.max(0, (width - 820) / 2), backgroundColor: dragonTheme.colors.canvasRaised, borderTopColor: dragonTheme.colors.line, borderTopWidth: 1, elevation: 0 },
			}}>
			<Tabs.Screen name="earth" listeners={{ focus: () => { dismissNotice('earth'); } }} options={{ title: lockedIn ? 'Focus' : 'The Earth', tabBarAccessibilityLabel: lockedIn ? 'Focus' : earthWarning ? 'Earth, needs attention' : 'Earth', tabBarIcon: ({ focused }) => <BottomTabIcon symbol={lockedIn ? 'sun' : 'earth'} label={lockedIn ? 'Focus' : 'Earth'} focused={focused} warning={!lockedIn && earthWarning} /> }} />
			<Tabs.Screen name="lair" options={{ href: lockedIn ? null : undefined, title: "Dragon's Lair", tabBarAccessibilityLabel: lairWarning ? 'Lair, needs attention' : 'Lair', tabBarIcon: ({ focused }) => <BottomTabIcon symbol="lair" label="Lair" focused={focused} warning={lairWarning} /> }} />
			<Tabs.Screen name="archives" listeners={{ tabPress: event => { if (!scrollsUnlocked) event.preventDefault(); else dismissNotice('scrolls'); }, focus: () => { if (scrollsUnlocked) dismissNotice('scrolls'); } }} options={{ href: lockedIn ? null : undefined, title: 'Archives', tabBarAccessibilityLabel: scrollsUnlocked ? scrollsWarning ? 'Archives, needs attention' : 'Archives' : 'Archives, locked until milestone 1', tabBarIcon: ({ focused }) => <BottomTabIcon symbol="scrolls" label="Archives" locked={!scrollsUnlocked} focused={focused && scrollsUnlocked} warning={scrollsWarning} /> }} />
			<Tabs.Screen name="options" options={{ title: 'Settings', tabBarAccessibilityLabel: 'Settings', tabBarIcon: ({ focused }) => <BottomTabIcon symbol="settings" label="Settings" focused={focused} /> }} />
		</Tabs>
	);
}
