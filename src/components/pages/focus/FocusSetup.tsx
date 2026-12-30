import { InfoTip } from '@/components/ui/InfoTip';
import { Scenery, useMinimalArtwork } from '@/components/ui/Scenery';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import type { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Chip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { launchFocus } from '@/features/focus/launch';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const { colors, radius, space } = dragonTheme;
const modes = [
	{ id: 'pomodoro', label: 'Pomodoro', icon: 'loop', hint: 'Work & break', tint: colors.gold },
	{ id: 'stopwatch', label: 'Stopwatch', icon: 'timer', hint: 'Count up', tint: colors.blue },
	{ id: 'timer', label: 'Timer', icon: 'hourglass', hint: 'Count down', tint: colors.green },
	{ id: 'wall', label: 'Quiet', icon: 'moon', hint: 'Hidden clock', tint: colors.violet },
] as const;

export function FocusSetup({ plan }: { plan: ReturnType<typeof useFocusPlan> }) {
	const { fontScale, width, height } = useWindowDimensions();
	const { mode, setMode, wallCountdown, setWallCountdown, timed } = plan;
	const compact = height < 790 && fontScale <= 1.1;
	const minimal = useMinimalArtwork();
	const [adjusting, setAdjusting] = useState(false);
	const [breaks, setBreaks] = useState(false);
	const { minutes, setMinutes } = plan;
	const timer = useProductivityStore(state => state.pomodoro);
	const short = timer.shortBreakSeconds / 60;
	const long = timer.longBreakSeconds / 60;
	const start = () => {
		const goalIds = plan.resolve();
		if (!goalIds) return false;
		return launchFocus({ mode, goalIds, pillar: goalIds.length ? undefined : plan.pillar, wallCountdown });
	};
	const { label, tint } = modes.find(item => item.id === mode)!;
	const help = <InfoTip title={label} color={tint}
		summary={{
			pomodoro: 'Focus until the bell, then choose a short or long break.',
			stopwatch: 'Count up from zero. End the session when you’re done.',
			timer: 'Count down from a time you choose. Finish without a break prompt.',
			wall: 'Keep the clock out of sight. Choose a countdown or end the session yourself.',
		}[mode]}
		effect={timed ? minutes + ' min' + (mode === 'pomodoro' ? ' · Breaks of ' + short + ' or ' + long + ' min' : '') : 'Open-ended'}
		details="You can start without a task. Hide keeps the session running while you use the app. The timer remembers its own mute setting." />;
	return <>
		<View style={styles.modes} accessibilityRole="tablist">
			{modes.map(item => {
				const selected = item.id === mode;
				return <CuePressable key={item.id} cue="select" accessibilityRole="tab" accessibilityLabel={item.label + ', ' + item.hint}
					accessibilityState={{ selected }} onPress={() => { setMode(item.id); setBreaks(false); setAdjusting(false); }}
					style={[styles.mode, compact && { minHeight: 56, paddingVertical: 6 }, width >= 640 * fontScale && { flexBasis: '21%' }, selected && { backgroundColor: item.tint + '18', borderColor: item.tint }]}>
					<ShellIcon name={item.icon} color={item.tint} size={21} />
					<View style={styles.grow}>
						<Text style={[styles.modeText, selected && { color: item.tint }]}>{item.label}</Text>
						<Text style={styles.subtitle}>{item.hint}</Text>
					</View>
				</CuePressable>;
			})}
		</View>
		<View style={styles.panel}>
			{mode !== 'wall' && <View style={[styles.clock, compact && { minHeight: 78 }]}>
				{!minimal && <Scenery dim sky={mode === 'timer' ? 'night' : mode === 'stopwatch' ? 'dawn' : undefined} />}
				{timed ? <Duration minutes={minutes} adjusting={adjusting} toggle={() => setAdjusting(!adjusting)} />
					: <Text style={styles.digits}>00:00</Text>}
				<View style={styles.help}>{help}</View>
			</View>}
			<View style={[styles.controls, compact && { paddingVertical: 8, gap: 5 }]}>
			{mode === 'wall' && <View style={uiStyles.wrap}>
				<Chip label="Open-ended" selected={!wallCountdown} onPress={() => setWallCountdown(false)} />
				<Chip label="Countdown" selected={wallCountdown} onPress={() => setWallCountdown(true)} />
				{help}
			</View>}
			{timed && <>
				{mode === 'wall' && <Duration minutes={minutes} adjusting={adjusting} toggle={() => setAdjusting(!adjusting)} />}
				<View style={styles.presets}>
					{[5, 15, 25, 45].map(value => <CuePressable key={value} cue="select" accessibilityRole="button"
						accessibilityLabel={value + ' minutes'} accessibilityState={{ selected: minutes === value }}
						onPress={() => setMinutes(value)} style={[styles.preset, minutes === value && styles.selected]}>
						<Text style={[styles.presetLabel, minutes === value && styles.highlight]}>{value} min</Text>
					</CuePressable>)}
				</View>
				{adjusting && <View style={uiStyles.wrap}>{[-10, -1, 1, 10].map(amount =>
					<Chip key={amount} label={(amount > 0 ? '+' : '') + amount + 'm'} disabled={minutes + amount < 1}
						onPress={() => setMinutes(minutes + amount)} />)}</View>}
			</>}
			{mode === 'pomodoro' && <>
				<CuePressable accessibilityRole="button" accessibilityState={{ expanded: breaks }} onPress={() => setBreaks(!breaks)} style={styles.setting}>
					<ShellIcon name="leaf" size={17} color={colors.muted} />
					<Text style={[uiStyles.body, styles.grow]}>Breaks</Text>
					<Text style={styles.edit}>{short} or {long} min</Text>
					<ShellIcon name={breaks ? 'up' : 'down'} color={colors.gold} size={16} />
				</CuePressable>
				{breaks && <View style={uiStyles.wrap}>
					<Chip label="Short −1m" disabled={short <= 1} onPress={() => timer.setBreakDurations(short - 1, long)} />
					<Chip label="Short +1m" disabled={short + 1 >= long} onPress={() => timer.setBreakDurations(short + 1, long)} />
					<Chip label="Long −5m" disabled={long - 5 < 15 || long - 5 <= short} onPress={() => timer.setBreakDurations(short, long - 5)} />
					<Chip label="Long +5m" onPress={() => timer.setBreakDurations(short, long + 5)} />
				</View>}
			</>}
			{plan.selector}
			<ActionButton icon="play" cue={false} label={(plan.drafting ? 'Add task & start ' : 'Start ') + label} onPress={start} />
		</View>
		</View>
	</>;
}

function Duration({ minutes, adjusting, toggle }: { minutes: number; adjusting: boolean; toggle: () => void }) {
	return <CuePressable accessibilityRole="button" accessibilityLabel={'Adjust duration, ' + minutes + ' minutes'}
		accessibilityState={{ expanded: adjusting }} onPress={toggle} style={styles.clockRow}>
		<Text adjustsFontSizeToFit numberOfLines={1} style={styles.digits}>{String(minutes).padStart(2, '0')}:00</Text>
		<ShellIcon name={adjusting ? 'up' : 'edit'} size={18} color={colors.gold} />
	</CuePressable>;
}

const styles = StyleSheet.create({
	modes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
	mode: { flexGrow: 1, flexBasis: '45%', flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 64, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, borderRadius: radius.medium, padding: 10 },
	modeText: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 14 },
	subtitle: { fontFamily: appFonts.regular, color: colors.muted, fontSize: 11 },
	panel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.large, overflow: 'hidden' },
	help: { position: 'absolute', top: 4, right: 4 },
	clock: { alignItems: 'center', justifyContent: 'center', minHeight: 96, backgroundColor: colors.canvasRaised },
	clockRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 14 },
	digits: { fontFamily: appFonts.display, fontSize: 50, letterSpacing: 1, fontVariant: ['tabular-nums'], color: colors.ink, flexShrink: 1 },
	controls: { padding: space.md, gap: space.sm },
	highlight: { color: colors.gold, fontFamily: appFonts.semibold },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold + '99' },
	setting: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
	grow: { flex: 1 },
	edit: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13 },
	presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
	preset: { flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.small },
	presetLabel: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
});
