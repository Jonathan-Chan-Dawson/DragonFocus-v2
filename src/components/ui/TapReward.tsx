import { InfoTip } from '@/components/ui/InfoTip';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { playCue } from '@/audio/cues';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { createTapBurst, type TapTotal } from '@/features/tap-burst';
import { flushSaves, simulation } from '@/store/persistence';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';

export function useTapReward(animate: () => void) {
	const [total, report] = useState<TapTotal>();
	const burst = useMemo(() => createTapBurst(value => {
		report(value);
		void flushSaves();
	}, () => {
		playCue('gather');
		animate();
	}), [animate]);
	useEffect(() => () => { burst.dispose(); void flushSaves(); }, [burst]);
	const gather = useCallback((action: () => string | { energy: string; fury: string } | undefined) => {
		const value = simulation(action, () => false);
		if (value === undefined) return false;
		if (typeof value === 'string') burst.add(value);
		else burst.add(value.energy, value.fury);
		return true;
	}, [burst]);
	return { total, gather };
}

const { colors } = dragonTheme;
export function ResourceTotal({ resource }: { resource: 'energy' | 'population' }) {
	const value = useWorldStore(state => formatDecimal(state.resourceStore.resources[resource], resource === 'population' ? 3 : 2, 'short'));
	const energy = resource === 'energy';
	return <View style={styles.metric}>
		<InfoTip plain title={energy ? "Energy" : "Population"} summary={energy ? "Tap your dragon or run producers during focus. Spend Energy on buildings and upgrades." : "Tap Earth to grow your population. Focus sessions also bring new residents."} effect={value + (energy ? " Energy available" : " residents")} details={energy ? "Spending Energy keeps your lifetime milestone progress." : undefined}><ShellIcon name={energy ? 'energy' : 'people'} color={energy ? colors.gold : colors.blue} size={17} /></InfoTip>
		<Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
		<Text style={styles.label}>{energy ? 'Energy' : 'Population'}</Text>
	</View>;
}

export function TapGain({ total, energy = false }: { total?: TapTotal; energy?: boolean }) {
	const reduced = useReducedMotion();
	if (!total) return null;
	return <Animated.View entering={reduced ? undefined : FadeInDown.duration(150)} exiting={reduced ? undefined : FadeOutUp.duration(180)}
		pointerEvents="none" style={styles.gain}>
		<ShellIcon name={energy ? 'energy' : 'people'} color={colors.gold} size={16} />
		<Text style={styles.number} numberOfLines={1}>+{formatDecimal(total.gain, 2, 'short')}{energy ? ' Energy' : ''}</Text>
	</Animated.View>;
}
const styles = StyleSheet.create({
	metric: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 5,
		backgroundColor: '#100A1BDB', borderRadius: 18, maxWidth: '100%' },
	amount: { fontSize: 19, color: colors.ink, fontFamily: appFonts.bold, flexShrink: 1 },
	label: { fontSize: 13, color: colors.muted, fontFamily: appFonts.medium },
	gain: { position: 'absolute', zIndex: 3, top: '15%', flexDirection: 'row', alignItems: 'center', gap: 4,
		backgroundColor: '#160C23F5', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: '#FFCC7EB0' },
	number: { fontSize: 15, color: colors.gold, fontFamily: appFonts.bold },
});
