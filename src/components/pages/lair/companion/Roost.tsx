import { InfoTip } from '@/components/ui/InfoTip';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { nightShiftTapes, roostMemories, tapeDate, tapeLength } from './memories';
import { useCompanionName } from './useCompanion';

const { colors } = dragonTheme;

export function RoostMemories() {
	const name = useCompanionName();
	const history = useProductivityStore(state => state.pomodoro.focusHistory);
	const memories = useMemo(() => roostMemories(history), [history]);
	const [index, setIndex] = useState(0);
	if (!name || !memories.length) return null;
	const memory = memories[index % memories.length];
	return <View style={styles.panel}>
		<View style={styles.row}>
			<InfoTip plain title="Dragon memories" summary="Your dragon recalls moments from your saved focus sessions." effect={tapeDate(memory.record.date) + " · " + tapeLength(memory.record.seconds)}><ShellIcon name="spark" size={17} color={colors.gold} /></InfoTip>
			<Text accessibilityRole="header" style={styles.title}>What {name} remembers</Text>
		</View>
		<View accessibilityLiveRegion="polite" style={styles.memory}>
			<Text style={styles.stamp}>{tapeDate(memory.record.date)}  ·  {tapeLength(memory.record.seconds)}</Text>
			<Text style={styles.quote}>“{memory.line}”</Text>
			{memories.length > 1 && <CuePressable cue="select" accessibilityRole="button" style={styles.link}
				onPress={() => setIndex((index + 1) % memories.length)}>
				<Text style={styles.action}>Another memory</Text>
				<ShellIcon name="right" size={15} color={colors.gold} />
			</CuePressable>}
		</View>
	</View>;
}

/** An optional, untimed call and response. It can be read with all audio muted. */
export function NightShift({ milestone, archive = false }: { milestone: number; archive?: boolean }) {
	const history = useProductivityStore(state => state.pomodoro.focusHistory);
	const { reels, next } = useMemo(() => nightShiftTapes(history, milestone), [history, milestone]);
	const [knocks, setKnocks] = useState(0);
	const [index, setIndex] = useState(0);
	const open = knocks === 3;
	const current = reels[index];
	const cue = ['Knock three times', 'Two more knocks', 'One more knock', 'Close line'][knocks];
	return <View style={[styles.panel, archive && styles.archive]}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open }} cue={knocks === 2 ? 'gather' : 'tap'}
			accessibilityLabel={'Night Shift. ' + cue} accessibilityValue={{ text: knocks + ' of 3' }}
			onPress={() => { setKnocks((knocks + 1) % 4); setIndex(0); }} style={styles.row}>
			<ShellIcon name="moon" size={17} color={colors.gold} />
			<View style={styles.copy}>
				<Text style={styles.title}>Night Shift</Text>
				<Text accessibilityLiveRegion="polite" style={styles.clue}>{cue}</Text>
			</View>
			<View style={styles.wire}>
				{[1, 2, 3].map(n => <View key={n} style={[styles.lamp, n <= knocks && styles.lit]} />)}
			</View>
		</CuePressable>
		{open && <View accessibilityLiveRegion="polite" style={styles.body}>
			{current ? <>
				<Text style={styles.stamp}>MARA  /  TAPE {index + 1} OF {reels.length}</Text>
				<Text accessibilityRole="header" style={styles.heading}>{current.title}</Text>
				<Text style={styles.quote}>“{current.body}”</Text>
				<Text style={styles.clue}>Matched to your watch on {tapeDate(current.record.date)} · {tapeLength(current.record.seconds)}</Text>
			</> : <Text style={styles.quote}>“Mara, night watch. Leave the meter running while you focus. I can fit a message in the quiet.”</Text>}
			{index >= reels.length - 1 && next && <Text style={styles.clue}>{next}</Text>}
			<View style={styles.links}>
				{reels.length > 1 && <CuePressable accessibilityRole="button" cue="select" style={styles.link}
					onPress={() => setIndex((index + 1) % reels.length)}>
					<Text style={styles.action}>{index < reels.length - 1 ? 'Next tape' : 'Rewind'}</Text>
					<ShellIcon name={index < reels.length - 1 ? 'right' : 'loop'} size={14} color={colors.gold} />
				</CuePressable>}
				{!archive && milestone >= 1 && <CuePressable accessibilityRole="button" style={styles.link}
					onPress={() => router.navigate('/(_tabs)/archives?tab=secrets&file=pomodoro-blueprint')}>
					<ShellIcon name="scrolls" size={15} color={colors.gold} />
					<Text style={styles.action}>Duty roster</Text>
				</CuePressable>}
			</View>
		</View>}
	</View>;
}

const styles = StyleSheet.create({
	panel: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
	archive: { borderWidth: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
	row: { minHeight: 48, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9 },
	copy: { flex: 1 },
	title: { flexGrow: 1, flexShrink: 1, color: colors.ink, fontFamily: appFonts.semibold, fontSize: 13 },
	clue: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, lineHeight: 18 },
	wire: { flexDirection: 'row', gap: 8, paddingEnd: 3 },
	lamp: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.canvas, borderColor: colors.gold, borderWidth: 1 },
	lit: { backgroundColor: colors.gold, boxShadow: '0 0 9px 1px #FFB96799' },
	body: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12, gap: 6, backgroundColor: colors.surface },
	memory: { paddingHorizontal: 14, paddingBottom: 12, gap: 6 },
	stamp: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 12 },
	heading: { fontFamily: appFonts.display, fontSize: 23, color: colors.ink },
	quote: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 23 },
	links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
	link: { flexDirection: 'row', gap: 6, minHeight: 44, alignItems: 'center', alignSelf: 'flex-start' },
	action: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 13 },
});
