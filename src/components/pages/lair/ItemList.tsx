import { producerActivity } from './producer-activity';
import { producerDiscovery } from './producer-discovery';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ItemIcon } from './icons/ItemIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { LairPurchaseButton, formatPurchaseCosts, missingPurchaseCosts } from './LairPurchaseButton';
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
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;

export function ItemList({ items, quantity = 1, revealSequentially = false, purchaseItem }: { items: readonly ProductionItem[]; quantity?: number; revealSequentially?: boolean; purchaseItem?: (itemId: string, quantity: number) => boolean }) {
	const reverseItemLayout = useAppStore(state => state.reverseItemLayout);
	const store = useProductionStore(
		useShallow(state => ({
			levels: state.levels,
			unlockedItemIds: state.unlockedItemIds,
			unlockState: state.unlockState,
			effects: state.effects,
			producerStore: state.producerStore,
			forgedDeityIds: state.forgingStore.forgedDeityIds,
			forgedTitanIds: state.forgingStore.forgedTitanIds,
			setForgedTargets: state.forgingStore.setForgedTargets,
			getItem: state.getItem,
			getCosts: state.getCosts,
			canPurchase: state.canPurchase,
			isItemUnlocked: state.isItemUnlocked,
			purchase: state.purchase,
			sell: state.sell,
		})),
	);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const totalAllTime = useWorldStore(state => state.resourceStore.totalAllTime);
	const [showEarlier, setShowEarlier] = useState(false);
	const known = (id: string) => (store.levels[id] ?? 0) > 0 || store.unlockedItemIds.includes(id);
	const contributions = items[0]?.kind === 'producer' || items[0]?.kind === 'amplifier' ? fleetContributions(currentAppActivity()) : undefined;
	const discovery = items[0]?.kind === 'producer' ? producerDiscovery(items, store.isItemUnlocked, known) : undefined;
	const firstLockedIndex = discovery ? -1 : items.findIndex(item => !store.isItemUnlocked(item.id));
	const visibleItems = discovery ? discovery.active : revealSequentially
		? items.filter((_, index) => index === 0 || (store.levels[items[index - 1]!.id] ?? 0) > 0)
		: items.filter((item, index) => store.isItemUnlocked(item.id) || index === firstLockedIndex);
	const blueprint = (item: ProductionItem, next = false) => {
		const index = items.indexOf(item);
		const previous = items[index - 1];
		const requirements: UnlockRequirement[] = [
			...(item.kind === 'amplifier' && previous ? [{ metric: 'owned-item' as const, itemId: previous.id, amount: AMPLIFIER_UNLOCK_LEVEL }] : []),
			...(item.unlocks ?? []),
		];
		const level = store.levels[item.id] ?? 0;
		return <Card key={item.id} style={styles.blueprintCard}>
			<View style={styles.blueprintHeader}>
				<ItemIcon id={item.id} locked />
				<View style={styles.blueprintCopy}>
					<Text style={styles.lockedLabel}>{next ? 'NEXT DISCOVERY · LOCKED' : level ? 'LOCKED · LEVEL ' + level.toLocaleString('en-US') : 'LOCKED'}</Text>
					<Text style={styles.lockedName}>{next ? 'Unknown building' : item.name}</Text>
				</View>
			</View>
			{requirements.length ? requirements.map((requirement, i) => {
				const { label, value, progress } = blueprintRequirementProgress(requirement, store, resources, totalAllTime);
				const binary = requirement.metric === 'check-out' || requirement.metric === 'check-in';
				return <View key={i} style={styles.blueprintRequirement}>
					<View style={styles.blueprintRequirementRow}>
						<Text style={styles.blueprintRequirementLabel}>{label}</Text>
						{!binary && <Text style={styles.blueprintRequirementProgress}>{value}</Text>}
					</View>
					{!binary && <ProgressBar value={progress} color={progress >= 100 ? colors.green : colors.violet} />}
				</View>;
			}) : <Text style={styles.blueprintRequirementLabel}>Unlock the preceding discovery.</Text>}
		</Card>;
	};
	return (
		<View style={styles.itemList}>
			{visibleItems.map((item, index) => {
				const level = store.levels[item.id] ?? 0;
				if (!discovery && !store.isItemUnlocked(item.id)) return blueprint(item);
				const requestedCount = quantity === 999 ? maximumAffordable(store, item.id, resources) : quantity;
				const remainingLevels = item.maxLevel === undefined ? Number.POSITIVE_INFINITY : Math.max(0, item.maxLevel - level);
				const count = Math.min(requestedCount, remainingLevels);
				const costs = store.getCosts(item.id, Math.max(1, count));
				const maxed = remainingLevels === 0;
				const missing = maxed ? ['Maximum level reached.'] : missingPurchaseCosts(costs, resources);
				const progress = store.producerStore.progress[item.id];
				const producer = item.kind === 'producer' && 'baseProduction' in item ? item : undefined;
				const activity = producer && producerActivity(producer, store.levels[item.id + '-special-upgrade'] ?? 0);
				const repairs = producer ? Math.min(count, store.producerStore.destroyedLevels[item.id] ?? 0, Math.max(0, (store.producerStore.bestLevels[item.id] ?? level) - level)) : 0;
				const forgeTarget = item.kind === 'deity' ? 'deity' : item.kind === 'titan' ? 'titan' : undefined;
				const forgeLevel = forgeTarget ? (store.levels[forgeTarget === 'deity' ? 'olympian-cyclopes-forge' : 'titan-cyclopes-forge'] ?? 0) : 0;
				const forgedIds = forgeTarget === 'deity' ? store.forgedDeityIds : store.forgedTitanIds;
				const forged = forgedIds.includes(item.id);
				const forgeSlotsFull = !forged && forgedIds.length >= Math.min(3, forgeLevel);
				return (
					<Animated.View key={item.id} entering={FadeInDown.delay(Math.min(index * 25, 250))}>
						<Card style={styles.itemCard}>
							<View style={[styles.itemRow, reverseItemLayout && styles.itemRowReversed]}>
								<ItemIcon id={item.id} />
								<View style={styles.itemCopy}>
									<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.itemLevel}>
										LEVEL {level.toLocaleString('en-US')}{item.maxLevel === undefined ? '' : ` / ${item.maxLevel.toLocaleString('en-US')}`}
									</Text>
									<Text style={styles.itemName}>
										{progress && producer ? getProducerDisplayName(producer, progress) : item.name}
									</Text>
									<Text style={uiStyles.muted}>
										{activity ?? item.description}
									</Text>
									{producer && level === 0 && <Text style={styles.metric}>Base · {formatDecimal(producer.baseProduction)} Energy every {producer.tickInterval} ticks</Text>}
									{repairs > 0 && <Text style={styles.metric}>Restores {repairs} damaged {repairs === 1 ? 'level' : 'levels'}</Text>}
									{(item.kind === 'energy-upgrade' || item.kind === 'producer-upgrade' || item.kind === 'pomodoro-boost') &&
										<Text style={styles.metric}>{item.persistsOnTranscension ? 'Permanent' : item.persistsOnArmageddon ? 'Lasts until Transcension' : 'Resets at Armageddon'}</Text>}
									{(item.kind === 'producer' || item.kind === 'amplifier') &&
										<FleetMetrics kind={item.kind} owned={level} wind={item.id === 'wind-turbine'} contribution={(item.kind === 'producer' ? contributions?.producers : contributions?.amplifiers)?.[item.id]} />}
								</View>
							</View>
							<View style={[styles.purchaseRow, reverseItemLayout && styles.itemRowReversed]}>
								<Text style={styles.cost}>{maxed ? 'Maximum level reached' : formatPurchaseCosts(costs) || 'Free'}</Text>
								<View style={styles.itemActions}>
									{maxed ? null : <LairPurchaseButton itemName={item.name}
										compact
										label={item.kind === 'deity' || item.kind === 'titan' ? (level > 0 ? 'Upgrade' : 'Summon') : item.maxLevel === 1 ? 'Unlock' : quantity === 999 ? `Buy MAX (${count.toLocaleString('en-US')})` : `Buy ${count.toLocaleString('en-US')}`}
										disabled={!count || !store.canPurchase(item.id) || missing.length > 0}
										missing={missing}
										onPress={() => (purchaseItem ?? store.purchase)(item.id, count)}
									/>}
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
					</Animated.View>
				);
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
}

type BlueprintProgressStore = Pick<ProductionStoreState, 'levels' | 'unlockedItemIds' | 'unlockState' | 'effects' | 'getItem'>;

const blueprintRequirementProgress = (requirement: UnlockRequirement, store: BlueprintProgressStore, resources: ResourceAmounts, totalAllTime: ResourceAmounts) => {
	const target = Math.max(1, requirement.amount ?? 1);
	const progress = (current: number | string, required = target) => decimal(current).div(Math.max(1, required)).max(0).min(1).times(100).toNumber();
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

const maximumAffordable = (store: Pick<ProductionStoreState, 'getCosts'>, itemId: string, resources: ResourceAmounts) => {
	const canAfford = (quantity: number) => Object.entries(store.getCosts(itemId, quantity)).every(([resource, cost]) => resources[resource as keyof ResourceAmounts].gte(cost!));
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
