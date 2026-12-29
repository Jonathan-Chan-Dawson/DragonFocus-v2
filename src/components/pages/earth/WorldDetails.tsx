import { Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { displayFuryStage } from '@/components/ui/fury-display';
import { ClickerList } from '@/components/pages/lair/ClickerList';
import { styles } from '@/components/pages/earth/earth.styles';
import { dragonTheme } from '@/constants/dragon-theme';
import { EARTH_CLICKERS } from '@/data/production-data';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { Text } from 'react-native';

const { colors } = dragonTheme;

export function WorldDetails() {
	return <>
		<SectionTitle title="Earth upgrades" detail="Each upgrade strengthens your tap and survives both resets." />
		<ClickerList items={EARTH_CLICKERS} />
		<FuryStatus />
	</>;
}

function FuryStatus() {
	const fury = useWorldStore(state => state.resourceStore.resources.fury.toNumber());
	const furyThreshold = useWorldStore(state => state.resourceStore.dragon.furyThreshold.toNumber());
	const angerShields = useWorldStore(state => state.dragonStore.angerShields);
	const furyBand = useWorldStore(state => state.dragonStore.getFuryBand());
	const furyStage = displayFuryStage(furyBand, angerShields);
	return <Card accent="crimson">
		<SectionTitle title="Dragon’s Fury" detail={angerShields.toFixed(0) + ' shields'} />
		<ProgressBar value={fury} max={furyThreshold} color={colors.crimsonBright}
			label={`${furyStage} · ${formatDecimal(fury)} / ${formatDecimal(furyThreshold, 0)} Fury`} />
		{furyBand === 'supernova'
			? <Text style={styles.furyDanger}>Supernova took your dragon. Return to the Nexus.</Text>
			: <Text style={uiStyles.muted}>Focus calms the dragon. At {formatDecimal(furyThreshold)} Fury, Energy stops and the population falls.</Text>}
	</Card>;
}
