import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { Scenery, useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { launchFocus } from '@/features/focus/launch';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DailySheet } from './DailySheet';
import { EarthGlobe } from './EarthGlobe';
import { earthAccess, type EarthDestination } from './earth-tabs';
import type { useFocusPlan } from './FocusPlan';
import { LivingEarth } from './living/LivingEarth';
import { focusTime, lights } from './living/week';
import { WorldDetails } from './WorldDetails';

const { colors, radius, space } = dragonTheme;

type Props = {
	open: (tab: EarthDestination) => void;
	plan: ReturnType<typeof useFocusPlan>;
	milestone: number;
	showReview: boolean;
};

export function CommandCenter({ open, plan, milestone, showReview }: Props) {
	const [overview, setOverview] = useState(showReview);
	const [details, setDetails] = useState(false);
	const { height, width } = useWindowDimensions();
	const minimal = useMinimalArtwork();
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const world = !lockedIn && earthAccess(milestone).world;
	const population = useWorldStore(state => formatDecimal(state.resourceStore.resources.population, 3, 'short'));
	const opening = useWorldStore(state => Math.min(50, Math.floor(state.resourceStore.totalAllTime.energy.toNumber())));
	const timer = useProductivityStore(state => state.pomodoro);
	const survey = useProductivityStore(state => state.surveys);
	const pending = useProductivityStore(state => lockedIn ? state.goals.completed.filter(goal => goal.type !== 'special-habit').length : state.goals.pendingHarvestIds.length);
	const seconds = timer.dailyFocusDate === localDay(new Date()) ? timer.dailyFocusedSeconds : 0;
	const count = timer.completedSessionCount;
	const latest = lights.filter(light => count >= light.at).at(-1);
	const size = Math.min(width - 96, Math.max(146, Math.min(252, height - 581)));
	const running = timer.status !== 'idle';
	const { primary, minutes } = plan;
	const review = survey.checkOutCompleted;
	const check = () => {
		if (review) setOverview(true);
		else router.push(survey.checkInCompleted ? '/check-out-survey' : '/check-in-survey');
	};
	const focus = () => {
		if (running) return false;
		const goalIds = plan.resolve();
		if (!goalIds) return open('focus');
		return launchFocus({ goalIds, pillar: goalIds.length ? undefined : plan.pillar });
	};

	return <>
		<View style={styles.panel}>
			<View style={styles.stage}>
				{!minimal && <><Scenery /><View pointerEvents="none" style={styles.tint} /></>}
				{world ? <View style={styles.reading}>
					<ShellIcon name="people" color={colors.gold} size={18} />
					<Text style={styles.number}>{population}</Text>
					<Text style={styles.unit}>Population</Text>
				</View> : <Text style={styles.eyebrow}>{lockedIn ? 'Lock-In' : 'Earth transmission'}</Text>}
				{!minimal && <View style={styles.orbit} pointerEvents="none">
					<View style={[styles.ring, { width: size + 18, height: size + 18 }]} />
					<View style={[styles.ring, styles.faint, { width: size + 46, height: size + 46 }]} />
				</View>}
				<EarthGlobe size={size} unlocked={world} minimal={minimal} />
				{!lockedIn && <View style={styles.signal}>
					<ShellIcon name={world ? 'spark' : 'lock'} size={14} color={colors.gold} />
					<Text style={styles.signalText} numberOfLines={2}>{world
						? latest ? latest.name + ' online · ' + count + (count === 1 ? ' session' : ' sessions') : 'Save a session to light the Observatory'
						: 'Earth taps unlock at 50 Energy · ' + opening + ' / 50'}</Text>
				</View>}
			</View>
			<View style={styles.menu}>
				<CuePressable accessibilityRole="button" onPress={check} style={styles.link}>
					<ShellIcon name={review ? 'check' : survey.checkInCompleted ? 'moon' : 'sun'} color={colors.gold} size={17} />
					<Text style={styles.gold}>{review ? 'Review day & shortcuts' : survey.checkInCompleted ? 'Check out' : 'Check in'}</Text>
				</CuePressable>
				{!review && <>
					<View style={styles.rule} />
					<CuePressable accessibilityRole="button" onPress={() => setOverview(true)} style={styles.link}>
						<ShellIcon name="grid" color={colors.muted} size={16} />
						<Text style={styles.secondary}>Shortcuts</Text>
					</CuePressable>
				</>}
			</View>
			{!running && <View style={styles.launch}>
				<CuePressable accessibilityRole="button" accessibilityLabel="Choose focus task and duration"
					onPress={() => open('focus')} style={styles.priority}>
					<View style={styles.copy}>
						<Text numberOfLines={2} style={styles.title}>{primary?.title ?? (plan.drafting ? 'Continue planning your task' : 'Open focus')}</Text>
						<Text numberOfLines={2} style={uiStyles.muted}>{plan.detail || (plan.drafting ? 'Ready to add' : 'Choose a goal or start without one')}</Text>
					</View>
					<ShellIcon name="sliders" size={19} color={colors.gold} />
				</CuePressable>
				<ActionButton label={(plan.drafting ? 'Add & focus' : 'Start focus') + ' · ' + minutes + ' min'} cue={false} onPress={focus} />
			</View>}
		</View>
		<View style={styles.footer}>
			<Text style={uiStyles.muted}>{focusTime(seconds)} focused today</Text>
			<LivingEarth compact />
		</View>
		{world && <CuePressable accessibilityRole="button" accessibilityState={{ expanded: details }}
			onPress={() => setDetails(!details)} style={styles.disclosure}>
			<ShellIcon name="earth" color={colors.blue} size={20} />
			<Text style={[styles.secondary, styles.copy]}>World details & upgrades</Text>
			<ShellIcon name={details ? 'up' : 'down'} color={colors.muted} size={16} />
		</CuePressable>}
		{details && world && <WorldDetails />}
		{overview && <DailySheet seconds={seconds} available={plan.ordered.length} pending={pending} close={() => setOverview(false)} open={open} />}
	</>;
}

const styles = StyleSheet.create({
	panel: { backgroundColor: colors.surface, borderRadius: radius.large, borderColor: colors.line, borderWidth: 1, overflow: 'hidden' },
	stage: { alignItems: 'center', justifyContent: 'center', gap: space.md, backgroundColor: '#150F24', paddingVertical: space.md },
	tint: { ...StyleSheet.absoluteFill, backgroundColor: '#130A2829' },
	orbit: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
	ring: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: '#FFDE9A78' },
	faint: { borderColor: '#FFDE9A32' },
	reading: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: radius.large, minHeight: 44, backgroundColor: '#130C21DC' },
	number: { fontFamily: appFonts.bold, fontSize: 19, color: colors.ink },
	unit: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 12 },
	eyebrow: { backgroundColor: '#130C21C9', paddingHorizontal: 14, borderRadius: 18, fontFamily: appFonts.semibold, textTransform: 'uppercase', letterSpacing: 2, fontSize: 11, color: colors.gold, paddingVertical: space.sm },
	signal: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: space.md, backgroundColor: '#100A1BD9', paddingVertical: 6, borderRadius: radius.medium, marginHorizontal: space.md },
	signalText: { flexShrink: 1, color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, textAlign: 'center' },
	menu: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1327', borderBottomWidth: 1, borderColor: colors.line },
	rule: { height: 18, width: 1, backgroundColor: colors.lineStrong },
	link: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
	gold: { fontSize: 13, color: colors.gold, fontFamily: appFonts.semibold },
	secondary: { fontSize: 13, color: colors.ink, fontFamily: appFonts.medium },
	priority: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
	copy: { flex: 1, minWidth: 0 },
	title: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	launch: { gap: space.md, padding: space.lg },
	footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingHorizontal: space.xs },
	disclosure: { minHeight: 48, flexDirection: 'row', gap: space.md, alignItems: 'center', paddingHorizontal: space.md, backgroundColor: colors.surface, borderRadius: radius.medium },
});
