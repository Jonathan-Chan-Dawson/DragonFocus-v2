import { CenteredDialog } from '@/components/ui/CenteredDialog';
import { ShellIcon } from './ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { spellTypeIcon } from '@/components/app-shell/spell-icons';
import { ActionButton } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

const { colors, radius, space } = dragonTheme;

export function SpellBackpack() {
	const { inventory, activate, sell } = useProductionSpecialStore(
		useShallow(state => ({ inventory: state.spells.spellInventory, activate: state.spells.activateSpell, sell: state.spells.sellSpell })),
	);
	const [visible, setVisible] = useState(false);
	const close = () => setVisible(false);

	return (
		<>
			<CuePressable accessibilityRole="button" accessibilityLabel={`Open spell backpack, ${inventory.length} scrolls`} onPress={() => setVisible(true)} style={styles.backpack}>
				<ShellIcon name="backpack" color={colors.gold} size={23} />
				{inventory.length ? <Text style={styles.count}>{inventory.length}</Text> : null}
			</CuePressable>
			<CenteredDialog visible={visible} title="Spell backpack" detail={inventory.length + ' scrolls ready'} icon="backpack" onClose={close}>
				<View style={styles.inventory}>
					{inventory.length ?
						inventory.map(spell => (
							<View key={spell.id} style={styles.inventoryItem}>
								<ShellIcon name={spellTypeIcon(spell.spellType)} color={colors.gold} size={22} />
								<View style={styles.inventoryCopy}>
									<Text style={styles.spellName}>{spell.name}</Text>
									<Text style={styles.muted}>
										{formatTime(spell.durationSeconds)} · sell for {2 ** spell.size} shards
									</Text>
								</View>
								<ActionButton compact label="Use" onPress={() => activate(spell.id)} />
								<ActionButton compact cue="purchase" tone="quiet" label="Sell" onPress={() => sell(spell.id)} />
							</View>
						))
					:	<Text style={styles.empty}>No spell scrolls yet. Open a Snackbox in the Black Market.</Text>}
				</View>
			</CenteredDialog>
		</>
	);
}

const formatTime = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
		.toString()
		.padStart(2, '0')}`;

const styles = StyleSheet.create({
	backpack: { height: 44, width: 44, justifyContent: 'center', alignItems: 'center' },
	count: { position: 'absolute', right: 1, top: 1, color: colors.ink, backgroundColor: colors.crimson, borderRadius: 99, minWidth: 17, paddingHorizontal: 3, textAlign: 'center', fontSize: 9, fontFamily: appFonts.bold },
	muted: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 11 },
	empty: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 13, textAlign: 'center', paddingVertical: 28 },
	inventory: { gap: space.sm },
	inventoryItem: { flexDirection: 'row', gap: space.sm, alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.medium, padding: space.md },
	inventoryCopy: { flex: 1, gap: 2 },
	spellName: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
});
