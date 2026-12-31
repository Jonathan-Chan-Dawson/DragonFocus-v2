import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { router } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SurveyArtwork } from './SurveyArtwork';

const { colors, radius, space } = dragonTheme;

export function SurveyInvitation({ morning, both, strict }: { morning: boolean; both: boolean; strict: boolean }) {
	const minimal = useMinimalArtwork();
	const artHeight = Math.min(252, Math.max(192, useWindowDimensions().width * 0.5));
	const scenery = useAppStore(state => state.showScenery) && !minimal;
	const kind = morning ? 'check-in' : 'check-out';
	const resume = useProductivityStore(state => !!state.surveys.drafts[kind]);
	const accent = morning ? colors.gold : '#D7BAFF';
	return <View style={styles.panel}>
		{scenery && <View pointerEvents="none" style={[styles.landscape, { height: artHeight }]}><SurveyArtwork morning={morning} /></View>}
		<View style={[styles.sky, scenery && { minHeight: artHeight - 49 }]}>
			<View style={styles.row}>
				<ShellIcon name={morning ? 'sun' : 'moon'} size={19} color={accent} />
				<Text style={[styles.kicker, { color: accent }]}>{morning ? 'Check-in' : 'Check-out'}{both ? morning ? ' · 1 of 2' : ' · 2 of 2' : ''}</Text>
			</View>
			<Text accessibilityRole="header" style={styles.title}>{morning ? 'Plan your day' : 'Review your day'}</Text>
		</View>
		<View style={styles.body}>
			<Text style={[uiStyles.body, styles.copy]}>{morning && both ? 'Complete both surveys to open the Lair.' : morning ? 'Check in to open the Lair.' : 'Check out to open the Lair.'} All answers are optional.</Text>
			<ActionButton icon={morning ? 'sun' : 'moon'} label={(resume ? 'Resume ' : 'Begin ') + kind}
				onPress={() => router.push(morning ? '/check-in-survey' : '/check-out-survey')} />
			<ActionButton icon="timer" tone="quiet" label="Go to Focus" onPress={() => router.navigate('/(_tabs)/earth?tab=focus')} />
			<Text style={[uiStyles.muted, styles.hint]}>{strict ? 'Required in Hard and Hard+.' : 'Change this in Settings → Daily surveys.'}</Text>
		</View>
	</View>;
}

const styles = StyleSheet.create({
	panel: { alignSelf: 'center', width: '100%', maxWidth: 720, borderRadius: radius.large, overflow: 'hidden', borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.canvasRaised },
	landscape: { position: 'absolute', top: 0, left: 0, right: 0 },
	copy: { textShadowColor: colors.canvas, textShadowRadius: 5 },
	sky: { padding: space.lg, gap: space.sm, justifyContent: 'flex-end' },
	row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	kicker: { fontFamily: appFonts.semibold, fontSize: 14 },
	title: { fontFamily: appFonts.display, color: colors.ink, fontSize: 26, textShadowColor: colors.canvas, textShadowRadius: 5 },
	body: { gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.lg },
	hint: { textAlign: 'center', fontSize: 12 },
});
