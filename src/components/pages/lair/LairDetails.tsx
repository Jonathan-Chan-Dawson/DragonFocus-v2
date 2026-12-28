import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';

const { colors } = dragonTheme;

export function LairDetails({ icon, label, summary, children }: PropsWithChildren<{ icon: ShellIconName; label: string; summary?: string }>) {
	const [open, setOpen] = useState(false);
	return <View>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open }}
			accessibilityLabel={[open ? 'Close details' : 'Show details', label, summary].filter(Boolean).join(', ')}
			onPress={() => setOpen(!open)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
			<ShellIcon name={icon} size={17} color={icon === 'heart' ? colors.crimsonBright : colors.gold} />
			<View style={styles.labels}>
				<Text style={styles.label}>{label}</Text>
				{summary && <Text style={styles.summary}>{summary}</Text>}
			</View>
			<ShellIcon name={open ? 'close' : 'down'} size={17} color={colors.muted} />
		</CuePressable>
		{open && <View style={styles.details}>{children}</View>}
	</View>;
}

const styles = StyleSheet.create({
	row: { flexDirection: 'row', minHeight: 46, gap: 8, alignItems: 'center', paddingHorizontal: 13, paddingVertical: 7 },
	labels: { flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'space-between', flex: 1, flexWrap: 'wrap' },
	label: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 12, flexShrink: 1 },
	summary: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12, flexShrink: 1 },
	details: { paddingHorizontal: 14, paddingBottom: 14, gap: 10 },
	pressed: { opacity: 0.7 },
});
