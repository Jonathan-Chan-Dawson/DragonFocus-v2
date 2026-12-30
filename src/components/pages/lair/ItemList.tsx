import { producerActivity } from './producer-activity';
import { producerPatrons, specialInterval } from '@/data/calculations/producer-bonuses';
import { producerDiscovery } from './producer-discovery';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ItemIcon } from './icons/ItemIcon';
import { itemDetails, itemEffect } from './item-help';
import { InfoTip } from '@/components/ui/InfoTip';
import { CuePressable } from '@/components/ui/CuePressable';
import { LairPurchaseButton, formatPurchaseCosts } from './LairPurchaseButton';
import { styles } from './lair.styles';
import { ActionButton, Card, ProgressBar, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { currentAppActivity } from '@/data/calculations/progression-preview';
import { AMPLIFIER_UNLOCK_LEVEL } from '@/data/production-data';
import { milestoneLabel } from '@/data/world-data/milestones';
import { fleetContributions } from '@/store/store-online-progress/createEnergyOnlineSlice';
import { FleetMetrics } from './FleetMetrics';
import { useProductionStore, type ProductionStoreState } from '@/store/store-production/_useProductionStore';
import { getProducerDisplayName } from '@/store/store-production/createProducerSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import type { ProductionItem, UnlockRequirement } from '@/types/production.types';
import type { ResourceAmounts } from '@/types/resources.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { useIsFocused } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;

type ItemListProps = {
	items: readonly ProductionItem[];
	quantity?: number;
	revealSequentially?: boolean;
	purchaseItem?: (itemId: string, quantity: number) => boolean;
};

function useItemStore() {
	return useProductionStore(
		useShallow(state => ({
			levels: state.levels,
			unlockedItemIds: state.unlockedItemIds,
			producerStore: state.producerStore,
			paidCostLevels: state.paidCostLevels,
			gildedAmplifierIds: state.forgingStore.gildedAmplifierIds,
			forgedDeityIds: state.forgingStore.forgedDeityIds,
			forgedTitanIds: state.forgingStore.forgedTitanIds,
			setForgedTargets: state.forgingStore.setForgedTargets,
			getCosts: state.getCosts,
			isItemUnlocked: state.isItemUnlocked,
			purchase: state.purchase,
			sell: state.sell,
		})),
	);
}

export const ItemList = memo(function ItemList({ items, quantity = 1, revealSequentially = false, purchaseItem }: ItemListProps) {
	const focused = useIsFocused();
	const reverseItemLayout = useAppStore(state => state.reverseItemLayout);
	const store = useItemStore();
	const producers = items[0]?.kind === 'producer';
	// Watch unlock transitions, not every change to age, earned resources or population.
	useProductionStore(useShallow(state => items.map(item => state.isItemUnlocked(item.id))));
	const worldGates = useMemo(() => items.filter(item => item.unlocks?.some(({ metric }) =>
		metric === 'population' || metric === 'resource-earned' || metric === 'resource-amount')), [items]);
	useWorldStore(useShallow(() => focused ? worldGates.map(item => store.isItemUnlocked(item.id)) : []));
	// Producer shares respond to live resources. Static rows and other shops stay independent.
	useWorldStore(state => focused && producers ? state.resourceStore.resources : undefined);
	useProductivityStore(state => focused && producers ? state.pomodoro : undefined);
	const [showEarlier, setShowEarlier] = useState(false);
	const known = (id: string) => (store.levels[id] ?? 0) > 0 || store.unlockedItemIds.includes(id);
	const contributions = items[0]?.kind === 'producer' || items[0]?.kind === 'amplifier' ? fleetContributions(currentAppActivity()) : undefined;
	const discovery = items[0]?.kind === 'producer' ? producerDiscovery(items, store.isItemUnlocked, known) : undefined;
	const firstLockedIndex = discovery ? -1 : items.findIndex(item => !store.isItemUnlocked(item.id));
	const visibleItems = discovery ? discovery.active : revealSequentially
		? items.filter((_, index) => index === 0 || (store.levels[items[index - 1]!.id] ?? 0) > 0)
		: items.filter((item, index) => store.isItemUnlocked(item.id) || index === firstLockedIndex);
	const blueprint = (item: ProductionItem, next = false) => (
		<Blueprint key={item.id} item={item} previous={items[items.indexOf(item) - 1]} next={next} />
	);
	return (
		<View style={styles.itemList}>
			{visibleItems.map(item => {
				if (!discovery && !store.isItemUnlocked(item.id)) return blueprint(item);
				const contribution = (item.kind === 'producer' ? contributions?.producers : contributions?.amplifiers)?.[item.id];
				const activity = item.kind === 'producer' && 'baseProduction' in item ? producerActivity(item, store.levels[item.id + '-special-upgrade'] ?? 0) : undefined;
				return <ItemRow key={item.id} item={item} quantity={quantity} store={store} reverseItemLayout={reverseItemLayout}
					activity={activity} amount={contribution && formatDecimal(contribution.amount, producers ? 4 : 2)}
					globalBonus={contribution?.globalBonus && formatDecimal(contribution.globalBonus, 4)}
					share={contribution && formatShare(contribution.percent)} purchaseItem={purchaseItem} />;
			})}
			{discovery?.next && blueprint(discovery.next, true)}
			{!!discovery?.earlier.length && <>
				<CuePressable accessibilityRole="button" accessibilityState={{ expanded: showEarlier }} onPress={() => setShowEarlier(!showEarlier)} style={styles.earlier}>
					<ShellIcon name="lock" size={16} color={colors.muted} />
					<Text style={styles.blueprintRequirementLabel}>Earlier blueprints ({discovery.earlier.length})</Text>
					<ShellIcon name={showEarlier ? 'up' : 'down'} size={16} color={colors.muted} />
				</CuePressable>
				{showEarlier && discovery.earlier.map(item => blueprint(item))}
			</>}
		</View>
	);
});

const formatShare = (percent: number) => percent > 0 && percent < 0.1 ? '<0.1' : String(Number(percent.toFixed(1)));

type ItemRowProps = Pick<ItemListProps, 'purchaseItem'> & {
	item: ProductionItem;
	store: ReturnType<typeof useItemStore>;
	quantity: number;
	reverseItemLayout: boolean;
	activity?: string;
	globalBonus?: string;
	amount?: string;
	share?: string;
};

const ItemRow = memo(function ItemRow({ item, store, quantity, reverseItemLayout, activity, amount, share, globalBonus, purchaseItem }: ItemRowProps) {
	const level = store.levels[item.id] ?? 0;
	const patron = producerPatrons[item.id];
	const selectCount = useMemo(() => {
		if (quantity !== 999) return () => quantity;
		// A balance tick rarely changes MAX. Only repeat the search outside the current price range.
		let count = -1;
		let floor: ReturnType<ProductionStoreState['getCosts']> = {};
		let ceiling: ReturnType<ProductionStoreState['getCosts']> = {};
		return (resources: ResourceAmounts) => {
			if (count < 0 || !affordable(floor, resources) || (count < 1_000_000 && affordable(ceiling, resources))) {
				count = maximumAffordable(store, item.id, resources);
				floor = count ? store.getCosts(item.id, count) : {};
				ceiling = store.getCosts(item.id, count + 1);
			}
			return count;
		};
	}, [item.id, store, quantity]);
	const requestedCount = useWorldStore(state => selectCount(state.resourceStore.resources));
	const remainingLevels = item.maxLevel === undefined ? Number.POSITIVE_INFINITY : Math.max(0, item.maxLevel - level);
	const count = Math.min(requestedCount, remainingLevels);
	const costs = store.getCosts(item.id, Math.max(1, count));
	const maxed = remainingLevels === 0;
	const progress = store.producerStore.progress[item.id];
	const producer = item.kind === 'producer' && 'baseProduction' in item ? item : undefined;
	const repairs = producer ? Math.min(count, store.producerStore.destroyedLevels[item.id] ?? 0, Math.max(0, (store.producerStore.bestLevels[item.id] ?? level) - level)) : 0;
	const forgeTarget = item.kind === 'deity' ? 'deity' : item.kind === 'titan' ? 'titan' : undefined;
	const forgeLevel = forgeTarget ? (store.levels[forgeTarget === 'deity' ? 'olympian-cyclopes-forge' : 'titan-cyclopes-forge'] ?? 0) : 0;
	const forgedIds = forgeTarget === 'deity' ? store.forgedDeityIds : store.forgedTitanIds;
	const forged = forgedIds.includes(item.id);
	const forgeSlotsFull = !forged && forgedIds.length >= Math.min(3, forgeLevel);
	const name = progress && producer ? getProducerDisplayName(producer, progress) : item.name;
	return (
		<Card style={styles.itemCard}>
			<View style={[styles.itemRow, reverseItemLayout && styles.itemRowReversed]}>
				<InfoTip title={name} summary={item.description} details={itemDetails(item, level)} effect={() => itemEffect(item)}>
					<ItemIcon id={item.id} />
				</InfoTip>
				<View style={styles.itemCopy}>
					<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.itemLevel}>
						LEVEL {level.toLocaleString('en-US')}{item.maxLevel === undefined ? '' : ` / ${item.maxLevel.toLocaleString('en-US')}`}
					</Text>
					<Text style={styles.itemName}>{name}</Text>
					<Text style={uiStyles.muted}>
						{activity ?? item.description}
					</Text>
					{patron && store.levels[patron] > 0 && <Text style={styles.metric}>×2 from {patron.charAt(0).toUpperCase() + patron.slice(1)}</Text>}
					{globalBonus && <Text style={styles.metric}>Metamorphosis · ×{globalBonus} to all producers</Text>}
					{item.id.endsWith('-special-upgrade') && <Text style={styles.metric}>
						×2 {item.id === 'deity-powered-fuser-special-upgrade' ? 'Fuser output' : 'stat bonus'} at level {(Math.floor(level / specialInterval) + 1) * specialInterval}
					</Text>}
					{producer && level === 0 && <Text style={styles.metric}>Base · {formatDecimal(producer.baseProduction)} Energy every {producer.tickInterval} ticks</Text>}
					{repairs > 0 && <Text style={styles.metric}>Restores {repairs} damaged {repairs === 1 ? 'level' : 'levels'}</Text>}
					{(item.kind === 'producer' || item.kind === 'amplifier') &&
						<FleetMetrics kind={item.kind} owned={level} wind={item.id === 'wind-turbine'} amount={amount} share={share} />}
				</View>
			</View>
			<View style={[styles.purchaseRow, reverseItemLayout && styles.itemRowReversed]}>
				<Text style={styles.cost}>{maxed ? 'Maximum level reached' : formatPurchaseCosts(costs) || 'Free'}</Text>
				<View style={styles.itemActions}>
					{maxed ? null : <BuyItem item={item} level={level} quantity={quantity} count={count} costs={costs} purchase={purchaseItem ?? store.purchase} />}
					{level > 0 && (item.kind === 'producer' || item.kind === 'amplifier') ?
						<ActionButton cue="purchase" compact tone="quiet" label="Sell 1" accessibilityLabel={`Sell one ${item.name} for a 50% refund`} onPress={() => store.sell(item.id, 1)} />
					:	null}
					{forgeTarget && level > 0 && forgeLevel > 0 ?
						<ActionButton
							compact
							tone={forged ? 'secondary' : 'quiet'}
							disabled={forgeSlotsFull}
							label={forged ? 'Forged' : forgeSlotsFull ? 'Forge slots full' : 'Forge'}
							onPress={() => store.setForgedTargets(forgeTarget, forged ? forgedIds.filter(id => id !== item.id) : [...forgedIds, item.id])}
						/>
					:	null}
				</View>
			</View>
		</Card>
	);
});

function BuyItem({ item, level, quantity, count, costs, purchase }: {
	item: ProductionItem;
	level: number;
	quantity: number;
	count: number;
	costs: ReturnType<ProductionStoreState['getCosts']>;
	purchase: NonNullable<ItemListProps['purchaseItem']>;
}) {
	const enabled = useWorldStore(state => affordable(costs, state.resourceStore.resources));
	const label = item.kind === 'deity' || item.kind === 'titan'
		? level > 0 ? 'Upgrade' : 'Summon'
		: item.maxLevel === 1 ? 'Unlock'
		: quantity === 999 ? `Buy MAX (${count.toLocaleString('en-US')})`
		: `Buy ${count.toLocaleString('en-US')}`;
	return <LairPurchaseButton compact itemName={item.name} label={label} costs={costs}
		disabled={!count || !enabled} onPress={() => purchase(item.id, count)} />;
}

const Blueprint = memo(function Blueprint({ item, previous, next }: { item: ProductionItem; previous?: ProductionItem; next: boolean }) {
	const store = useProductionStore(useShallow(state => ({
		levels: state.levels,
		unlockedItemIds: state.unlockedItemIds,
		unlockState: state.unlockState,
		effects: state.effects,
		getItem: state.getItem,
	})));
	const requirements: UnlockRequirement[] = [
		...(item.kind === 'amplifier' && previous ? [{ metric: 'owned-item' as const, itemId: previous.id, amount: AMPLIFIER_UNLOCK_LEVEL }] : []),
		...(item.unlocks ?? []),
	];
	useWorldStore(useShallow(({ resourceStore }) => requirements.map(({ metric, resource = 'energy' }) => {
		if (metric === 'population') return resourceStore.resources.population;
		if (metric === 'resource-amount') return resourceStore.resources[resource];
		if (metric === 'resource-earned') return resourceStore.totalAllTime[resource];
	})));
	const { resources, totalAllTime } = useWorldStore.getState().resourceStore;
	const level = store.levels[item.id] ?? 0;
	const pending = requirements.map(requirement => ({
		...blueprintRequirementProgress(requirement, store, resources, totalAllTime),
		binary: requirement.metric === 'check-out' || requirement.metric === 'check-in',
	})).filter(entry => entry.progress < 100);
	return <Card style={styles.blueprintCard}>
		<View style={styles.blueprintHeader}>
			<InfoTip title={next ? 'Unknown building' : item.name}
				summary={next ? 'Meet all discovery requirements to reveal this building.' : item.description}
				effect={pending.map(entry => entry.label + (entry.binary ? '' : ' · ' + entry.value)).join('\n') || 'Unlock the preceding discovery.'}>
				<ItemIcon id={item.id} locked />
			</InfoTip>
			<View style={styles.blueprintCopy}>
				<Text style={styles.lockedLabel}>{next ? 'NEXT DISCOVERY · LOCKED' : level ? 'LOCKED · LEVEL ' + level.toLocaleString('en-US') : 'LOCKED'}</Text>
				<Text style={styles.lockedName}>{next ? 'Unknown building' : item.name}</Text>
			</View>
		</View>
		{pending.length ? pending.map(({ label, value, progress, binary }) => {
			return <View key={label} style={styles.blueprintRequirement}>
				<View style={styles.blueprintRequirementRow}>
					<Text style={styles.blueprintRequirementLabel}>{label}</Text>
					{!binary && <Text style={styles.blueprintRequirementProgress}>{value}</Text>}
				</View>
				{!binary && <ProgressBar value={progress} color={colors.violet} />}
			</View>;
		}) : <Text style={styles.blueprintRequirementLabel}>Unlock the preceding discovery.</Text>}
	</Card>;
});

type BlueprintProgressStore = Pick<ProductionStoreState, 'levels' | 'unlockedItemIds' | 'unlockState' | 'effects' | 'getItem'>;

const blueprintRequirementProgress = (requirement: UnlockRequirement, store: BlueprintProgressStore, resources: ResourceAmounts, totalAllTime: ResourceAmounts) => {
	const target = Math.max(1, requirement.amount ?? 1);
	const progress = (current: number | string, required = target) => decimal(current).div(required || 1).max(0).min(1).times(100).toNumber();
	const count = (label: string, current: number | string, required = target) => ({ label, value: `${formatDecimal(current)} / ${formatDecimal(required)}`, progress: progress(current, required) });
	const complete = (label: string, done: boolean) => ({ label, value: done ? 'Complete' : '0 / 1', progress: done ? 100 : 0 });
	const resource = requirement.resource ?? 'energy';
	const resourceName = resource.replace(/([A-Z])/g, ' $1').replace(/^./, character => character.toUpperCase());
	switch (requirement.metric) {
		case 'milestone':
			return { label: `Reach Milestone ${milestoneLabel(requirement.amount ?? 0)}`, value: `${milestoneLabel(store.unlockState.milestone)} / ${milestoneLabel(requirement.amount ?? 0)}`, progress: progress(store.unlockState.milestone, requirement.amount ?? 0) };
		case 'check-in': return complete("Complete today’s check-in", store.unlockState.checkInCompleted);
		case 'check-out': return complete("Complete today’s check-out", store.unlockState.checkOutCompleted);
		case 'pomodoro-minutes': return count('Total Pomodoro focus minutes', store.unlockState.pomodoroMinutes);
		case 'pomodoro-sessions': return count('Completed Pomodoro sessions', store.unlockState.pomodoroSessions);
		case 'completed-goals': return count('Completed goals', store.unlockState.completedGoals);
		case 'completed-habits': return count('Completed habits', store.unlockState.completedHabits);
		case 'completed-tasks': return count('Completed tasks', store.unlockState.completedTasks);
		case 'population': return count('Current Population', resources.population.toString());
		case 'dragon-age': return count('Dragon age in days', store.unlockState.dragonAge);
		case 'dark-energy-earned': return count('Dark Energy earned', store.unlockState.darkEnergyEarned);
		case 'plasma-earned': return count('Plasma earned', store.unlockState.plasmaEarned);
		case 'resource-earned': return count(`${resourceName} earned all-time`, totalAllTime[resource].toString());
		case 'resource-amount': return count(`Current ${resourceName}`, resources[resource].toString());
		case 'owned-producer':
		case 'owned-item': {
			const itemId = requirement.itemId ?? '';
			return count(`${store.getItem(itemId)?.name ?? itemId.replaceAll('-', ' ')} item level`, store.levels[itemId] ?? 0);
		}
		case 'unlocked-item': {
			const itemId = requirement.itemId ?? '';
			return complete(`${store.getItem(itemId)?.name ?? itemId.replaceAll('-', ' ')} previously unlocked`, store.unlockedItemIds.includes(itemId));
		}
		case 'armageddons': return count('Armageddons committed', store.unlockState.armageddons);
		case 'transcensions': return count('Transcensions committed', store.unlockState.transcensions);
		case 'pantheon-members': {
			const members = Object.entries(store.levels).filter(([id, level]) => level > 0 && ['deity', 'titan'].includes(store.getItem(id)?.kind ?? '')).length;
			return count('Summoned Pantheon members', members);
		}
		case 'titan-equivalents': {
			const equivalents = Object.entries(store.levels).reduce((total, [id, level]) => total + (store.getItem(id)?.kind === 'titan' ? level : 0), 0);
			return count('Titan-equivalent levels', equivalents);
		}
		case 'effect': return complete(`Activate ${(requirement.effectId ?? 'required effect').replaceAll('-', ' ')}`, Boolean(requirement.effectId && store.effects[requirement.effectId]));
	}
};

const affordable = (costs: ReturnType<ProductionStoreState['getCosts']>, resources: ResourceAmounts) =>
	Object.entries(costs).every(([resource, cost]) => resources[resource as keyof ResourceAmounts].gte(cost));

const maximumAffordable = (store: Pick<ProductionStoreState, 'getCosts'>, itemId: string, resources: ResourceAmounts) => {
	const canAfford = (quantity: number) => affordable(store.getCosts(itemId, quantity), resources);
	if (!canAfford(1)) return 0;
	let low = 1;
	let high = 2;
	while (high < 1_000_000 && canAfford(high)) {
		low = high;
		high *= 2;
	}
	high = Math.min(high, 1_000_000);
	while (low + 1 < high) {
		const middle = Math.floor((low + high) / 2);
		if (canAfford(middle)) low = middle;
		else high = middle;
	}
	return canAfford(high) ? high : low;
};
