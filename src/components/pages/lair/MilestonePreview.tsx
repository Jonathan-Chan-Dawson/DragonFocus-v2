import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ProgressBar } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { GOVERNMENT_LOGS } from '@/data/world-data/government-logs';
import { milestoneLabel, milestoneProgress, type MilestoneDefinition } from '@/data/world-data/milestones';
import { formatDecimal, type Decimal } from '@/utils/decimal';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;
const discoveries: Record<number, string> = {
	0.25: 'Production & Crimson Heart', 0.5: 'Dark Energy', 0.75: 'Offline Hoard',
	1: 'Amplifiers & Normal mode', 2: 'Producer upgrades, Hard & Lock-In', 3: 'Goal multipliers, spells & Hard+',
	4: 'Plasma Efficiency', 5: 'Armageddon', 6: 'Quantum Challenges', 7: 'The Deep Grid',
	8: 'Transcension', 9: 'Titan Pantheon', 10: 'Awaken Chaos', 12: 'Unleash Chaos',
	14: 'Outer monuments',
};

export function MilestonePreview({ next, energy }: { next?: MilestoneDefinition; energy: Decimal }) {
	if (!next) return <Text style={styles.title}>All milestones reached · {formatDecimal(energy)} lifetime Energy</Text>;
	const file = GOVERNMENT_LOGS.find(log => log.milestone === next.id);
	return <View style={styles.preview}>
		<View style={styles.row}>
			<Text style={styles.eyebrow}>MILESTONE {milestoneLabel(next.id)}</Text>
			<View style={styles.reward}>
				<ShellIcon name="shard" size={16} color="#FF8992" />
				<Text accessibilityLabel={next.shards + ' Crimson Shards'} style={styles.shards}>+{next.shards.toLocaleString('en-US')}</Text>
			</View>
		</View>
		<Text style={styles.title}>{discoveries[next.id] ?? file?.title ?? 'Crimson Shard cache'}</Text>
		<ProgressBar value={milestoneProgress(energy, next)} color={colors.gold}
			label={formatDecimal(energy) + ' / ' + formatDecimal(next.energy) + ' lifetime Energy'} />
	</View>;
}

const styles = StyleSheet.create({
	preview: { gap: 4 },
	row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 },
	eyebrow: { fontFamily: appFonts.bold, color: colors.gold, fontSize: 11, letterSpacing: 1.2 },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 18 },
	reward: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 12, backgroundColor: colors.crimsonSoft, paddingHorizontal: 8, paddingVertical: 2 },
	shards: { color: '#FF9DA6', fontFamily: appFonts.semibold, fontSize: 12 },
});
