import { type ProductionTab } from './lair-tabs';
import { AMPLIFIERS, PRODUCERS } from '@/data/production-data';
import { FleetSummary } from './FleetMetrics';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { formatDecimal } from '@/utils/decimal';
import { useState } from 'react';
import { ItemList } from './ItemList';
import { GoalMultiplierList } from './GoalMultiplierList';
import { DarkEnergyBalance } from './DarkEnergyBalance';
import { SpecialProduction } from './SpecialProduction';

export function Production({ tab }: { tab: ProductionTab }) {
	const [quantity, setQuantity] = useState(1);
	const goalMultiplier = useProductionStore(state => tab === 'goals' ? state.goalMultiplierStore.getProductionMultiplier() : 1);
	if (tab === 'special') return <SpecialProduction />;
	if (tab === 'goals') return <>
		<DarkEnergyBalance detail={`Linked goals · ×${formatDecimal(goalMultiplier)} production. Collect goal rewards to earn XP.`} />
		<GoalMultiplierList />
	</>;
	const amplifier = tab === 'amplifiers';
	return <>
		<FleetSummary amplifier={amplifier} quantity={quantity} select={setQuantity} />
		<ItemList key={tab} items={amplifier ? AMPLIFIERS : PRODUCERS} quantity={quantity} />
	</>;
}
