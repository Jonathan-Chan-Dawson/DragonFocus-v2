import { ShellIcon } from './ShellIcon';
import { spellTypeIcon } from '@/components/app-shell/spell-icons';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

export function EffectsPanel() {
	const active = useProductionSpecialStore(state => state.spells.activeSpells);
	if (!active.length) return null;
	return (
		<View style={styles.panel}>
			<View style={styles.panelContent}>
				<ScrollView horizontal style={styles.effectsScroll} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.effects}>
					{active.map(spell => (
						<View key={spell.id} style={styles.effect}>
							<ShellIcon name={spellTypeIcon(spell.spellType)} color={colors.gold} size={15} />
							<Text style={styles.effectName}>{spell.name}</Text>
							<Text style={styles.time}>{formatTime(spell.remainingSeconds)}</Text>
						</View>
					))}
				</ScrollView>
			</View>
		</View>
	);
}

const formatTime = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
		.toString()
		.padStart(2, '0')}`;

const styles = StyleSheet.create({
	panel: { minHeight: 48, justifyContent: 'center', backgroundColor: colors.surface, borderRadius: radius.medium, overflow: 'hidden', marginTop: 4 },
	panelContent: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
	effectsScroll: { flex: 1 },
	effects: { paddingHorizontal: space.md, gap: space.sm, alignItems: 'center' },
	effect: { backgroundColor: colors.crimsonSoft, borderColor: colors.lineStrong, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 8 },
	effectName: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12 },
	time: { color: colors.gold, fontFamily: appFonts.mono, fontSize: 11 },
});
