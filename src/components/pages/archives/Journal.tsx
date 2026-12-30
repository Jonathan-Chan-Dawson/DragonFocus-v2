import { WorldHistory } from '../earth/living/WorldHistory';
import { moodIcon } from '@/constants/mood-icons';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, EmptyState, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import type { SurveySession } from '@/store/store-productivity/createSurveySlice';
import { formatDecimal } from '@/utils/decimal';
import { memo, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { styles } from './archives.styles';
import { journalEntries } from './journal-entries';

const { colors } = dragonTheme;
const archiveMood = (mood?: string) => mood ? mood.replace(/\b\w/g, character => character.toUpperCase()) : '—';

export const JournalEntry = memo(function Entry({ session }: { session: SurveySession }) {
	const [expanded, setExpanded] = useState(false);
	const { checkIn, checkOut } = session;
	const icons = useProductivityStore(state => state.surveyPreferences.moodIcons);
	const feeling = checkOut?.mood || checkIn?.mood;
	const date = new Date(session.date + 'T12:00:00');
	const day = Number.isNaN(date.getTime()) ? session.date : date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
	const moods = [checkIn?.mood, checkOut?.mood].filter(Boolean).map(archiveMood);
	const summary = moods.join('  →  ') || (checkOut ? 'Checked out' : 'Checked in');
	return (
		<View style={styles.entry}>
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} cue={expanded ? 'tap' : 'select'}
				style={({ pressed }) => [styles.entryHeader, (pressed || expanded) && styles.entryActive]} onPress={() => setExpanded(!expanded)}>
				<ShellIcon name={feeling ? moodIcon(feeling, icons) : checkIn?.reflection || checkOut?.reflection ? 'book' : 'sun'} color={colors.gold} size={20} />
				<View style={styles.entryCaption}>
					<Text style={styles.entryDay}>{day}</Text>
					<Text style={uiStyles.muted}>{summary}</Text>
				</View>
				<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={expanded ? colors.gold : colors.muted} />
			</CuePressable>
			{expanded && <View style={styles.entryNotes}>
				{checkIn && <>
					<Text style={styles.noteTitle}>Check-in · {checkIn.goalsAdded} added</Text>
					{!!checkIn.reflection && <Text selectable style={uiStyles.body}>{checkIn.reflection}</Text>}
				</>}
				{checkOut && <>
					<Text style={styles.noteTitle}>Check-out · {checkOut.goalsHarvested} harvested · {formatDecimal(checkOut.rewards?.xp ?? 0)} XP</Text>
					{!!checkOut.reflection && <Text selectable style={uiStyles.body}>{checkOut.reflection}</Text>}
				</>}
			</View>}
		</View>
	);
});

export function Journal() {
	const surveys = useProductivityStore(state => state.surveys);
	const sessions = useMemo(() => journalEntries(surveys), [surveys]);
	const [view, setView] = useState<'journal' | 'table'>('journal');
	const [limit, setLimit] = useState(7);
	const visible = sessions.slice(0, limit);
	if (!sessions.length) return <><WorldHistory /><EmptyState icon="book" title="Your journal" description="Check in or check out on Earth to save your first entry." /></>;
	return (
		<>
			<WorldHistory />
			<TabStrip tabs={[{ id: 'journal', label: 'Entries' }, { id: 'table', label: 'Compare days' }]} value={view} onChange={setView} />
			{view === 'journal' ?
				visible.map(session => <JournalEntry key={session.id} session={session} />)
			:	<Card style={styles.tableCard}>
					<ScrollView horizontal showsHorizontalScrollIndicator>
						<View>
							<View style={styles.tableRow}>
								{['Date', 'Mood in', 'Mood out', 'Goals added', 'Harvested', 'XP', 'Dark Energy', 'Shards', 'Quarks', 'Fury reduced', 'Notes'].map(column => (
									<Text key={column} style={[styles.cell, styles.headerCell]}>
										{column}
									</Text>
								))}
							</View>
							{visible.map(session => (
								<View key={session.id} style={styles.tableRow}>
									<Text style={styles.cell}>{session.date}</Text>
									<Text style={styles.cell}>{archiveMood(session.checkIn?.mood)}</Text>
									<Text style={styles.cell}>{archiveMood(session.checkOut?.mood)}</Text>
									<Text style={styles.cell}>{session.checkIn?.goalsAdded ?? 0}</Text>
									<Text style={styles.cell}>{session.checkOut?.goalsHarvested ?? 0}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.xp ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.darkEnergy ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.shards ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.quarks ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.furyReduction ?? 0)}</Text>
									<Text numberOfLines={2} style={styles.noteCell}>{session.checkOut?.reflection ?? session.checkIn?.reflection ?? '—'}</Text>
								</View>
							))}
						</View>
					</ScrollView>
				</Card>}
			{sessions.length > limit && <ActionButton label="Earlier entries" tone="quiet" onPress={() => setLimit(current => current + 7)} />}
		</>
	);
}
