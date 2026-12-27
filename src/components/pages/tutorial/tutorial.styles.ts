import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, space, radius } = dragonTheme;
const body = { color: colors.muted, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 21 };

export const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	header: { width: '100%', maxWidth: 620, alignSelf: 'center', minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md },
	close: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
	headerTitle: { flex: 1, color: colors.ink, fontFamily: appFonts.semibold, fontSize: 17 },
	contents: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 7, paddingHorizontal: space.sm },
	link: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 14 },
	content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: space.lg, paddingBottom: 44, gap: space.md },
	hero: { backgroundColor: colors.surface, padding: space.lg, borderRadius: radius.large, overflow: 'hidden', alignItems: 'center', flexDirection: 'row', gap: space.md, minHeight: 115 },
	copy: { flex: 1, minWidth: 0, gap: 3 },
	kicker: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1 },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 24, lineHeight: 30 },
	steps: { gap: space.lg, paddingVertical: space.sm },
	step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
	badge: { borderRadius: 16, minWidth: 30, minHeight: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldSoft },
	stepTitle: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	body,
	answer: { ...body, paddingHorizontal: space.md, paddingBottom: space.md },
	more: { backgroundColor: colors.surface, borderRadius: radius.medium, overflow: 'hidden' },
	row: { minHeight: 50, flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md },
	selected: { backgroundColor: colors.surfaceRaised },
	divider: { borderTopColor: colors.line, borderTopWidth: StyleSheet.hairlineWidth },
	label: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 14 },
	nav: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
