/** Route-specific presentation for the Earth route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, space } = dragonTheme;

export const styles = StyleSheet.create({
	metricLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
	furyDanger: { color: colors.danger, fontFamily: appFonts.bold, fontSize: 12, textAlign: 'center' },
	command: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm },
	commandLabel: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	timerActions: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, flexWrap: 'wrap' },
	adjustments: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
	statsRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.lg },
	hoardValue: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 18 },
});
