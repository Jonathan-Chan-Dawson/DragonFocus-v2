import { ShellIcon, type ShellIconName } from './ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { displayFuryStage } from '@/components/ui/fury-display';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { milestoneForEnergy } from '@/data/world-data/milestones';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

const { colors, space } = dragonTheme;

type MetricEntry = { id: string; label: string; value: string; icon: ShellIconName; color: string; description: string };

export function PrimaryMetricsPanel() {
	const { shards, fury, furyThreshold, angerShields, getFuryBand } = useWorldStore(useShallow(state => ({
		shards: state.resourceStore.resources.shards,
		fury: state.resourceStore.resources.fury,
		furyThreshold: state.resourceStore.dragon.furyThreshold,
		angerShields: state.dragonStore.angerShields,
		getFuryBand: state.dragonStore.getFuryBand,
	})));
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const heart = useProductionSpecialStore(useShallow(state => ({ charge: state.crimsonHeart.charge, getMaximumCharge: state.crimsonHeart.getMaximumCharge })));
	const [selectedId, setSelectedId] = useState<string>();
	const furyStage = displayFuryStage(getFuryBand(), angerShields);
	const heartMultiplier = Math.max(0, heart.charge);
	const maximumHeart = heart.getMaximumCharge();
	const entries: readonly MetricEntry[] = [
		{ id: 'shards', label: 'Shards', value: formatDecimal(shards), icon: 'shard', color: colors.gold, description: 'Crimson Shards buy Black Market goods, selected permanent unlocks, and defenses such as Anger Shields.' },
		...(milestone >= 0.25 ? [
			{ id: 'heart', label: 'Heart', value: `${formatDecimal(heartMultiplier, 2)}/s`, icon: 'heart', color: colors.crimsonBright, description: `The Heart is currently driving ${formatDecimal(heartMultiplier, 3)} ticks each real second. It can reach ${maximumHeart.toFixed(1)} ticks per second. It affects Energy, Population, Special Generation, Chaos Energy and Fury.` },
			{ id: 'fury', label: 'Fury', value: `${furyStage} · ${formatDecimal(fury)}`, icon: 'fire', color: '#FFB5A7', description: `The dragon is ${furyStage} at ${formatDecimal(fury)} / ${formatDecimal(furyThreshold)} Fury. Shields can keep the stage Calm. Angry and Critical Fury stop Population growth and cause losses.` },
		] as const : []),
	];
	const selectedEntry = entries.find(entry => entry.id === selectedId);

	return (
		<View style={styles.panel}>
			<View style={styles.grid}>
				{entries.map(entry => (
					<CuePressable
						key={entry.id}
						accessibilityRole="button"
						accessibilityLabel={`${entry.label}, ${entry.value}`}
						accessibilityState={{ expanded: selectedId === entry.id }}
						onPress={() => setSelectedId(current => current === entry.id ? undefined : entry.id)}
						style={[styles.item, selectedId === entry.id && { borderBottomColor: entry.color }, selectedId === entry.id && styles.selected]}>
						<ShellIcon name={entry.icon} color={entry.color} size={18} />
						<View style={styles.copy}>
							<Text numberOfLines={2} adjustsFontSizeToFit style={styles.label}>{entry.label}</Text>
							<Text numberOfLines={1} adjustsFontSizeToFit style={[styles.value, { color: entry.color }]}>{entry.value}</Text>
						</View>
					</CuePressable>
				))}
			</View>
			{selectedEntry ?
				<Animated.View entering={FadeInDown.duration(180)} style={styles.description}>
					<Text style={[styles.descriptionTitle, { color: selectedEntry.color }]}>{selectedEntry.label}</Text>
					<Text style={styles.descriptionText}>{selectedEntry.description}</Text>
				</Animated.View>
			: null}
		</View>
	);
}

const styles = StyleSheet.create({
	panel: { minHeight: 42, borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.xs },
	grid: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch', gap: 3 },
	item: { flex: 1, minWidth: 0, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 1, paddingVertical: 2, borderRadius: 8, borderBottomWidth: 2, borderBottomColor: 'transparent' },
	selected: { backgroundColor: colors.canvasRaised },
	copy: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 1 },
	label: { width: '100%', color: colors.muted, fontFamily: appFonts.medium, fontSize: 10, lineHeight: 15, letterSpacing: 0.2, textTransform: 'uppercase' },
	value: { width: '100%', fontFamily: appFonts.bold, fontSize: 12 },
	description: { borderTopColor: colors.line, borderTopWidth: 1, marginTop: space.xs, paddingTop: space.sm, paddingBottom: space.xs },
	descriptionTitle: { fontFamily: appFonts.bold, fontSize: 12 },
	descriptionText: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18, marginTop: 2 },
});
