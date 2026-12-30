import { InfoTip } from '@/components/ui/InfoTip';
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
import { useIsFocused } from 'expo-router';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal, type Decimal } from '@/utils/decimal';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function FleetMetrics({ kind, wind, owned, amount, share }: {
	kind: 'producer' | 'amplifier';
	owned: number;
	wind: boolean;
	amount?: string;
	share?: string;
}) {
	const active = useProductivityStore(() => wind && currentAppActivity() === 'pomodoro');
	const next = nextQuantityBonus(kind, owned);
	const producer = kind === 'producer';
	const percent = share === '<0.1' ? 0.1 : Number(share ?? 0);
	return <View style={styles.metrics}>
		{wind && <Text style={styles.rate}>{active ? '×2 Pomodoro active' : '×2 during Pomodoros'}</Text>}
		{amount && <>
			<View style={styles.track}>
				<View style={[styles.share, { width: `${percent}%`, backgroundColor: producer ? colors.blue : colors.violet }]} />
			</View>
			<Text style={styles.rate}>
				{producer ? amount + ' Energy/tick' : '+' + amount + ' boost'}
				<Text style={styles.detail}> · {share}% of {producer ? 'base output' : 'multiplier'}</Text>
			</Text>
		</>}
		<View style={styles.next}>
			<InfoTip plain title="Quantity bonus" summary={producer ? "Owning more of this producer multiplies its output." : "Owning more of this amplifier increases its boost."} effect={'Level ' + owned + ' → ' + next.level + ' · ×' + next.multiplier} details="Bonuses stack. Selling below a threshold removes that bonus until you buy back the levels."><ShellIcon name="growth" size={14} color={colors.gold} /></InfoTip>
			<Text style={styles.bonus}>{(next.level - owned).toLocaleString('en-US')} more for ×{next.multiplier} at level {next.level.toLocaleString('en-US')}</Text>
		</View>
	</View>;
}

export function FleetSummary({ quantity, select, amplifier }: {
	quantity: number; select: (value: number) => void; amplifier: boolean;
}) {
	useProductionStore(state => state.levels);
	useProductionStore(state => state.goalMultiplierStore.getProductionMultiplier());
	const charge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	useProductivityStore(state => state.pomodoro);
	const focused = useIsFocused();
	useWorldStore(state => focused ? state.resourceStore.resources : undefined);
	const { energyPerTick, energyBlocked } = calculateProgressionPreview(charge);
	const online = useOnlineProgressStore.getState();
	const boost = online.calculateAmplification();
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
		<LairDetails icon="heart" label={energyBlocked ? 'Production paused' : 'Production details'}
			summary={formatDecimal(charge) + ' ticks/s'}>
			<FleetBreakdown energyPerTick={energyPerTick} boost={boost} charge={charge} />
		</LairDetails>
		{!energyBlocked && rate.eq(0) && <Text style={styles.detail}>{energyPerTick.eq(0) ? 'Buy a producer to turn Heart ticks into Energy.' : 'Start a focus session to charge the Heart.'}</Text>}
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

function FleetBreakdown({ energyPerTick, boost, charge }: { energyPerTick: Decimal; boost: Decimal; charge: number }) {
	const { levels, goalMultiplierStore } = useProductionStore.getState();
	const goals = goalMultiplierStore.getProductionMultiplier();
	const heart = useProductionSpecialStore.getState().crimsonHeart;
	const activity = currentAppActivity();
	const online = useOnlineProgressStore.getState();
	const sessionBoost = pomodoroMultiplier(levels, activity, 'energy-boost', 'dual-boost', 'trio-boost');
	const raw = online.calculateProducerEnergy(WORLD_CONSTANTS.resourceTickSeconds, 1, activity);
	const rate = energyPerTick.times(charge);
	const subtotal = raw.times(boost).times(goals).times(sessionBoost);
	const other = energyPerTick.gt(0) && subtotal.gt(0) ? energyPerTick.div(subtotal) : undefined;
	return <>
		<View style={styles.breakdown}>
			{[
				['Producer Energy per tick', formatDecimal(raw, 4)],
				['Amplifiers', '×' + formatDecimal(boost, 3)],
				['Linked goals', '×' + formatDecimal(goals, 3)],
				['Session boosts', '×' + formatDecimal(sessionBoost, 3)],
				...(other && Math.abs(other.toNumber() - 1) > 0.00001 ? [['Other active effects', '×' + formatDecimal(other, 4)]] : []),
				['Energy per second', formatDecimal(rate, 4)],
			].map(([name, value]) => <View key={name} style={styles.line}>
				<Text style={styles.detail}>{name}</Text>
				<Text style={styles.factor}>{value}</Text>
			</View>)}
		</View>
		<Text style={styles.detail}>A Pomodoro charges the Heart toward {formatDecimal(heart.getTargetCharge('pomodoro'))} ticks/s. The stopwatch targets {formatDecimal(heart.getTargetCharge('pomodoro-break'))} ticks/s.</Text>

	</>;
}

const styles = StyleSheet.create({
	summary: { gap: 6, padding: 13, borderRadius: 18 },
	line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
	breakdown: { gap: 6, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.line },
	factor: { color: colors.gold, fontSize: 12, fontFamily: appFonts.mono },
	cell: { flexGrow: 1, flexBasis: 115 },
	caption: { color: colors.muted, fontSize: 12, fontFamily: appFonts.medium },
	total: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 20 },
	options: { backgroundColor: colors.canvas, borderRadius: 13, flexDirection: 'row', padding: 3, marginTop: 4, flexWrap: 'wrap' },
	option: { flexGrow: 1, minWidth: 44, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 10, paddingHorizontal: 3 },
	choice: { color: colors.muted, fontSize: 12, fontFamily: appFonts.semibold },
	selected: { backgroundColor: colors.surfaceRaised },
	track: { height: 4, borderRadius: 3, overflow: 'hidden', backgroundColor: colors.line, marginVertical: 2 },
	share: { height: 4, borderRadius: 3 },
	metrics: { gap: 3, marginTop: 3 },
	detail: { color: colors.muted, fontSize: 12, fontFamily: appFonts.medium },
	rate: { color: colors.ink, fontSize: 12, fontFamily: appFonts.semibold },
	next: { flexDirection: 'row', alignItems: 'center', gap: 5 },
	bonus: { fontFamily: appFonts.medium, fontSize: 12, color: colors.gold, flexShrink: 1 },
});
