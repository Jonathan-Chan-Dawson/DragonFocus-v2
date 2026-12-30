import { shopBoosts } from '@/data/production-data/special-production';
import { ItemIcon } from './icons/ItemIcon';
import { InfoTip } from '@/components/ui/InfoTip';
import { decimal, formatDecimal } from '@/utils/decimal';
import { type UpgradeTab } from './lair-tabs';
import { styles } from './lair.styles';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { AMPLIFIER_EFFICIENCY_UPGRADES, PRODUCERS, PRODUCER_GLOBAL_UPGRADES, PRODUCER_UPGRADES } from '@/data/production-data';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { getEvolutionSerumCost, getProducerDisplayName, getQuantumGrowthCost } from '@/store/store-production/createProducerSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { calculateExponentialGrowth } from '@/data/calculations/formula-production';
import { formatPurchaseCosts } from './LairPurchaseButton';
import { Text, View } from 'react-native';
import { ItemList } from './ItemList';
import { CrimsonHeart } from './CrimsonHeart';
import { DarkEnergyBalance } from './DarkEnergyBalance';
import { useShallow } from 'zustand/react/shallow';

const producerTypeOne = [...PRODUCER_UPGRADES.filter(item => item.id.endsWith('-core-upgrade')), ...PRODUCER_GLOBAL_UPGRADES];
const producerTypeTwo = PRODUCER_UPGRADES.filter(item => item.id.endsWith('-special-upgrade'));

export function Upgrades({ tab }: { tab: UpgradeTab }) {
	const mnemosyne = useProductionStore(state => state.levels.mnemosyne ?? 0);
	if (tab === 'heart') return <CrimsonHeart />;
	if (tab === 'evolution') return <Evolution />;
	const items =
		tab === 'amplifier' ? AMPLIFIER_EFFICIENCY_UPGRADES
		: tab === 'producer1' ? producerTypeOne
		: tab === 'producer2' ? producerTypeTwo
		: tab === 'boosts' ? shopBoosts(mnemosyne)
		: [];
	return (
		<>
			{tab === 'boosts' && <Text style={uiStyles.muted}>Choose boosts in Focus on Earth. Dual and Trio activate automatically.</Text>}
			{tab === 'amplifier' && <DarkEnergyBalance detail="Collect rewards from completed goals on Earth." />}
			{tab === 'producer1' && <DarkEnergyBalance detail="Type I strengthens output and durability. After Armageddon, reactivate paid core levels with Energy alone." />}
			{tab === 'producer2' && <DarkEnergyBalance detail="Every 10 levels doubles the stat bonus. For the Fuser, it doubles output. Metamorphosis bonuses stay separate." />}
			<ItemList items={items} />
		</>
	);
}

function Evolution() {
	const producerStore = useProductionStore(state => state.producerStore);
	const effects = useProductionStore(state => state.effects);
	const resources = useWorldStore(useShallow(({ resourceStore: { resources } }) => ({
		plasma: resources.plasma, darkPlasma: resources.darkPlasma, quarks: resources.quarks, anomaly: resources.anomaly,
	})));
	const transformed = Object.values(producerStore.progress).filter(progress => progress.metamorphosed).length;
	return (
		<View style={styles.itemList}>
			{PRODUCERS.map(producer => {
				const progress = producerStore.progress[producer.id] ?? { durability: producer.baseDurability * 100, quantumGrowths: 0, evolutions: 0, metamorphosed: false };
				const growth = getQuantumGrowthCost(producer, progress.quantumGrowths);
				const growthCost = { [growth.plasmaResource]: growth.plasma, [growth.quarkResource]: growth.quarks };
				const serumCost = getEvolutionSerumCost(producer, progress.evolutions + 1);
				const required = (progress.evolutions + 1) * producer.evolution.requiredGrowths;
				const morph = producer.metamorphosis;
				const morphCost = { [morph.cost.resource]: calculateExponentialGrowth(morph.cost, transformed) };
				const evolutionFactor = progress.metamorphosed ? producer.evolution.metamorphosedProductionMultiplier : producer.evolution.productionMultiplier;
				const name = getProducerDisplayName(producer, progress);
				return (
					<Card key={producer.id} accent={progress.metamorphosed ? 'gold' : undefined}>
						<SectionTitle title={name} detail={`${progress.quantumGrowths} Quantum Growths · ${progress.evolutions} Evolutions`}
							action={<InfoTip title={name} summary="Growth doubles this building’s output. Every five Growths let you use one more Evolution Serum."
								effect={() => 'Growth ×' + formatDecimal(decimal(producer.quantumGrowth.productionMultiplier).pow(progress.quantumGrowths))
									+ '\nEvolution ×' + formatDecimal(decimal(evolutionFactor).pow(progress.evolutions))
									+ (progress.metamorphosed ? '\nMetamorphosis ×' + morph.productionMultiplier : '')}
								details={'After five Evolutions, Metamorphosis grants damage immunity, multiplies output by 100 and raises every Evolution from ×5 to ×25. ' + morph.specialEffect}>
								<ItemIcon id={producer.id} />
							</InfoTip>} />
						<Text style={uiStyles.muted}>{progress.metamorphosed ? 'Active' : 'After metamorphosis'} · {morph.specialEffect}</Text>
						{!progress.metamorphosed && <Text style={uiStyles.muted}>Permanent damage immunity. All evolutions improve from ×5 to ×25.</Text>}
						{[
							{ label: 'Quantum Growth', factor: producer.quantumGrowth.productionMultiplier, cost: growthCost,
								lock: !effects['signal-chaos'] && 'Requires Signal Chaos', buy: () => producerStore.grow(producer.id) },
							{ label: 'Evolution Serum', factor: evolutionFactor, cost: serumCost,
								lock: !effects['chaos-awakened'] ? 'Requires Awaken Chaos' : progress.quantumGrowths < required && 'Requires ' + required + ' Growths', buy: () => producerStore.evolve(producer.id) },
							...(progress.metamorphosed ? [] : [{ label: 'Metamorphose', factor: morph.productionMultiplier, cost: morphCost,
								lock: !effects['chaos-unleashed'] ? 'Requires Unleash Chaos' : progress.evolutions < 5 && 'Requires 5 Evolutions', buy: () => producerStore.metamorphose(producer.id) }]),
						].map(({ label, factor, cost, lock, buy }) => <View key={label} style={styles.ability}>
							<View style={styles.itemCopy}>
								<Text style={uiStyles.body}>×{factor} output</Text>
								<Text style={uiStyles.muted}>{lock || formatPurchaseCosts(cost)}</Text>
							</View>
							<ActionButton cue={label === 'Quantum Growth' ? 'purchase' : 'awaken'} compact tone="secondary" label={label}
								disabled={!!lock || Object.entries(cost).some(([key, price]) => resources[key as keyof typeof resources].lt(price))} onPress={buy} />
						</View>)}
					</Card>
				);
			})}
		</View>
	);
}
