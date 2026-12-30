import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { ResourceAmounts } from '@/types/resources.types';
import { formatDecimal } from '@/utils/decimal';
import type Decimal from 'break_infinity.js';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

const resourceNames: Record<string, string> = {
	energy: 'Energy',
	darkEnergy: 'Dark Energy',
	plasma: 'Plasma',
	darkPlasma: 'Dark Plasma',
	anomaly: 'Anomaly',
	shards: 'Shards',
	quarks: 'Quarks',
};

type PurchaseCosts = Partial<Record<string, Decimal>>;

export const formatPurchaseCosts = (costs: PurchaseCosts) => Object.entries(costs)
	.filter(([, amount]) => amount && !amount.eq(0))
	.map(([resource, amount]) => `${formatDecimal(amount!)} ${resourceNames[resource] ?? resource}`)
	.join(' · ');

export const missingPurchaseCosts = (costs: PurchaseCosts, resources: ResourceAmounts) => Object.entries(costs)
	.flatMap(([resource, amount]) => {
		if (!amount) return [];
		const current = resources[resource as keyof ResourceAmounts];
		if (!current || current.gte(amount)) return [];
		return [`Need ${formatDecimal(amount.minus(current))} more ${resourceNames[resource] ?? resource}`];
	});

type PurchaseButtonProps = {
	label: string;
	itemName?: string;
	compact?: boolean;
	disabled?: boolean;
	onPress: () => boolean;
} & ({ costs: PurchaseCosts; missing?: never } | { missing: readonly string[]; costs?: never });

export function LairPurchaseButton({ label, itemName, compact = false, disabled = false, missing, costs, onPress }: PurchaseButtonProps) {
	const [visible, setVisible] = useState(false);
	return (
		<>
			<ActionButton accessibilityLabel={itemName ? label + ', ' + itemName : label} cue="purchase" compact={compact} label={label} disabled={disabled} onDisabledPress={() => setVisible(true)} onPress={onPress} />
			{visible && <Modal transparent animationType="fade" onRequestClose={() => setVisible(false)}>
				<CuePressable style={styles.scrim} onPress={() => setVisible(false)}>
					<CuePressable cue={false} style={styles.dialog} onPress={event => event.stopPropagation()}>
						<Text style={styles.title}>{disabled ? 'Cannot purchase yet' : 'Ready to purchase'}</Text>
						<Text style={uiStyles.muted}>{itemName || 'Purchase requirements'}</Text>
						<Requirements costs={costs} missing={missing} disabled={disabled} />
						<ActionButton compact label="Close" onPress={() => setVisible(false)} />
					</CuePressable>
				</CuePressable>
			</Modal>}
		</>
	);
}

// Only an open purchase dialog needs to track live balances.
function Requirements({ costs, missing, disabled }: Pick<PurchaseButtonProps, 'costs' | 'missing' | 'disabled'>) {
	const resources = useWorldStore(state => costs ? state.resourceStore.resources : undefined);
	const reason = resources && costs ? missingPurchaseCosts(costs, resources) : missing;
	return <View style={styles.requirements}>
		{reason?.length ? reason.map(requirement => <Text key={requirement} style={styles.requirement}>• {requirement}</Text>)
			: disabled && <Text style={styles.requirement}>This purchase is not available right now.</Text>}
	</View>;
}

const styles = StyleSheet.create({
	scrim: { flex: 1, backgroundColor: '#050308E8', justifyContent: 'center', padding: space.lg },
	dialog: { backgroundColor: colors.canvasRaised, borderColor: colors.lineStrong, borderWidth: 1, borderRadius: radius.large, width: '100%', maxWidth: 440, alignSelf: 'center', padding: space.lg, gap: space.md },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 19 },
	requirements: { gap: space.xs },
	requirement: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, lineHeight: 19 },
});
