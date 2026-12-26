import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { GeneralSettings } from '@/components/pages/options/GeneralSettings';
import { OPTIONS_TABS, type OptionsTab } from '@/components/pages/options/options-tabs';
import { SettingsTutorial } from '@/components/pages/options/SettingsTutorial';
import { SurveySettings } from '@/components/pages/options/SurveySettings';
import { TabStrip } from '@/components/ui/DragonUI';
import { router, useLocalSearchParams } from 'expo-router';

export default function OptionsRoute() {
	const params = useLocalSearchParams<{ tab?: OptionsTab }>();
	const tab = OPTIONS_TABS.find(item => item.id === params.tab)?.id ?? 'general';
	const setTab = (next: OptionsTab) => router.setParams({ tab: next });
	return (
		<DragonAppScreen title="Settings" simple panel="world">
			<TabStrip tabs={OPTIONS_TABS} value={tab} onChange={setTab} />
			{tab === 'general' ? <GeneralSettings /> : tab === 'surveys' ? <SurveySettings /> : <SettingsTutorial />}
		</DragonAppScreen>
	);
}
