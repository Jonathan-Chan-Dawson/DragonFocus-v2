import { InfoTip } from '@/components/ui/InfoTip';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ProgressBar } from '@/components/ui/DragonUI';
import { dragonTheme, appFonts } from '@/constants/dragon-theme';
import type { ResetTarget } from '@/store/store-prestige/progression';
import { formatDecimal } from '@/utils/decimal';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function ResetProgress({ targets }: { targets: ResetTarget[] }) {
	return <View style={styles.group}>{targets.map(item => <View key={item.label} style={styles.target}>
		<View style={styles.line}>
			<InfoTip plain title={item.label}
				summary={item.scope === 'era' ? 'Counts since your last Transcension.' : item.scope === 'lifetime' ? 'Counts all Energy ever earned, including spent Energy.' : 'Counts what you earned since your last reset, including what you spent.'}
				effect={item.met ? 'Requirement met' : formatDecimal(item.goal.minus(item.current)) + ' still needed'}>
				<ShellIcon name={item.met ? 'check' : 'growth'} size={16} color={item.met ? colors.green : colors.gold} />
			</InfoTip>
			<Text style={styles.label}>{item.label}</Text>
			<Text style={styles.value}>{formatDecimal(item.current)} / {formatDecimal(item.goal)}</Text>
		</View>
		{!item.met && <ProgressBar value={item.percent} color={colors.gold} />}
	</View>)}</View>;
}

const styles = StyleSheet.create({
	group: { gap: 12 },
	target: { gap: 5 },
	line: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' },
	label: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, flexGrow: 1 },
	value: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
});
