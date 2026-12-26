/** Route-specific presentation for focused sessions. */
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { StyleSheet } from 'react-native';

const { colors, radius, space } = dragonTheme;

export const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	header: { minHeight: 72, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: space.sm, paddingHorizontal: space.lg, borderBottomColor: colors.line, borderBottomWidth: 1 },
	headerCopy: { flex: 1, alignItems: 'center' },
	headerButton: { minHeight: 44 },
	muteButton: { width: 44, height: 44, marginLeft: 'auto', alignItems: 'center', justifyContent: 'center', borderRadius: radius.small, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceRaised },
	muted: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
	pressed: { opacity: 0.72 },

	eyebrow: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1.8, textAlign: 'center' },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 16, textAlign: 'center' },
	session: { flexGrow: 1, width: '100%', maxWidth: 530, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.lg },
	dial: { borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1129DF', borderWidth: 1, borderColor: '#795839' },
	marks: { ...StyleSheet.absoluteFill, margin: 6 },
	markArm: { ...StyleSheet.absoluteFill, alignItems: 'center' },
	mark: { width: 2, height: 6, borderRadius: 2, backgroundColor: colors.lineStrong },
	major: { width: 3, height: 12, backgroundColor: colors.muted },
	filled: { backgroundColor: colors.gold },
	timer: { maxWidth: '78%', color: colors.ink, fontFamily: appFonts.mono, letterSpacing: 1, textAlign: 'center' },
	hiddenMessage: { padding: 15, textAlign: 'center', color: colors.ink, fontFamily: appFonts.medium, fontSize: 16 },
	detail: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 21, textAlign: 'center' },
	controls: { width: '100%', gap: space.md, padding: space.sm },
	reward: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13, textAlign: 'center' },
	boosts: { color: colors.violet, fontFamily: appFonts.semibold, fontSize: 13, textAlign: 'center' },
	goals: { width: '100%', gap: space.sm, backgroundColor: '#21182FDD' },
	goalsTitle: { color: colors.gold, fontFamily: appFonts.bold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
	goalRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	goalTitle: { flex: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
	adjustments: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
});
