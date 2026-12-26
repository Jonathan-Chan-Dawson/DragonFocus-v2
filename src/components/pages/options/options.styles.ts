/** Route-specific presentation for the Options route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, space } = dragonTheme;

export const styles = StyleSheet.create({
	page: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: space.lg },
	groups: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, padding: space.xs, backgroundColor: colors.surface, borderRadius: 16 },
	group: { flexGrow: 1, flexBasis: 0, minHeight: 44, justifyContent: 'center', padding: space.xs, borderRadius: 12 },
	compactGroup: { flexBasis: '45%' },
	activeGroup: { backgroundColor: colors.surfaceRaised },
	groupLabel: { textAlign: 'center', color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	activeLabel: { color: colors.gold, fontFamily: appFonts.semibold },
	preview: { borderRadius: 16, overflow: 'hidden', minHeight: 156, justifyContent: 'center', backgroundColor: colors.canvas },
	choices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: space.sm },
	centerText: { textAlign: 'center' },
	daysInput: { flex: 0, alignSelf: 'center', width: 96, textAlign: 'center' },
	guide: { gap: 0, paddingVertical: space.xs },
	lesson: { borderTopColor: colors.line, borderTopWidth: 1 },
	lessonHeader: { minHeight: 54, flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: space.sm },
	lessonTitle: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 14 },
	lessonBody: { paddingBottom: space.lg, color: colors.muted, fontFamily: appFonts.regular, lineHeight: 21, fontSize: 13 },
	orderRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.xs, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: space.sm },
	orderIndex: { color: colors.gold, fontFamily: appFonts.black, width: 18 },
	orderLabel: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	move: { width: 38, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
	fieldLabel: { textAlign: 'center', color: colors.muted, fontFamily: appFonts.semibold, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
	modeSummary: { textAlign: 'center', color: colors.ink, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18, backgroundColor: colors.canvas, borderRadius: 10, padding: space.md },
	timerText: { textAlign: 'center', color: colors.gold, fontFamily: appFonts.medium, fontSize: 11, lineHeight: 17 },
	inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	input: { flex: 1, minHeight: 44, borderRadius: 10, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.canvas, color: colors.ink, fontFamily: appFonts.regular, paddingHorizontal: 12 },
});
