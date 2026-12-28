import { ActionButton, Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { displayFuryStage } from '@/components/ui/fury-display';
import { ClickerList } from '@/components/pages/lair/ClickerList';
import { styles } from '@/components/pages/earth/earth.styles';
import { dragonTheme } from '@/constants/dragon-theme';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { EARTH_CLICKERS } from '@/data/production-data';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { formatDecimal } from '@/utils/decimal';
import { useState } from 'react';
import { Text, View } from 'react-native';

const { colors } = dragonTheme;

export function WorldDetails() {
	const numberFormat = useAppStore(state => state.numberFormat);
	const heroFormat = numberFormat === 'scientific' ? 'scientific' : 'long';
	const resources = useWorldStore(state => state.resourceStore.resources);
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const angerShields = useWorldStore(state => state.dragonStore.angerShields);
	const getFuryBand = useWorldStore(state => state.dragonStore.getFuryBand);
	const deaths = useWorldStore(state => state.resourceStore.populationDead);
	const hostiles = useWorldStore(state => state.populationStore);
	const heartCharge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const progression = calculateProgressionPreview(heartCharge);
	const furyBand = getFuryBand();
	const furyStage = displayFuryStage(furyBand, angerShields);
	const furyThreshold = dragon.furyThreshold.toNumber();
	const [showFury, setShowFury] = useState(false);
	return (
		<>
			<Card style={styles.populationCard}>
				<View style={styles.populationRow}>
					<View>
						<Text style={styles.metricLabel}>Population</Text>
						<Text style={styles.population}>{formatDecimal(resources.population, 2, heroFormat)}</Text>
					</View>
					<View style={styles.deathColumn}>
						<Text style={styles.metricLabel}>Recorded deaths</Text>
						<Text style={styles.deaths}>{formatDecimal(deaths, 2, heroFormat)}</Text>
					</View>
				</View>
				{hostiles.zombies.gt(0) || hostiles.cyborgs.gt(0) ?
					<Text style={uiStyles.muted}>
						Zombies {formatDecimal(hostiles.zombies, 2, heroFormat)} · Cyborgs {formatDecimal(hostiles.cyborgs, 2, heroFormat)}
					</Text>
				:	null}
				{progression.heartTicksPerSecond <= 0 ?
					<View style={styles.heartWarning}>
						<Text style={styles.heartWarningTitle}>Crimson Heart inactive</Text>
						<Text style={styles.heartWarningText}>Start a focus session to recharge the Heart.</Text>
					</View>
				: 		<View style={styles.generationStats}>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Population / tick</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.populationPerTick, 2, heroFormat)}</Text>
						</View>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Heart ticks / second</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.heartTicksPerSecond, 3, heroFormat)}</Text>
						</View>
					</View>}
			</Card>
			<Card accent="crimson">
				<SectionTitle title="Dragon’s Fury" detail={`${angerShields.toFixed(0)} / ${formatDecimal(furyThreshold, 0)} shields`} />
				<ProgressBar value={resources.fury.toNumber()} max={furyThreshold} color={colors.crimsonBright} label={`${furyStage} · ${formatDecimal(resources.fury)} / ${formatDecimal(furyThreshold, 0)} Fury`} />
				<ActionButton compact tone="quiet" label={showFury ? "Hide Fury guide" : "How Fury works"} accessibilityState={{ expanded: showFury }} onPress={() => setShowFury(!showFury)} />
				{showFury && <>
				<Text style={uiStyles.muted}>Focus lowers Fury. Missed goals raise it. Shields absorb Fury and keep the dragon calm.</Text>
					<Text style={uiStyles.muted}>At {formatDecimal(furyThreshold)} Fury, Energy stops and Population falls. At {formatDecimal(furyThreshold * 2)}, the loss doubles. Crossing the Fury cap triggers Supernova.</Text>
				</>}
				{furyBand === 'supernova' ? <Text style={styles.furyDanger}>Supernova took your dragon. Return to the Nexus.</Text> : null}
			</Card>
			<Card accent="blue">
				<SectionTitle title="Earth Clickers" detail="Keep these upgrades through both resets." />
				<Text style={uiStyles.muted}>Raise your base gain from 1 million to 1 billion people per tap.</Text>
				<Text style={uiStyles.muted}>Buy a level of the newest clicker to reveal the next one.</Text>
			</Card>
			<ClickerList items={EARTH_CLICKERS} />
		</>
	);
}
