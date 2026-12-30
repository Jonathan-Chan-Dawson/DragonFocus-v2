import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { canNameDragon, growthStages, stageLabel } from '@/data/world-data/dragon-growth';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { tapFury } from '@/store/store-world/createDragonSlice';
import { formatDecimal } from '@/utils/decimal';
import { formatFury } from './format-fury';

export function DragonDetails({ kind, close }: { kind: 'stage' | 'fury'; close: () => void }) {
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const saved = useWorldStore(state => state.resourceStore.dragon.name);
	const [name, setName] = useState(saved === WORLD_CONSTANTS.dragon.defaultName ? '' : saved);
	const next = growthStages[growthStages.findIndex(item => item.id === stage) + 1];
	const level = useProductionStore(state => state.levels['less-angry-clicks'] ?? 0);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const fury = tapFury(level, mode).toNumber();
	const naming = kind === 'stage' && canNameDragon(stage);
	return <Modal transparent animationType="fade" onRequestClose={close}>
		<ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.screen}>
			<Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
			<View style={styles.card}>
				<Text style={styles.title}>{kind === 'stage' ? stageLabel(stage) : 'Dragon’s Fury'}</Text>
				{kind === 'stage' ? <>
					<Text style={uiStyles.body}>{next ? next.label + ' at ' + formatDecimal(next.energy) + ' lifetime Energy. Taps, focus and buildings count. Spending never sets you back.' : 'Your dragon has reached its final form.'}</Text>
					{naming ? <TextInput accessibilityLabel="Dragon name" placeholder="Name your dragon" placeholderTextColor={dragonTheme.colors.muted}
						style={styles.field} maxLength={32} value={name} onChangeText={setName} />
						: <Text style={uiStyles.muted}>Naming unlocks at Great Wyrm · Milestone 35.</Text>}
				</> : <>
					<Text style={uiStyles.body}>{fury ? 'Tapping riles your dragon up (+' + formatFury(fury) + ' Fury). Overdue goals add Fury. Focus calms it.' : 'Fury is paused in this mode.'}</Text>
					<Text style={uiStyles.muted}>{level >= 9 ? 'Less Angry Clicks is fully upgraded.' : 'Less Angry Clicks reduces tap Fury. Unlock it with Double Clicks Lv. 1.'}</Text>
				</>}
				{naming && !!name.trim() && name.trim() !== saved && <ActionButton label="Save name" onPress={() => {
					if (useWorldStore.getState().dragonStore.renameDragon(name)) close();
				}} />}
				<ActionButton tone="quiet" label="Close" onPress={close} />
			</View>
		</ScrollView>
	</Modal>;
}

const { colors } = dragonTheme;
const styles = StyleSheet.create({
	screen: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#080510B8' },
	card: { padding: 20, gap: 14, backgroundColor: colors.surface, borderRadius: 20, borderColor: colors.line, borderWidth: 1, maxWidth: 420, width: '100%' },
	title: { fontFamily: appFonts.display, fontSize: 22, color: colors.gold },
	field: { color: colors.ink, padding: 12, fontSize: 16, backgroundColor: colors.canvas, borderRadius: 12 },
});
