/** Route-specific presentation for the Archives route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, radius, space } = dragonTheme;

export const styles = StyleSheet.create({
	entry: { backgroundColor: colors.surface, borderRadius: radius.medium, overflow: 'hidden' },
	entryHeader: { flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md },
	entryActive: { backgroundColor: colors.surfaceRaised },
	entryCaption: { gap: 3, flex: 1 },
	entryDay: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	entryNotes: { padding: space.md, gap: space.sm },
	noteTitle: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13, lineHeight: 19 },
	planGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	plan: { minWidth: 110, flex: 1, backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1, borderRadius: radius.medium, padding: space.md, gap: space.sm },
	planPeriod: { color: colors.muted, fontFamily: appFonts.semibold, fontSize: 11, textTransform: 'uppercase' },
	planPrice: { color: colors.gold, fontFamily: appFonts.black, fontSize: 22 },
	benefit: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
	marketGrid: { gap: space.sm },
	disclosure: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, textAlign: 'center' },
	tableCard: { padding: 0, overflow: 'hidden' },
	tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.line },
	cell: { width: 116, color: colors.ink, fontFamily: appFonts.regular, fontSize: 11, padding: space.md },
	noteCell: { width: 220, color: colors.ink, fontFamily: appFonts.regular, fontSize: 11, padding: space.md },
	headerCell: { color: colors.gold, fontFamily: appFonts.bold, backgroundColor: colors.canvasRaised },
	achievementGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	achievement: { width: '31%', minWidth: 210, flexGrow: 1, minHeight: 190, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.medium, padding: space.md, gap: space.sm },
	achievementUnlocked: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
	achievementTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 11 },
	metricLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
	statLarge: { color: colors.ink, fontFamily: appFonts.black, fontSize: 26 },
	statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	statCard: { width: '23%', minWidth: 150, flexGrow: 1 },
	distributionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	distributionCard: { minWidth: 260, flex: 1 },
	distributionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md, paddingTop: space.sm, borderTopColor: colors.line, borderTopWidth: 1 },
	distributionValue: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 13 },
});
