import { ShellIcon } from '@/components/app-shell/ShellIcon';
import type { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, Chip, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { launchFocus } from '@/features/focus/launch';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const { colors, radius, space } = dragonTheme;
const modes = [
	{ id: 'pomodoro', label: 'Pomodoro', icon: 'loop' },
	{ id: 'stopwatch', label: 'Stopwatch', icon: 'timer' },
	{ id: 'timer', label: 'Timer', icon: 'hourglass' },
	{ id: 'wall', label: 'Quiet', icon: 'moon' },
] as const;
type Mode = typeof modes[number]['id'];

export function FocusSetup({ plan }: { plan: ReturnType<typeof useFocusPlan> }) {
	const { fontScale, width } = useWindowDimensions();
	const [mode, setMode] = useState<Mode>('pomodoro');
	const [adjusting, setAdjusting] = useState(false);
	const [breaks, setBreaks] = useState(false);
	const [wallCountdown, setWallCountdown] = useState(false);
	const { minutes, setMinutes } = plan;
	const timer = useProductivityStore(state => state.pomodoro);
	const short = timer.shortBreakSeconds / 60;
	const long = timer.longBreakSeconds / 60;
	const timed = mode !== 'stopwatch' && (mode !== 'wall' || wallCountdown);
	const start = () => {
		const goalIds = plan.resolve();
		if (!goalIds) return false;
		return launchFocus({ mode, goalIds, pillar: goalIds.length ? undefined : plan.pillar, wallCountdown });
	};
	const label = mode === 'wall' ? 'quiet focus' : mode === 'pomodoro' ? 'Pomodoro' : mode;
	return <>
		<View style={styles.modes}>
			{modes.map(item => {
				const selected = item.id === mode;
				return <CuePressable key={item.id} cue="select" accessibilityRole="tab" accessibilityState={{ selected }}
					onPress={() => setMode(item.id)}
					style={[styles.mode, width < 344 * fontScale && styles.twoAcross, selected && styles.selected]}>
					<ShellIcon name={item.icon} color={selected ? colors.gold : colors.muted} size={18} />
					<Text style={[styles.modeText, selected && styles.highlight]}>{item.label}</Text>
				</CuePressable>;
			})}
		</View>
		<Card>
			{plan.selector}
			<View style={styles.divider} />
			{mode === 'wall' && <>
				<Text style={uiStyles.body}>The clock and artwork stay hidden.</Text>
				<View style={uiStyles.wrap}>
					<Chip label="Open-ended" selected={!wallCountdown} onPress={() => setWallCountdown(false)} />
					<Chip label="Countdown" selected={wallCountdown} onPress={() => setWallCountdown(true)} />
				</View>
			</>}
			{mode === 'stopwatch' && <Text style={uiStyles.body}>Count up from zero. Save whenever you finish.</Text>}
			{timed && <>
				<CuePressable accessibilityRole="button" accessibilityLabel={'Adjust duration, ' + minutes + ' minutes'}
					accessibilityState={{ expanded: adjusting }} onPress={() => setAdjusting(!adjusting)} style={styles.setting}>
					<Text style={styles.title}>{minutes} {minutes === 1 ? 'minute' : 'minutes'}</Text>
					<Text style={styles.edit}>Adjust</Text>
					<ShellIcon name={adjusting ? 'up' : 'sliders'} size={16} color={colors.gold} />
				</CuePressable>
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
			<ActionButton cue={false} label={(plan.drafting ? 'Add task & start ' : 'Start ') + label + (timed ? ' · ' + minutes + ' min' : '')} onPress={start} />
		</Card>
	</>;
}

const styles = StyleSheet.create({
	modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, backgroundColor: colors.surface, padding: 4, borderRadius: radius.medium },
	mode: { flexGrow: 1, flexBasis: 0, alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 58, borderWidth: 1, borderColor: 'transparent', borderRadius: radius.small, paddingVertical: 6 },
	twoAcross: { flexBasis: '45%' },
	modeText: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 11, textAlign: 'center' },
	highlight: { color: colors.gold, fontFamily: appFonts.semibold },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold + '99' },
	divider: { backgroundColor: colors.line, height: 1 },
	setting: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
	grow: { flex: 1 },
	title: { flex: 1, color: colors.ink, fontFamily: appFonts.semibold, fontSize: 20 },
	edit: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 13 },
	presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
	preset: { flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: radius.small },
	presetLabel: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
});
