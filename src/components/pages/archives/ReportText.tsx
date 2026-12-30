import { playCue } from '@/audio/cues';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import type { GovernmentLog } from '@/data/world-data/government-logs';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

const { colors } = dragonTheme;

/** Shared by the milestone card and the permanent copy in Secrets. */
export function ReportText({ file }: { file: GovernmentLog }) {
	const [expanded, setExpanded] = useState(false);
	const reducedMotion = useReducedMotion();
	const [label, text] = file.attachment;
	const firstLight = file.id === 'world-signal';
	// The egg answers the reader's first tap with two more knocks.
	const knocks = useRef<ReturnType<typeof setTimeout>[]>([]);
	useEffect(() => {
		const timers = knocks.current;
		return () => timers.forEach(timer => clearTimeout(timer));
	}, []);
	const toggle = () => {
		// A restored tab must not replay the attachment's tap cues.
		knocks.current.splice(0).forEach(timer => clearTimeout(timer));
		if (!expanded && firstLight) {
			for (const delay of [180, 410]) knocks.current.push(setTimeout(() => playCue('tap'), delay));
		}
		setExpanded(!expanded);
	};
	return (
		<View style={styles.content}>
			<Text style={styles.body}>{file.body}</Text>
			<View style={styles.envelope}>
				<CuePressable cue={expanded || firstLight ? 'tap' : 'gather'} accessibilityRole="button" accessibilityState={{ expanded }}
					accessibilityLabel={`Attachment, ${label}`} onPress={toggle}
					style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
					<ShellIcon name="scrolls" size={17} color={colors.gold} />
					<Text style={styles.label}>{label}</Text>
					<ShellIcon name={expanded ? 'up' : 'down'} size={15} color={colors.gold} />
				</CuePressable>
				{expanded && (
					<Animated.View entering={reducedMotion ? undefined : FadeIn.duration(170)} style={styles.attachment}>
						<Text style={styles.body}>{text}</Text>
						{file.id === 'pomodoro-blueprint' && <Text style={styles.note}>Pencilled under the signatures — “Find Night Shift in the Nexus. Knock three times. Bring a saved watch.”</Text>}
					</Animated.View>
				)}
			</View>
			{file.unlock && <Text style={styles.hint}>{file.unlock}</Text>}
		</View>
	);
}

const styles = StyleSheet.create({
	content: { gap: 12 },
	body: { fontFamily: appFonts.regular, color: colors.ink, fontSize: 15, lineHeight: 23 },
	envelope: { backgroundColor: colors.canvas, borderRadius: 12, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
	toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 46 },
	pressed: { backgroundColor: colors.goldSoft },
	label: { flex: 1, fontFamily: appFonts.semibold, color: colors.gold, fontSize: 14 },
	attachment: { marginHorizontal: 12, paddingVertical: 12, gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong },
	note: { fontFamily: appFonts.display, color: colors.gold, fontSize: 17, lineHeight: 23 },
	hint: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 13, lineHeight: 20 },
});
