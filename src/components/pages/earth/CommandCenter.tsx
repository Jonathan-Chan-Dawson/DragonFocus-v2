import { MilestonePreview } from '@/components/pages/lair/MilestonePreview';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { EarthScene, EarthOrbit } from './living/EarthScene';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { launchFocus } from '@/features/focus/launch';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { localDay } from '@/store/store-productivity/focus-history';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { SurveyPair } from './SurveyPair';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { DailySheet } from './DailySheet';
import { earthAccess, type EarthDestination } from './earth-tabs';
import type { useFocusPlan } from './FocusPlan';
import { LivingEarth } from './living/LivingEarth';
import { focusTime } from './living/week';
import { WorldDetails } from './WorldDetails';

const { colors, space } = dragonTheme;

type Props = {
	open: (tab: EarthDestination) => void;
	plan: ReturnType<typeof useFocusPlan>;
	milestone: number;
	showReview: boolean;
};

export function CommandCenter({ open, plan, milestone, showReview }: Props) {
	const [overview, setOverview] = useState(showReview);
	const { height, width } = useWindowDimensions();
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const world = !lockedIn && earthAccess(milestone).world;
	const timer = useProductivityStore(state => state.pomodoro);
	const pending = useProductivityStore(state => lockedIn ? state.goals.completed.filter(goal => goal.type !== 'special-habit').length : state.goals.pendingHarvestIds.length);
	const seconds = timer.dailyFocusDate === localDay(new Date()) ? timer.dailyFocusedSeconds : 0;
	const size = Math.round(Math.max(72, Math.min(width - 64, Math.max(140, Math.min(286, height * .29)))));
	const running = timer.status !== 'idle';
	const { primary, minutes } = plan;
	const focus = () => {
		if (running) return false;
		const goalIds = plan.resolve();
		if (!goalIds) return open('focus');
		return launchFocus({ mode: plan.mode, wallCountdown: plan.wallCountdown, goalIds, pillar: goalIds.length ? undefined : plan.pillar });
	};

	const timerLabel = { pomodoro: 'Pomodoro', stopwatch: 'Stopwatch', timer: 'Timer', wall: 'Quiet' }[plan.mode];
	const note = plan.nextNote || plan.detail;
	return <>
		<EarthScene>
			<EarthOrbit unlocked={world} size={size} lockedIn={lockedIn} />
			{!lockedIn && <View style={styles.progress}><MilestonePreview milestone={milestone} /></View>}
			<View style={styles.deck}>
				<SurveyPair review={() => setOverview(true)} />
				{!running && <View style={[styles.launch, width < 460 && styles.stack]}>
					<CuePressable accessibilityRole="button" accessibilityLabel="Choose focus task and duration"
						onPress={() => open('focus')} style={styles.priority}>
						<ShellIcon name="sliders" size={18} color={colors.gold} />
						<View style={styles.copy}>
							<Text numberOfLines={1} style={styles.title}>{primary?.title ?? (plan.drafting ? 'Finish planning' : 'Choose timer & task')}</Text>
							{!!note && <Text numberOfLines={2} style={styles.detail}>{note}</Text>}
						</View>
					</CuePressable>
					<ActionButton icon="play" label={(plan.drafting ? 'Add & start ' : 'Start ') + timerLabel + (plan.timed ? ' · ' + minutes + ' min' : '')} cue={false} onPress={focus} />
				</View>}
			</View>
		</EarthScene>
		<View style={styles.footer}>
			<Text style={uiStyles.muted}>{focusTime(seconds)} focused today</Text>
			<LivingEarth compact />
		</View>
		{world && <WorldDetails />}
		{overview && <DailySheet seconds={seconds} available={plan.ordered.length} pending={pending} close={() => setOverview(false)} open={open} />}
	</>;
}

const styles = StyleSheet.create({
	progress: { paddingHorizontal: space.md, paddingVertical: space.sm },
	deck: { backgroundColor: '#120B1BE6', padding: space.md, gap: space.sm },
	launch: { flexDirection: 'row', alignItems: 'center', gap: space.md },
	stack: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
	priority: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, flexGrow: 1, flexShrink: 1, paddingHorizontal: 4 },
	copy: { flex: 1, minWidth: 0 },
	title: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 15 },
	detail: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 13, lineHeight: 19 },
	footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
});
