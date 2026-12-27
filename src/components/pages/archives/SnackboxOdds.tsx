import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { snackboxChances, type SpellSnackboxDefinition } from '@/data/world-data/spell-snackboxes';
import { effectiveHecateLevel } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function SnackboxOdds({ box }: { box: SpellSnackboxDefinition }) {
	useProductionStore(state => state.levels);
	useProductionStore(state => state.forgingStore.forgedDeityIds);
	useProductivityStore(state => state.goals.incompleteHabits);
	const level = effectiveHecateLevel();
	return <View style={styles.table}>
		<Text style={styles.caption}>{level > 0 ? 'With Hecate' : 'Standard'} · chance per roll</Text>
		{snackboxChances(box, level).map(({ name, percent }) => <View key={name} style={styles.row}>
			<Text style={styles.name}>{name}</Text>
			<Text style={styles.value}>{percent < 0.01 ? '<0.01' : percent > 99.99 ? '>99.99' : Number(percent.toFixed(2))}%</Text>
		</View>)}
	</View>;
}

const styles = StyleSheet.create({
	table: { gap: 4 },
	caption: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, marginBottom: 3 },
	row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
	name: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 13 },
	value: { color: colors.gold, fontFamily: appFonts.mono, fontSize: 13 },
});
