import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { Card } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { nextQuantityBonus } from '@/store/store-online-progress/createEnergyOnlineSlice';
import { useOnlineProgressStore } from '@/store/store-online-progress/_useOnlineProgressStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal, type Decimal } from '@/utils/decimal';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function FleetMetrics({ kind, owned, contribution }: {
	kind: 'producer' | 'amplifier';
	owned: number;
	contribution?: { amount: Decimal; percent: number };
}) {
	const next = nextQuantityBonus(kind, owned);
	const producer = kind === 'producer';
	const percent = contribution?.percent ?? 0;
	const share = percent > 0 && percent < 0.1 ? '<0.1' : Number(percent.toFixed(1));
	return <View style={styles.metrics}>
		{contribution && <Text style={styles.rate}>
			{producer ? formatDecimal(contribution.amount.times(100)) + ' per 100 ticks' : '+' + formatDecimal(contribution.amount) + ' boost'}
			<Text style={styles.detail}> · {share}% of {producer ? 'output' : 'multiplier'}</Text>
		</Text>}
		<View style={styles.next}>
			<ShellIcon name="growth" size={14} color={colors.gold} />
			<Text style={styles.bonus}>×{next.multiplier} at level {next.level.toLocaleString('en-US')}</Text>
		</View>
	</View>;
}

export function FleetSummary({ quantity, select, amplifier }: {
	quantity: number; select: (value: number) => void; amplifier: boolean;
}) {
	const charge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	useProductionStore(state => state.levels);
	useWorldStore(state => state.resourceStore.resources);
	const { energyPerTick, energyBlocked } = calculateProgressionPreview(charge);
	const boost = useOnlineProgressStore.getState().calculateAmplification();
	return <Card style={styles.summary}>
		<View style={styles.line}>
			<View style={styles.cell}>
				<Text style={styles.caption}>Energy / tick</Text>
				<Text style={styles.total}>{formatDecimal(energyPerTick)}</Text>
			</View>
			<View style={styles.cell}>
				<Text style={styles.caption}>Amplification</Text>
				<Text style={[styles.total, { color: colors.violet }]}>×{formatDecimal(boost)}</Text>
			</View>
		</View>
		<Text style={styles.detail}>{energyBlocked ? 'Production paused' : charge <= 0 ? 'Focus to charge the Heart and start production.' :
			formatDecimal(energyPerTick.times(charge)) + ' Energy/s at ' + formatDecimal(charge) + ' ticks/s'}</Text>
		<View style={styles.options}>
			{[1, 10, 25, 100, 999].map(n => <CuePressable key={n} cue="select" accessibilityRole="button"
				accessibilityLabel={'Buy ' + (n === 999 ? 'maximum' : n) + (amplifier ? ' amplifiers' : ' producers')}
				accessibilityState={{ selected: quantity === n }} onPress={() => select(n)}
				style={({ pressed }) => [styles.option, (quantity === n || pressed) && styles.selected]}>
				<Text style={[styles.choice, quantity === n && { color: colors.gold }]}>{n === 999 ? 'MAX' : '×' + n}</Text>
			</CuePressable>)}
		</View>
	</Card>;
}

const styles = StyleSheet.create({
	summary: { gap: 6, padding: 13, borderRadius: 18 },
	line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	cell: { flexGrow: 1, flexBasis: 115 },
	caption: { color: colors.muted, fontSize: 11, fontFamily: appFonts.medium },
	total: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 18 },
	options: { backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', padding: 3, marginTop: 4, flexWrap: 'wrap' },
	option: { flexGrow: 1, minWidth: 44, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 10, paddingHorizontal: 3 },
	choice: { color: colors.muted, fontSize: 12, fontFamily: appFonts.semibold },
	selected: { backgroundColor: colors.surfaceRaised },
	metrics: { gap: 3, marginTop: 3 },
	detail: { color: colors.muted, fontSize: 11, fontFamily: appFonts.medium },
	rate: { color: colors.blue, fontSize: 11, fontFamily: appFonts.semibold },
	next: { flexDirection: 'row', alignItems: 'center', gap: 5 },
	bonus: { fontFamily: appFonts.semibold, fontSize: 11, color: colors.gold, flexShrink: 1 },
});
