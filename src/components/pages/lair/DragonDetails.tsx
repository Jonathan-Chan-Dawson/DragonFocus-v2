import { CenteredDialog } from '@/components/ui/CenteredDialog';
import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { canNameDragon, formatDragonAge, growthStages, stageLabel } from '@/data/world-data/dragon-growth';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { tapFury } from '@/store/store-world/createDragonSlice';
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
	return <CenteredDialog title={kind === 'stage' ? stageLabel(stage) : 'Dragon’s Fury'}
		icon={kind === 'stage' ? 'lair' : 'fire'} maxWidth={420} onClose={close}
		dismissOnBackdrop={!name.trim() || name.trim() === saved}>
		{kind === 'stage' ? <>
			<Text style={uiStyles.body}>{next ? next.label + ' at ' + formatDragonAge(next.minimumAgeDays) + ' of dragon age. Time grows your dragon. Age boosts speed it up.' : 'Your dragon has reached its final form.'}</Text>
			{naming ? <TextInput accessibilityLabel="Dragon name" placeholder="Name your dragon" placeholderTextColor={dragonTheme.colors.muted}
				style={styles.field} maxLength={32} value={name} onChangeText={setName} />
				: <Text style={uiStyles.muted}>Naming unlocks at Great Wyrm · 365 days.</Text>}
		</> : <>
			<Text style={uiStyles.body}>{fury ? 'Tapping riles your dragon up (+' + formatFury(fury) + ' Fury). Overdue goals add Fury. Focus calms it.' : 'Fury is paused in this mode.'}</Text>
			<Text style={uiStyles.muted}>{level >= 9 ? 'Less Angry Clicks is fully upgraded.' : 'Less Angry Clicks reduces tap Fury and boosts base tap Energy. Unlock it with Double Clicks Lv. 1.'}</Text>
		</>}
		{naming && !!name.trim() && name.trim() !== saved && <ActionButton label="Save name" onPress={() => {
			if (useWorldStore.getState().dragonStore.renameDragon(name)) close();
		}} />}
	</CenteredDialog>;
}

const { colors } = dragonTheme;
const styles = StyleSheet.create({
	field: { color: colors.ink, padding: 12, fontSize: 16, backgroundColor: colors.canvas, borderRadius: 12 },
});
