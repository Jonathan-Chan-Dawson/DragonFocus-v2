import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { StyleSheet, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

const { colors, radius, space } = dragonTheme;

function Tool({ icon, label, onPress, expanded }: { icon: ShellIconName; label: string; onPress: () => void; expanded?: boolean }) {
	return (
		<CuePressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }}
			onPress={onPress} style={({ pressed }) => [styles.tool, expanded && styles.selected, pressed && styles.pressed]}>
			<ShellIcon name={icon} size={19} color={colors.gold} />
			<Text style={styles.label}>{label}</Text>
		</CuePressable>
	);
}

export type TimerPanel = 'capture' | 'options';

export function TimerActions({ panel, onToggle }: { panel?: TimerPanel; onToggle: (panel: TimerPanel) => void }) {
	const timer = useProductivityStore(useShallow(({ pomodoro }) => ({
		isPaused: pomodoro.isPaused,
		sessionMode: pomodoro.sessionMode,
		timerHidden: pomodoro.timerHidden,
		pause: pomodoro.pause,
		resume: pomodoro.resume,
		setTimerHidden: pomodoro.setTimerHidden,
	})));
	const label = timer.isPaused ? 'Resume' : 'Pause';
	return (
		<>
			<CuePressable cue={false} accessibilityRole="button" accessibilityLabel={label}
				onPress={timer.isPaused ? timer.resume : timer.pause}
				style={({ pressed }) => [styles.primary, timer.isPaused && styles.resume, pressed && styles.pressed]}>
				<ShellIcon name={timer.isPaused ? 'play' : 'pause'} color={colors.ink} />
				<Text style={styles.primaryText}>{label}</Text>
			</CuePressable>
			<View style={styles.bar}>
				{timer.sessionMode !== 'wall' && <Tool icon="timer" label={timer.timerHidden ? 'Show timer' : 'Hide timer'} onPress={() => timer.setTimerHidden(!timer.timerHidden)} />}
				{timer.sessionMode !== 'wall' && timer.sessionMode !== 'break' &&
					<Tool icon="edit" label="Capture" expanded={panel === 'capture'} onPress={() => onToggle('capture')} />}
				<Tool icon="sliders" label="Options" expanded={panel === 'options'} onPress={() => onToggle('options')} />
			</View>
		</>
	);
}

const styles = StyleSheet.create({
	primary: { flexDirection: 'row', gap: space.sm, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', minWidth: '54%', minHeight: 54, paddingHorizontal: space.xl, backgroundColor: colors.surfaceRaised, borderColor: colors.lineStrong, borderWidth: 1, borderRadius: radius.pill },
	resume: { backgroundColor: colors.crimson, borderColor: colors.crimson },
	primaryText: { fontFamily: appFonts.semibold, fontSize: 16, color: colors.ink },
	bar: { flexDirection: 'row', padding: 4, borderRadius: radius.medium },
	tool: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, paddingVertical: 6, gap: 4, borderRadius: radius.small },
	selected: { backgroundColor: colors.surfaceRaised },
	label: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, textAlign: 'center' },
	pressed: { opacity: 0.72 },
});
