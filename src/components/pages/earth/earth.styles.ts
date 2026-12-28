/** Route-specific presentation for the Earth route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, radius, space } = dragonTheme;

export const styles = StyleSheet.create({
	populationCard: { backgroundColor: colors.surface, borderColor: colors.lineStrong },
	populationRow: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
	metricLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
	population: { color: colors.blue, fontFamily: appFonts.black, fontSize: 28 },
	deathColumn: { alignItems: 'flex-end' },
	deaths: { color: colors.muted, fontFamily: appFonts.bold, fontSize: 18 },
	heartWarning: { width: '100%', marginTop: space.md, padding: space.sm, backgroundColor: colors.crimsonSoft, borderColor: colors.crimsonBright, borderWidth: 1, borderRadius: radius.medium, alignItems: 'center', gap: 2 },
	heartWarningTitle: { color: colors.crimsonBright, fontFamily: appFonts.bold, fontSize: 12, textAlign: 'center' },
	heartWarningText: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 11, textAlign: 'center' },
	generationStats: { width: '100%', flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.xl, marginTop: space.md },
	generationStat: { minWidth: 120, alignItems: 'center', gap: 2 },
	generationLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.7, textAlign: 'center' },
	generationValue: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 17, textAlign: 'center' },
	furyDanger: { color: colors.danger, fontFamily: appFonts.bold, fontSize: 12, textAlign: 'center' },
	command: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm },
	commandLabel: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	timerActions: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, flexWrap: 'wrap' },
	adjustments: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
	statsRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.lg },
	hoardValue: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 18 },
});
