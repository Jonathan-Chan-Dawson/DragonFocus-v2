import { StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { uiStyles } from '@/components/ui/DragonUI';
import { InfoTip } from '@/components/ui/InfoTip';
import { clickerEffect } from './item-help';
import { dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { useProductionStore, type ProductionStoreState } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { ClickerDefinition } from '@/types/production.types';
import type { SpendableResourceId } from '@/types/resources.types';
import { formatDecimal } from '@/utils/decimal';
import { ItemIcon } from './icons/ItemIcon';
import { styles } from './lair.styles';
import { LairPurchaseButton, formatPurchaseCosts } from './LairPurchaseButton';

export function ClickerList({ items }: { items: readonly ClickerDefinition[] }) {
	const reverse = useAppStore(state => state.reverseItemLayout);
	const visible = useProductionStore(useShallow(state => items.filter(item => state.isItemUnlocked(item.id))));
	if (!visible.length) return null;
	return <View style={local.list}>
		{visible.map((item, index) => <Clicker key={item.id} item={item} reverse={reverse} first={!index} />)}
	</View>;
}

function Clicker({ item, reverse, first }: { item: ClickerDefinition; reverse: boolean; first: boolean }) {
	const level = useProductionStore(state => state.levels[item.id] ?? 0);
	const getCosts = useProductionStore(state => state.getCosts);
	const maxed = item.maxLevel !== undefined && level >= item.maxLevel;
	const costs = maxed ? undefined : getCosts(item.id, 1);
	return <View style={[local.row, !first && local.divider]}>
		<View style={[styles.itemRow, reverse && styles.itemRowReversed]}>
			<InfoTip title={item.name} summary={item.description} effect={() => clickerEffect(item)}
				details="Clicker upgrades survive Armageddon and Transcension.">
				<ItemIcon id={item.id} />
			</InfoTip>
			<View style={styles.itemCopy}>
				<View style={local.heading}>
					<Text style={styles.itemName}>{item.name}</Text>
					<Text style={maxed ? styles.maxedText : styles.itemLevel}>
						{maxed ? 'MAX' : 'Lv. ' + formatDecimal(level, 0) + (item.maxLevel ? ' / ' + item.maxLevel : '')}
					</Text>
				</View>
				<Text style={uiStyles.muted}>{item.description}</Text>
			</View>
		</View>
		{costs && <View style={[local.purchase, reverse && styles.itemRowReversed]}>
			<Text style={styles.cost}>{formatPurchaseCosts(costs) || 'No cost'}</Text>
			<BuyClicker item={item} costs={costs} />
		</View>}
	</View>;
}

// Only re-render the button when the balance crosses the purchase threshold.
// The store checks ownership, unlocks and the current price again at purchase.
function BuyClicker({ item, costs }: { item: ClickerDefinition; costs: ReturnType<ProductionStoreState['getCosts']> }) {
	const purchase = useProductionStore(state => state.purchase);
	const affordable = useWorldStore(state => Object.entries(costs).every(([resource, amount]) =>
		state.resourceStore.resources[resource as SpendableResourceId].gte(amount)));
	return <LairPurchaseButton itemName={item.name} compact label={item.maxLevel === 1 ? 'Unlock' : 'Buy 1'}
		disabled={!affordable} costs={costs} onPress={() => purchase(item.id, 1)} />;
}

const { colors, space, radius } = dragonTheme;
const local = StyleSheet.create({
	list: { backgroundColor: colors.surface, paddingHorizontal: space.md, borderRadius: radius.medium },
	row: { paddingVertical: space.md, gap: space.sm },
	divider: { borderTopWidth: 1, borderTopColor: colors.line },
	heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: space.sm },
	purchase: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
});
