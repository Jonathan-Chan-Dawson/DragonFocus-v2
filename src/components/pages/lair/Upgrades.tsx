import { shopBoosts } from '@/data/production-data/special-production';
import { ItemIcon } from './icons/ItemIcon';
import { type UpgradeTab } from './lair-tabs';
import { styles } from './lair.styles';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { AMPLIFIER_EFFICIENCY_UPGRADES, PRODUCERS, PRODUCER_GLOBAL_UPGRADES, PRODUCER_UPGRADES } from '@/data/production-data';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { getProducerDisplayName } from '@/store/store-production/createProducerSlice';
import { Text, View } from 'react-native';
import { ItemList } from './ItemList';
import { CrimsonHeart } from './CrimsonHeart';
import { DarkEnergyBalance } from './DarkEnergyBalance';

export function Upgrades({ tab }: { tab: UpgradeTab }) {
	const mnemosyne = useProductionStore(state => state.levels.mnemosyne ?? 0);
	if (tab === 'heart') return <CrimsonHeart />;
	if (tab === 'evolution') return <Evolution />;
	const producerTypeOne = [...PRODUCER_UPGRADES.filter(item => item.id.endsWith('-core-upgrade')), ...PRODUCER_GLOBAL_UPGRADES];
	const producerTypeTwo = PRODUCER_UPGRADES.filter(item => item.id.endsWith('-special-upgrade'));
	const items =
		tab === 'amplifier' ? AMPLIFIER_EFFICIENCY_UPGRADES
		: tab === 'producer1' ? producerTypeOne
		: tab === 'producer2' ? producerTypeTwo
		: tab === 'boosts' ? shopBoosts(mnemosyne)
		: [];
	return (
		<>
			{tab === 'boosts' && <Text style={uiStyles.muted}>Choose boosts in Focus on Earth. Dual and Trio activate automatically.</Text>}
			{tab === 'amplifier' && <DarkEnergyBalance detail="Collect Dark Energy from finished goals on Earth." />}
			<ItemList items={items} />
		</>
	);
}

function Evolution() {
	const producerStore = useProductionStore(state => state.producerStore);
	return (
		<View style={styles.itemList}>
			{PRODUCERS.map(producer => {
				const progress = producerStore.progress[producer.id] ?? { durability: producer.baseDurability * 100, quantumGrowths: 0, evolutions: 0, metamorphosed: false };
				return (
					<Card key={producer.id} accent={progress.metamorphosed ? 'gold' : undefined}>
						<SectionTitle action={<ItemIcon id={producer.id} />} title={getProducerDisplayName(producer, progress)} detail={`${progress.quantumGrowths} Quantum Growths · ${progress.evolutions} Evolutions`} />
						<Text style={uiStyles.muted}>{progress.metamorphosed ? 'Active' : 'After metamorphosis'} · {producer.metamorphosis.specialEffect}</Text>
						<View style={uiStyles.wrap}>
							<ActionButton cue="purchase" compact label="Quantum Growth" onPress={() => producerStore.grow(producer.id)} />
							<ActionButton cue="awaken" compact tone="secondary" label="Evolution Serum" onPress={() => producerStore.evolve(producer.id)} />
							<ActionButton cue="awaken" compact tone="danger" disabled={progress.metamorphosed} label={progress.metamorphosed ? 'Metamorphosed' : 'Metamorphose'} onPress={() => producerStore.metamorphose(producer.id)} />
						</View>
					</Card>
				);
			})}
		</View>
	);
}
