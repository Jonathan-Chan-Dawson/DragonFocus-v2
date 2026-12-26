import { styles } from '@/components/pages/focus/focus-session.styles';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { Card, ProgressBar } from '@/components/ui/DragonUI';
import { Text } from 'react-native';

export function SessionStats() {
	const { colors } = dragonTheme;
	const pomodoro = useProductivityStore(state => state.pomodoro);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const gameMode = useWorldStore(state => state.optionsStore.gameMode);
	const heart = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const maximumHeart = useProductionSpecialStore(state => state.crimsonHeart.getMaximumCharge());
	const liveGains = sessionGains(pomodoro.sessionStartResources, resources);
	return <Card style={styles.goals}>
		<ProgressBar value={heart} max={Math.max(0.1, maximumHeart)} color={colors.crimsonBright} label={`Crimson Heart · ${heart.toFixed(1)} / ${maximumHeart.toFixed(1)} charge`} />
		{gameMode !== 'lock-in' && <Text style={styles.reward}>Session gains · {formatGains(liveGains)}</Text>}
		{gameMode !== 'lock-in' && pomodoro.activeBoostIds.length > 0 && <Text style={styles.boosts}>Active boosts · {pomodoro.activeBoostIds.join(' · ')}</Text>}
	</Card>;
}

const sessionGains = (start: { energy: string; darkEnergy: string; plasma: string; chaosEnergy: string; shards: string; population: string }, current: { energy: ReturnType<typeof decimal>; darkEnergy: ReturnType<typeof decimal>; plasma: ReturnType<typeof decimal>; chaosEnergy: ReturnType<typeof decimal>; shards: ReturnType<typeof decimal>; population: ReturnType<typeof decimal> }) => ({
	energy: current.energy.minus(start.energy).max(0),
	darkEnergy: current.darkEnergy.minus(start.darkEnergy).max(0),
	plasma: current.plasma.minus(start.plasma).max(0),
	chaosEnergy: current.chaosEnergy.minus(start.chaosEnergy).max(0),
	shards: current.shards.minus(start.shards).max(0),
	population: current.population.minus(start.population).max(0),
});

const formatGains = (gains: ReturnType<typeof sessionGains>) => {
	const entries = [
		['Energy', gains.energy],
		['Dark Energy', gains.darkEnergy],
		['Plasma', gains.plasma],
		['Chaos', gains.chaosEnergy],
		['Shards', gains.shards],
		['Population', gains.population],
	] as const;
	const positive = entries.filter(([, value]) => value.gt(0));
	return positive.length ? positive.map(([label, value]) => `${label} +${formatDecimal(value)}`).join(' · ') : 'none yet';
};
