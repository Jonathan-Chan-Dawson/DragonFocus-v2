import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { GeneralSettings } from '@/components/pages/options/GeneralSettings';
import { GameModeSettings } from '@/components/pages/options/GameModeSettings';
import { OPTIONS_TABS, type OptionsTab } from '@/components/pages/options/options-tabs';
import { styles } from '@/components/pages/options/options.styles';
import { SettingsTutorial } from '@/components/pages/options/SettingsTutorial';
import { SurveySettings } from '@/components/pages/options/SurveySettings';
import { TabStrip } from '@/components/ui/DragonUI';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

export default function OptionsRoute() {
	const params = useLocalSearchParams<{ tab?: OptionsTab }>();
	const tab = OPTIONS_TABS.find(item => item.id === params.tab)?.id ?? 'general';
	const setTab = (next: OptionsTab) => router.setParams({ tab: next });
	return (
		<DragonAppScreen title="Settings" simple panel="world">
			<TabStrip tabs={OPTIONS_TABS} value={tab} onChange={setTab} />
			<View style={styles.page}>
				{tab === 'general' && <GeneralSettings />}
				{tab === 'modes' && <GameModeSettings />}
				{tab === 'surveys' && <SurveySettings />}
				{tab === 'tutorial' && <SettingsTutorial />}
			</View>
		</DragonAppScreen>
	);
}
