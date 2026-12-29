/** Route-specific presentation for the Options route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, space } = dragonTheme;

export const styles = StyleSheet.create({
	page: { width: '100%', maxWidth: 620, alignSelf: 'center', gap: space.lg },
	groups: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, padding: space.xs, backgroundColor: colors.surface, borderRadius: 16 },
	group: { flexGrow: 1, flexBasis: 'auto', minHeight: 44, justifyContent: 'center', padding: space.xs, borderRadius: 12 },
	frequency: { flexBasis: '21%', flexGrow: 1, minHeight: 44, justifyContent: 'center', borderRadius: 9 },
	activeGroup: { backgroundColor: colors.surfaceRaised },
	groupLabel: { textAlign: 'center', color: colors.muted, fontFamily: appFonts.medium, fontSize: 13 },
	activeLabel: { color: colors.gold, fontFamily: appFonts.semibold },
	preview: { borderRadius: 16, overflow: 'hidden', minHeight: 156, justifyContent: 'center', backgroundColor: colors.canvas },
	choices: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: space.sm },
	centerText: { textAlign: 'center' },
	orderRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.xs, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: space.sm },
	orderIndex: { color: colors.gold, fontFamily: appFonts.black, width: 18 },
	orderLabel: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	move: { width: 38, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
	fieldLabel: { textAlign: 'center', color: colors.muted, fontFamily: appFonts.semibold, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
	inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	input: { flex: 1, minHeight: 44, borderRadius: 10, borderColor: colors.line, borderWidth: 1, backgroundColor: colors.canvas, color: colors.ink, fontFamily: appFonts.regular, paddingHorizontal: 12 },
});
