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
	populationStrip: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: radius.medium, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	command: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm },
	commandLabel: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	grow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, borderRadius: radius.small, backgroundColor: colors.goldSoft },
	growLabel: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 14 },
	clickFeedback: { position: 'absolute', bottom: '100%', right: 0, color: colors.gold, backgroundColor: colors.canvas, borderRadius: radius.small, paddingHorizontal: space.sm, fontFamily: appFonts.bold, fontSize: 14, textAlign: 'center' },
	surveyRow: { flexDirection: 'row', gap: space.sm },
	heartCard: { alignItems: 'center', paddingVertical: 28 },
	heartGlyph: { color: colors.crimsonBright, fontSize: 72, textShadowColor: colors.crimson, textShadowRadius: 18 },
	heartValue: { color: colors.ink, fontFamily: appFonts.black, fontSize: 34 },
	boostGrid: { width: '100%', gap: space.sm, paddingTop: space.md },
	boost: { backgroundColor: colors.canvasRaised, borderRadius: radius.medium, padding: space.md, gap: 3 },
	boostName: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 13 },
	timer: { color: colors.ink, fontFamily: appFonts.mono, fontSize: 52, textAlign: 'center', letterSpacing: 2, paddingVertical: 24 },
	timerActions: { flexDirection: 'row', justifyContent: 'center', gap: space.sm, flexWrap: 'wrap' },
	adjustments: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
	statsRow: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.lg },
	hoardValue: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 18 },
});
