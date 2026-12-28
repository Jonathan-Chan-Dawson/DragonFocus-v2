import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { LairDetails } from './LairDetails';
import { pomodoroMultiplier } from '@/store/store-online-progress/online-progress.formulas';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { Card } from '@/components/ui/DragonUI';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { calculateProgressionPreview, currentAppActivity } from '@/data/calculations/progression-preview';
import { nextQuantityBonus } from '@/store/store-online-progress/createEnergyOnlineSlice';
import { useOnlineProgressStore } from '@/store/store-online-progress/_useOnlineProgressStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal, type Decimal } from '@/utils/decimal';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function FleetMetrics({ kind, wind, owned, contribution }: {
	kind: 'producer' | 'amplifier';
	owned: number;
	wind: boolean;
	contribution?: { amount: Decimal; percent: number };
}) {
	const active = wind && currentAppActivity() === 'pomodoro';
	const next = nextQuantityBonus(kind, owned);
	const producer = kind === 'producer';
	const percent = contribution?.percent ?? 0;
	const share = percent > 0 && percent < 0.1 ? '<0.1' : Number(percent.toFixed(1));
	return <View style={styles.metrics}>
		{wind && <Text style={styles.rate}>{active ? '×2 Pomodoro active' : '×2 during Pomodoros'}</Text>}
		{contribution && <>
			<View style={styles.track}>
				<View style={[styles.share, { width: `${percent}%`, backgroundColor: producer ? colors.blue : colors.violet }]} />
			</View>
			<Text style={styles.rate}>
				{producer ? formatDecimal(contribution.amount, 4) + ' Energy/tick' : '+' + formatDecimal(contribution.amount) + ' boost'}
				<Text style={styles.detail}> · {share}% of {producer ? 'base output' : 'multiplier'}</Text>
			</Text>
		</>}
		<View style={styles.next}>
			<ShellIcon name="growth" size={14} color={colors.gold} />
			<Text style={styles.bonus}>×{next.multiplier} at level {next.level.toLocaleString('en-US')}</Text>
		</View>
	</View>;
}

export function FleetSummary({ quantity, select, amplifier }: {
	quantity: number; select: (value: number) => void; amplifier: boolean;
}) {
	const levels = useProductionStore(state => state.levels);
	const goals = useProductionStore(state => state.goalMultiplierStore.getProductionMultiplier());
	const heart = useProductionSpecialStore(state => state.crimsonHeart);
	const { charge } = heart;
	useProductivityStore(state => state.pomodoro);
	useWorldStore(state => state.resourceStore.resources);
	const { energyPerTick, energyBlocked, activity } = calculateProgressionPreview(charge);
	const online = useOnlineProgressStore.getState();
	const boost = online.calculateAmplification();
	const sessionBoost = pomodoroMultiplier(levels, activity, 'energy-boost', 'dual-boost', 'trio-boost');
	const raw = online.calculateProducerEnergy(WORLD_CONSTANTS.resourceTickSeconds, 1, activity);
	const rate = energyPerTick.times(charge);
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
		<LairDetails icon="heart" label={energyBlocked ? 'Production paused' : formatDecimal(rate) + ' Energy/s'}
			summary={formatDecimal(charge) + ' ticks/s'}>
			<Text style={styles.detail}>Producers supply {formatDecimal(raw, 4)} Energy per tick before global boosts.</Text>
			<Text style={styles.rate}>×{formatDecimal(boost)} amplification · ×{formatDecimal(goals, 3)} linked goals · ×{formatDecimal(sessionBoost)} session boosts</Text>
			<Text style={styles.detail}>A Pomodoro charges the Heart toward {formatDecimal(heart.getTargetCharge('pomodoro'))} ticks/s. The stopwatch targets {formatDecimal(heart.getTargetCharge('pomodoro-break'))} ticks/s.</Text>
		</LairDetails>
		{!energyBlocked && rate.eq(0) && <Text style={styles.detail}>{raw.eq(0) ? 'Buy a producer to turn Heart ticks into Energy.' : 'Start a focus session to charge the Heart.'}</Text>}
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
	track: { height: 4, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line, marginVertical: 2 },
	share: { height: 4, borderRadius: 3 },
	metrics: { gap: 3, marginTop: 3 },
	detail: { color: colors.muted, fontSize: 11, fontFamily: appFonts.medium },
	rate: { color: colors.blue, fontSize: 11, fontFamily: appFonts.semibold },
	next: { flexDirection: 'row', alignItems: 'center', gap: 5 },
	bonus: { fontFamily: appFonts.semibold, fontSize: 11, color: colors.gold, flexShrink: 1 },
});
