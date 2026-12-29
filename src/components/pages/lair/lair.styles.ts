/** Route-specific presentation for the Lair route. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, radius, space } = dragonTheme;

export const styles = StyleSheet.create({
	itemList: { gap: space.sm },
	itemCard: { padding: space.md, borderRadius: 18 },
	earlier: { minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.sm },
	lockedLabel: { color: colors.muted, fontFamily: appFonts.bold, fontSize: 10, letterSpacing: 1 },
	lockedName: { color: '#D1C6DB', fontFamily: appFonts.semibold, fontSize: 15 },
	blueprintCard: { padding: space.md, gap: space.sm, borderRadius: 18, backgroundColor: '#14101C', borderColor: '#393046' },
	blueprintHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	blueprintCopy: { flex: 1, gap: 1 },
	blueprintRequirement: { gap: 3 },
	blueprintRequirementRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
	blueprintRequirementLabel: { flex: 1, color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 17 },
	blueprintRequirementProgress: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 12 },
	itemRow: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
	itemRowReversed: { flexDirection: 'row-reverse' },
	itemCopy: { flex: 1, minWidth: 0, gap: 2 },
	itemLevel: { color: colors.crimsonBright, fontFamily: appFonts.semibold, fontSize: 12 },
	itemName: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 17 },
	metric: { color: colors.blue, fontFamily: appFonts.semibold, fontSize: 11, maxWidth: '100%' },
	cost: { flexGrow: 1, flexBasis: 100, color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, maxWidth: '100%' },
	purchaseRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, borderTopWidth: 1, borderColor: colors.line, paddingTop: space.sm },
	itemActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, maxWidth: '100%' },
	maxedText: { color: colors.green, fontFamily: appFonts.black, fontSize: 11, letterSpacing: 1, textAlign: 'center' },
	goalMultiplierHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
	heartStatsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.md },
	heartStage: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
	heartQuote: { width: '100%', color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, lineHeight: 18, textAlign: 'center' },
	heartNumber: { color: colors.crimsonBright, fontFamily: appFonts.black, fontSize: 30, textAlign: 'center' },
	heartChargeDetail: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textAlign: 'center' },
	ability: { minHeight: 52, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.md, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.sm },
	converterInputRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
	converterInput: { minWidth: 90, flex: 1, minHeight: 42, borderRadius: radius.medium, backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1, color: colors.ink, fontFamily: appFonts.mono, paddingHorizontal: 12 },
	resourceBalanceCard: { gap: space.xs, paddingHorizontal: space.xs },
	resourceBalanceRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
	resourceBalanceAmount: { color: colors.violet, fontFamily: appFonts.semibold, fontSize: 14, flexShrink: 1 },
	monument: { flexDirection: 'row', gap: space.md, alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md },
});
