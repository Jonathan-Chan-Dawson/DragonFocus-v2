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
	const goalMultiplier = useProductionStore(state => state.goalMultiplierStore.getProductionMultiplier());
	if (tab === 'special') return <SpecialProduction />;
	if (tab === 'goals') return <>
		<DarkEnergyBalance detail={`×${formatDecimal(goalMultiplier)} from goals. Link an archetype to Amplifiers for 10 Dark Energy until Transcension.`} />
		<GoalMultiplierList />
	</>;
	const amplifier = tab === 'amplifiers';
	return <>
		<FleetSummary amplifier={amplifier} quantity={quantity} select={setQuantity} />
		{amplifier && <DarkEnergyBalance detail="Reach level 5 on an Amplifier to reveal the next. Upgrade efficiency with Dark Energy." />}
		<ItemList key={tab} items={amplifier ? AMPLIFIERS : PRODUCERS} quantity={quantity} />
	</>;
}
