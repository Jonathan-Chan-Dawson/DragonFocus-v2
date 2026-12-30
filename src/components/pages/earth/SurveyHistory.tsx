import { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { ActionButton, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { JournalEntry } from '../archives/Journal';
import { journalEntries } from '../archives/journal-entries';
import { SurveyPair } from './SurveyPair';

export function SurveyHistory() {
	const surveys = useProductivityStore(state => state.surveys);
	const [limit, setLimit] = useState(7);
	const entries = journalEntries(surveys);
	return <>
		<SurveyPair full review={() => router.setParams({ tab: 'surveys', filter: undefined })} />
		<SectionTitle title="Survey history" />
		{entries.length === 0 && <Text style={uiStyles.muted}>Your first saved survey will appear here.</Text>}
		{entries.slice(0, limit).map(entry => <JournalEntry key={entry.id} session={entry} />)}
		{entries.length > limit && <ActionButton tone="quiet" label="Earlier days" onPress={() => setLimit(limit + 7)} />}
	</>;
}
