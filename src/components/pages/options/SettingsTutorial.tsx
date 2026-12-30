import { ChapterIndex } from '@/components/pages/tutorial/ChapterIndex';
import { TUTORIAL_CHAPTERS } from '@/components/pages/tutorial/tutorial-chapters';
import { PageIntro } from '@/components/ui/DragonUI';
import { router } from 'expo-router';

export function SettingsTutorial() {
	return <>
		<PageIntro centered title={TUTORIAL_CHAPTERS.length + ' lessons'} description="Search for a building, upgrade or game rule." />
		<ChapterIndex select={index => router.push({ pathname: '/tutorial', params: { chapter: TUTORIAL_CHAPTERS[index].id } })} />
	</>;
}
