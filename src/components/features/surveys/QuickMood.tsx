import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { Chip } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;
const preferred = ['great', 'good', 'okay', 'tired', 'meh', 'down', 'sad'];
const icons: Record<string, ShellIconName> = {
	great: 'spark', good: 'sun', okay: 'leaf', tired: 'moon', down: 'cloud', sad: 'rain', meh: 'haze', angry: 'fire',
	excited: 'spark', surprised: 'star', shocked: 'energy', enraged: 'fire', disgusted: 'wind',
	fulfilled: 'heart', calm: 'waves', content: 'sun', uneasy: 'cloud', confused: 'wind', anxious: 'anomaly',
	serene: 'leaf', sleepy: 'moon', bored: 'haze', drained: 'cloud', despair: 'rain',
};
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function QuickMood({ mood, onChange, emotions }: { mood: string; onChange: (value: string) => void; emotions: string[] }) {
	const [expanded, setExpanded] = useState(false);
	if (!emotions.length) return null;

	const favorites = preferred.flatMap(name => emotions.filter(value => value.toLowerCase() === name));
	const quick = [...new Set([...favorites, ...emotions])].slice(0, 5);
	const more = emotions.filter(value => !quick.includes(value));
	const visible = expanded ? more : more.filter(value => value === mood);
	const toggle = (value: string) => onChange(value === mood ? '' : value);

	return (
		<View style={styles.section}>
			<View style={styles.row}>
				<Text accessibilityRole="header" style={styles.title}>How are you feeling? <Text style={styles.optional}>(optional)</Text></Text>
				{more.length > 0 && (
					<CuePressable accessibilityRole="button" accessibilityLabel={expanded ? 'Show fewer feelings' : 'Show more feelings'}
						accessibilityState={{ expanded }} onPress={() => setExpanded(open => !open)} hitSlop={6} style={styles.more}>
						<Text style={styles.link}>{expanded ? 'Less' : 'More'}</Text>
						<ShellIcon name={expanded ? 'up' : 'down'} color={colors.muted} size={14} />
					</CuePressable>
				)}
			</View>
			<View style={styles.row}>
				{quick.map(value => {
					const selected = mood === value;
					return (
						<CuePressable key={value} cue="select" accessibilityRole="button" accessibilityLabel={label(value)}
							accessibilityState={{ selected }} onPress={() => toggle(value)}
							style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}>
							<ShellIcon name={icons[value.toLowerCase()] ?? 'heart'} color={selected ? colors.gold : colors.muted} size={22} />
							<Text style={[styles.label, selected && styles.active]} numberOfLines={1} adjustsFontSizeToFit>{label(value)}</Text>
						</CuePressable>
					);
				})}
			</View>
			{visible.length > 0 && (
				<View style={styles.extras}>
					{visible.map(value => <Chip key={value} label={label(value)} selected={value === mood} onPress={() => toggle(value)} />)}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: '100%', gap: space.sm },
	row: { flexDirection: 'row', gap: space.xs },
	title: { flex: 1, alignSelf: 'center', color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	optional: { fontFamily: appFonts.regular, color: colors.muted, fontSize: 12 },
	more: { flexDirection: 'row', gap: space.xs, alignItems: 'center', minHeight: 32 },
	link: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 13 },
	option: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.sm, borderRadius: radius.small, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
	pressed: { opacity: 0.7 },
	label: { fontFamily: appFonts.medium, color: colors.ink, fontSize: 12, textAlign: 'center' },
	active: { color: colors.gold },
	extras: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
