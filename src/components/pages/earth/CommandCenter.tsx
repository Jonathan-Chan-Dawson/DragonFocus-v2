import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { EarthScene } from './living/EarthScene';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { launchFocus } from '@/features/focus/launch';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DailySheet } from './DailySheet';
import { earthAccess, type EarthDestination } from './earth-tabs';
import type { useFocusPlan } from './FocusPlan';
import { LivingEarth } from './living/LivingEarth';
import { focusTime } from './living/week';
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
	const wide = width >= 790;
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const world = !lockedIn && earthAccess(milestone).world;
	const timer = useProductivityStore(state => state.pomodoro);
	const survey = useProductivityStore(state => state.surveys);
	const pending = useProductivityStore(state => lockedIn ? state.goals.completed.filter(goal => goal.type !== 'special-habit').length : state.goals.pendingHarvestIds.length);
	const seconds = timer.dailyFocusDate === localDay(new Date()) ? timer.dailyFocusedSeconds : 0;
	const size = wide ? 246 : Math.min(width - 106, Math.max(142, Math.min(264, height - 565)));
	const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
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

	const note = plan.nextNote ? 'Next time · ' + plan.nextNote : plan.detail;
	return <>
		<View style={[styles.panel, wide && styles.wide]}>
			<View style={wide && styles.scene}>
				<EarthScene unlocked={world} size={size} lockedIn={lockedIn} />
			</View>
			<View style={[styles.notes, wide && styles.side]}>
				<View style={styles.menu}>
					<CuePressable accessibilityRole="button" onPress={check} style={styles.link}>
						<ShellIcon name={review ? 'check' : survey.checkInCompleted ? 'moon' : 'sun'} color={colors.paperInk} size={17} />
						<Text style={styles.menuText}>{review ? 'Review day & shortcuts' : survey.checkInCompleted ? 'Check out' : 'Check in'}</Text>
					</CuePressable>
					{!review && <>
						<View style={styles.rule} />
						<CuePressable accessibilityRole="button" onPress={() => setOverview(true)} style={styles.link}>
							<ShellIcon name="grid" color={colors.paperMuted} size={16} />
							<Text style={styles.menuText}>Shortcuts</Text>
						</CuePressable>
					</>}
				</View>
				{!running && <View style={[styles.launch, wide && styles.room]}>
					<CuePressable accessibilityRole="button" accessibilityLabel="Choose focus task and duration"
						onPress={() => open('focus')} style={styles.priority}>
						<View style={styles.copy}>
							<Text style={styles.eyebrow}>{date}</Text>
							<Text numberOfLines={2} style={styles.title}>{primary?.title ?? (plan.drafting ? 'Finish planning' : 'Open focus')}</Text>
							<Text numberOfLines={2} style={styles.detail}>{note || (plan.drafting ? 'Your task is ready to add' : 'Choose a task or start without one')}</Text>
						</View>
						<ShellIcon name="sliders" size={19} color={colors.paperInk} />
					</CuePressable>
					<ActionButton icon="play" label={(plan.drafting ? 'Add & focus' : 'Start focus') + ' · ' + minutes + ' min'} cue={false} onPress={focus} />
				</View>}
			</View>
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
	panel: { backgroundColor: colors.surface, borderRadius: radius.large, overflow: 'hidden' },
	wide: { flexDirection: 'row' },
	scene: { width: '53%' },
	side: { flex: 1, justifyContent: 'center' },
	notes: { backgroundColor: colors.paper },
	menu: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.paperLine, marginHorizontal: space.lg },
	rule: { height: 16, width: 1, backgroundColor: colors.paperLine },
	link: { flex: 1, minHeight: 45, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
	menuText: { fontSize: 13, color: colors.paperInk, fontFamily: appFonts.semibold },
	secondary: { fontSize: 13, color: colors.ink, fontFamily: appFonts.medium },
	priority: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 58 },
	copy: { flex: 1, minWidth: 0 },
	eyebrow: { color: colors.paperMuted, fontFamily: appFonts.semibold, fontSize: 10, letterSpacing: 1.3, textTransform: 'uppercase' },
	title: { color: colors.paperInk, fontFamily: appFonts.display, fontSize: 25, lineHeight: 32, marginVertical: 2 },
	detail: { color: colors.paperMuted, fontFamily: appFonts.regular, fontSize: 13, lineHeight: 19 },
	launch: { gap: 13, padding: space.lg, paddingTop: 12 },
	room: { paddingTop: 25, gap: 26 },
	footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', paddingHorizontal: space.xs },
	disclosure: { minHeight: 48, flexDirection: 'row', gap: space.md, alignItems: 'center', paddingHorizontal: space.md, backgroundColor: colors.surface, borderRadius: radius.medium },
});
