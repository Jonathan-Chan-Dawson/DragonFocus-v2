import { InfoTip } from '@/components/ui/InfoTip';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { worldMilestone } from '@/data/world-data/milestones';
import { formatDecimal } from '@/utils/decimal';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { focusTime, type focusWeek } from './week';
import { reviewPillars } from './pillars';

const { colors } = dragonTheme;

export function PillarReview({ days, onClose }: { days: ReturnType<typeof focusWeek>; onClose?: () => void }) {
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const showPower = useWorldStore(state => worldMilestone(state) >= 3) && !lockIn;
	const multipliers = useProductionStore(state => state.goalMultiplierStore);
	const goals = useProductivityStore(state => state.goals);
	const { rows, unassigned, shared } = reviewPillars(days, [...goals.incompleteHabits, ...goals.incompleteTasks, ...goals.completed, ...goals.archived]);
	const total = days.reduce((sum, day) => sum + day.seconds, 0);
	return <View style={styles.wrap}>
		<View style={styles.labels}>
			<Text accessibilityRole="header" style={styles.title}>Focus by category</Text>
			<InfoTip title="Goal categories" summary="Tap a category to start planning a session. The bars show your share of focus time."
				details={lockIn ? undefined : 'Collect completed goals to earn XP. At Milestone 3, five collected goals in a category unlock its Dark Energy multiplier. Link it in Lair → Production for a building boost.'} />
		</View>
		{rows.map(row => {
			const time = focusTime(row.seconds);
			return <CuePressable key={row.id} accessibilityRole="button"
				accessibilityLabel={row.name + ', ' + time + ', ' + row.completed + ' done. Plan focus'}
				onPress={() => {
					onClose?.();
					router.navigate({ pathname: '/(_tabs)/earth', params: { tab: 'focus', pillar: row.id } });
				}}
				style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
				<ShellIcon name={row.icon} color={row.tint} size={19} />
				<View style={styles.column}>
					<View style={styles.labels}>
						<Text style={styles.name}>{row.name}</Text>
						{showPower && multipliers.isUnlocked(row.id) && <Text style={styles.place}>×{formatDecimal(multipliers.getDarkEnergyMultiplier(row.id), 3)} Dark Energy</Text>}
						<Text style={styles.caption}>{time}{row.completed > 0 ? ' · ' + row.completed + ' done' : ''}</Text>
					</View>
					<View style={styles.track}>
						<View style={{ height: 4, borderRadius: 2, backgroundColor: row.tint, width: total ? `${Math.min(100, row.seconds / total * 100)}%` : 0 }} />
					</View>
				</View>
				<ShellIcon name="right" size={14} color={colors.muted} />
			</CuePressable>;
		})}
		{unassigned > 0 && <Text style={styles.caption}>{focusTime(unassigned)} uncategorized</Text>}
		{shared && <Text style={styles.caption}>Time is split evenly across linked goals.</Text>}
	</View>;
}

const styles = StyleSheet.create({
	wrap: { gap: 4, marginVertical: 8 },
	title: { fontFamily: appFonts.bold, fontSize: 17, color: colors.ink },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 50, gap: 12, paddingVertical: 6 },
	column: { flex: 1, gap: 6 },
	labels: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between', alignItems: 'baseline' },
	name: { fontFamily: appFonts.medium, fontSize: 14, color: colors.ink },
	place: { fontFamily: appFonts.regular, fontSize: 11, color: colors.muted },
	caption: { fontFamily: appFonts.regular, fontSize: 13, color: colors.muted },
	track: { height: 4, borderRadius: 2, backgroundColor: colors.line },
	pressed: { opacity: 0.68 },
});
