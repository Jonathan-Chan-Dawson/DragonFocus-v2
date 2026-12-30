import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { GeneralSettings } from '@/components/pages/options/GeneralSettings';
import { GameModeSettings } from '@/components/pages/options/GameModeSettings';
import { OPTIONS_TABS, type OptionsTab } from '@/components/pages/options/options-tabs';
import { styles } from '@/components/pages/options/options.styles';
import { SettingsTutorial } from '@/components/pages/options/SettingsTutorial';
import { SurveySettings } from '@/components/pages/options/SurveySettings';
import { SettingsMenu } from '@/components/pages/options/SettingsMenu';
import { MoodSettings } from '@/components/pages/options/MoodSettings';
import { DeveloperSettings } from '@/components/features/development/DeveloperSettings';
import { localTestingEnabled } from '@/store/store-development/local-testing';
import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { dragonTheme } from '@/constants/dragon-theme';
import { router, useLocalSearchParams } from 'expo-router';
import { View, Text } from 'react-native';

export default function OptionsRoute() {
	const params = useLocalSearchParams<{ tab?: string }>();
	const sections = OPTIONS_TABS.filter(item => item.id !== 'developer' || localTestingEnabled());
	const current = sections.find(item => item.id === params.tab);
	const tab = current?.id;
	const setTab = (next: OptionsTab | 'general') => router.setParams({ tab: next });
	return (
		<DragonAppScreen key={tab ?? 'general'} title="Settings" panel="world" scrollProps={{ keyboardShouldPersistTaps: 'handled' }}>
			<View style={styles.page}>
				{current ? <CuePressable accessibilityRole="button" accessibilityLabel="All settings" onPress={() => setTab('general')} style={styles.back}>
					<ShellIcon name="left" color={dragonTheme.colors.gold} size={18} />
					<Text style={styles.activeLabel}>All settings</Text>
					<Text style={[styles.groupLabel, { flex: 1, textAlign: 'right' }]}>{current.label}</Text>
				</CuePressable> : <SettingsMenu sections={sections} select={setTab} />}
				{(tab === 'appearance' || tab === 'device' || tab === 'audio') && <GeneralSettings group={tab} />}
				{tab === 'developer' && <DeveloperSettings />}
				{tab === 'moods' && <MoodSettings />}
				{tab === 'modes' && <GameModeSettings />}
				{tab === 'surveys' && <SurveySettings />}
				{tab === 'tutorial' && <SettingsTutorial />}
			</View>
		</DragonAppScreen>
	);
}
