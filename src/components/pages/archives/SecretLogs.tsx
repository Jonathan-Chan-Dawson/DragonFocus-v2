import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { NightShift } from '@/components/pages/lair/companion/Roost';
import { useLocalSearchParams } from 'expo-router';
import { CuePressable } from '@/components/ui/CuePressable';
import { ProgressBar, TabStrip } from '@/components/ui/DragonUI';
import { Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { declassifiedLogs, GOVERNMENT_LOGS } from '@/data/world-data/government-logs';
import { milestoneLabel } from '@/data/world-data/milestones';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ReportText } from './ReportText';

const { colors } = dragonTheme;

export function SecretLogs({ milestone, dragonSpawned }: { milestone: number; dragonSpawned: boolean }) {
	const files = declassifiedLogs(milestone, dragonSpawned);
	const { file: requested } = useLocalSearchParams<{ file?: string }>();
	const next = GOVERNMENT_LOGS[files.length];
	const [order, setOrder] = useState<'latest' | 'first'>('latest');
	if (order === 'latest') files.reverse();
	const [selected, setSelected] = useState<string | null | undefined>();
	const pinned = order === 'latest' ? files.find(file => file.id === requested) : undefined;
	if (pinned) files.unshift(...files.splice(files.indexOf(pinned), 1));
	const open = selected === undefined ? files[0]?.id : selected;
	return <>
		<View style={styles.summary}>
			<Scenery dim />
			<Text style={styles.kicker}>MINISTRY OF POWER</Text>
			<Text accessibilityRole="header" style={styles.title}>{files.length} of {GOVERNMENT_LOGS.length} files recovered</Text>
			<ProgressBar value={files.length} max={GOVERNMENT_LOGS.length} color={colors.violet}
				label={next ? 'Next report at Milestone ' + milestoneLabel(next.milestone) : 'All reports declassified'} />
		</View>
		{files.some(file => file.id === 'pomodoro-blueprint') && <NightShift milestone={milestone} archive />}
		<TabStrip tabs={[{ id: 'latest', label: 'Latest first' }, { id: 'first', label: 'From the start' }]} value={order}
			onChange={nextOrder => { setOrder(nextOrder); setSelected(undefined); }} />
		<View style={styles.list}>
			{files.map(file => {
				const expanded = file.id === open;
				return <View key={file.id} style={expanded && styles.active}>
					<CuePressable cue={expanded ? 'tap' : 'select'} accessibilityRole="button" accessibilityState={{ expanded }}
						accessibilityLabel={'Milestone ' + milestoneLabel(file.milestone) + ', ' + file.title}
						style={styles.row} onPress={() => setSelected(expanded ? null : file.id)}>
						<Text style={styles.number}>M{milestoneLabel(file.milestone)}</Text>
						<Text style={styles.name}>{file.title}</Text>
						<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={expanded ? colors.gold : colors.muted} />
					</CuePressable>
					{expanded && <View style={styles.file}>
						<ReportText file={file} />
					</View>}
				</View>;
			})}
		</View>
	</>;
}

const styles = StyleSheet.create({
	summary: { backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 5, overflow: 'hidden' },
	kicker: { color: colors.gold, fontSize: 11, fontFamily: appFonts.semibold, letterSpacing: 1.2 },
	title: { fontFamily: appFonts.display, fontSize: 26, color: colors.ink },
	list: { borderRadius: 18, backgroundColor: colors.surface, overflow: 'hidden' },
	active: { backgroundColor: colors.surfaceRaised },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 54, padding: 14, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
	number: { color: colors.gold, fontFamily: appFonts.mono, minWidth: 36, fontSize: 13 },
	name: { color: colors.ink, flex: 1, fontFamily: appFonts.semibold, fontSize: 15 },
	file: { paddingHorizontal: 16, paddingBottom: 18, gap: 10 },
});
