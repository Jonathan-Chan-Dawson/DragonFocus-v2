import { PRODUCERS, PRODUCTION_ITEMS } from '@/data/production-data';
import { TUTORIAL_CHAPTERS } from './tutorial-chapters';

export const groups = [
	['Daily routine', 'start'],
	['Dragon & production', 'heart'],
	['Records & rewards', 'records'],
	['Advanced play', 'special'],
	['Preferences', 'tools'],
] as const;

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const lessons = TUTORIAL_CHAPTERS.map((chapter, index) => ({
	chapter, index, text: normalize([chapter.label, chapter.title, ...chapter.steps.flat(), ...(chapter.detail ?? [])].join(' ')),
}));
const catalogue = PRODUCTION_ITEMS.map(item => {
	const transformation = PRODUCERS.find(producer => producer.id === item.id)?.metamorphosis;
	const detail = [item.description, transformation && transformation.name + ' · ' + transformation.specialEffect].filter(Boolean).join(' ');
	return { id: item.id, name: item.name, detail, text: normalize([item.name, item.kind, detail].join(' ')) };
});
export function guideSearch(query: string) {
	const words = normalize(query).split(' ').filter(Boolean);
	const matches = ({ text }: { text: string }) => words.every(word => text.includes(word));
	return { lessons: lessons.filter(matches), items: words.length ? catalogue.filter(matches) : [] };
}
