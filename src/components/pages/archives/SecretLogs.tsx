import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ProgressBar } from '@/components/ui/DragonUI';
import { Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { GOVERNMENT_LOGS } from '@/data/world-data/government-logs';
import { milestoneLabel } from '@/data/world-data/milestones';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function SecretLogs({ milestone }: { milestone: number }) {
	const files = GOVERNMENT_LOGS.filter(file => file.milestone <= milestone);
	const next = GOVERNMENT_LOGS[files.length];
	const [selected, setSelected] = useState<string | null>();
	const open = selected === undefined ? files[files.length - 1]?.id : selected;
	return <>
		<View style={styles.summary}>
			<Scenery dim />
			<Text style={styles.kicker}>GOVERNMENT ARCHIVE</Text>
			<Text accessibilityRole="header" style={styles.title}>{files.length} of {GOVERNMENT_LOGS.length} files open</Text>
			<ProgressBar value={files.length} max={GOVERNMENT_LOGS.length} color={colors.violet}
				label={next ? 'Next report at Milestone ' + milestoneLabel(next.milestone) : 'All reports declassified'} />
		</View>
		<View style={styles.list}>
			{files.reverse().map(file => {
				const expanded = file.id === open;
				return <View key={file.id} style={expanded && styles.active}>
					<CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
						accessibilityLabel={'Milestone ' + milestoneLabel(file.milestone) + ', ' + file.title}
						style={styles.row} onPress={() => setSelected(expanded ? null : file.id)}>
						<Text style={styles.number}>M{milestoneLabel(file.milestone)}</Text>
						<Text style={styles.name}>{file.title}</Text>
						<ShellIcon name={expanded ? 'up' : 'down'} size={16} color={expanded ? colors.gold : colors.muted} />
					</CuePressable>
					{expanded && <View style={styles.file}>
						<Text style={styles.body}>{file.body}</Text>
						{file.unlock && <Text style={styles.hint}>{file.unlock}</Text>}
					</View>}
				</View>;
			})}
		</View>
	</>;
}

const styles = StyleSheet.create({
	summary: { backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 5, overflow: 'hidden' },
	kicker: { color: colors.gold, fontSize: 11, fontFamily: appFonts.semibold, letterSpacing: 1.2 },
	title: { fontFamily: appFonts.bold, fontSize: 22, color: colors.ink },
	list: { borderRadius: 18, backgroundColor: colors.surface, overflow: 'hidden' },
	active: { backgroundColor: colors.surfaceRaised },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 54, padding: 14, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
	number: { color: colors.gold, fontFamily: appFonts.mono, minWidth: 36, fontSize: 13 },
	name: { color: colors.ink, flex: 1, fontFamily: appFonts.semibold, fontSize: 15 },
	file: { paddingHorizontal: 16, paddingBottom: 18, gap: 10 },
	body: { fontFamily: appFonts.regular, color: colors.ink, fontSize: 14, lineHeight: 23 },
	hint: { fontFamily: appFonts.medium, color: colors.gold, fontSize: 13, lineHeight: 20 },
});
