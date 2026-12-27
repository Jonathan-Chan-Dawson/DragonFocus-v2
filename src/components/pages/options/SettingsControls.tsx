import { ProgressBar } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useState } from 'react';
import { Switch, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

const { colors, space } = dragonTheme;

export function SettingSlider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
	const [width, setWidth] = useState(1);
	const normalized = Math.max(0, Math.min(1, value));
	const setFromPress = (locationX: number) => onChange(Math.max(0, Math.min(1, locationX / width)));
	return (
		<View style={styles.sliderGroup}>
			<View style={styles.header}>
				<Text style={styles.label}>{label}</Text>
				<Text style={styles.value}>{Math.round(normalized * 100)}%</Text>
			</View>
			<Pressable
				accessibilityRole="adjustable"
				accessibilityLabel={label}
				accessibilityValue={{ min: 0, max: 100, now: Math.round(normalized * 100) }}
				onAccessibilityAction={event => onChange(normalized + (event.nativeEvent.actionName === 'increment' ? 0.05 : -0.05))}
				accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
				onLayout={(event: LayoutChangeEvent) => setWidth(Math.max(1, event.nativeEvent.layout.width))}
				onPress={event => setFromPress(event.nativeEvent.locationX)}
				style={styles.slider}>
				<View pointerEvents="none" style={styles.track}>
					<ProgressBar value={normalized * 100} color={colors.gold} />
					<View style={[styles.thumb, { left: `${normalized * 100}%` }]} />
				</View>
			</Pressable>
			<Text style={styles.scaleText}>Tap the track to adjust</Text>
		</View>
	);
}

export function ToggleRow({ label, detail, value, onChange, disabled }: { label: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
	return (
		<View style={styles.toggleRow}>
			<View style={styles.copy}><Text style={styles.label}>{label}</Text>{detail ? <Text style={styles.detail}>{detail}</Text> : null}</View>
			<Switch accessibilityLabel={label} accessibilityHint={detail} disabled={disabled} value={value} onValueChange={onChange} trackColor={{ true: colors.crimson, false: colors.lineStrong }} />
		</View>
	);
}

const styles = StyleSheet.create({
	sliderGroup: { paddingTop: space.xs },
	header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
	label: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	value: { color: colors.gold, fontFamily: appFonts.mono, fontSize: 12 },
	slider: { minHeight: 44, justifyContent: 'center' },
	track: { justifyContent: 'center' },
	thumb: { position: 'absolute', width: 16, height: 16, marginLeft: -8, borderRadius: 8, backgroundColor: colors.ink, borderColor: colors.gold, borderWidth: 2 },
	scaleText: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 11, textAlign: 'center' },
	toggleRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, borderTopColor: colors.line, borderTopWidth: 1, paddingTop: space.sm },
	copy: { flex: 1, gap: 2 },
	detail: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18 },
});
