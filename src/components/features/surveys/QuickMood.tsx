import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { moodIcon, quickMoods } from '@/constants/mood-icons';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function QuickMood({ mood, onChange, emotions }: { mood: string; onChange: (value: string) => void; emotions: string[] }) {
	const [expanded, setExpanded] = useState(false);
	const { moodIcons, pinnedMoods } = useProductivityStore(state => state.surveyPreferences);
	if (!emotions.length) return null;

	const quick = quickMoods(emotions, pinnedMoods);
	const more = emotions.filter(value => !quick.includes(value));
	const visible = expanded ? more : more.filter(value => value === mood);
	const toggle = (value: string) => onChange(value === mood ? '' : value);

	return (
		<View style={styles.section}>
			<View style={styles.row}>
				<Text accessibilityRole="header" style={styles.title}>How are you feeling?</Text>
				{more.length > 0 && (
					<CuePressable accessibilityRole="button" accessibilityLabel={expanded ? 'Show fewer feelings' : 'Show more feelings'}
						accessibilityState={{ expanded }} onPress={() => setExpanded(open => !open)} style={styles.more}>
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
							<ShellIcon name={moodIcon(value, moodIcons)} color={selected ? colors.gold : colors.muted} size={22} />
							<Text style={[styles.label, selected && styles.active]} numberOfLines={1} adjustsFontSizeToFit>{label(value)}</Text>
						</CuePressable>
					);
				})}
			</View>
			{visible.length > 0 && (
				<View style={styles.extras}>
					{visible.map(value => <CuePressable key={value} accessibilityRole="button" accessibilityState={{ selected: mood === value }} onPress={() => toggle(value)}
						style={[styles.extra, value === mood && styles.selected]}>
						<ShellIcon name={moodIcon(value, moodIcons)} color={value === mood ? colors.gold : colors.muted} size={18} />
						<Text style={styles.label}>{label(value)}</Text>
					</CuePressable>)}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	section: { width: '100%', gap: space.sm },
	row: { flexDirection: 'row', gap: space.xs },
	title: { flex: 1, alignSelf: 'center', color: colors.ink, fontFamily: appFonts.semibold, fontSize: 16 },
	more: { flexDirection: 'row', gap: space.xs, alignItems: 'center', minHeight: 44 },
	link: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 13 },
	option: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingVertical: space.sm, borderRadius: radius.small, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
	pressed: { opacity: 0.7 },
	label: { flexShrink: 1, maxWidth: '100%', fontFamily: appFonts.medium, color: colors.ink, fontSize: 12, textAlign: 'center' },
	active: { color: colors.gold },
	extra: { flexDirection: 'row', gap: 7, minHeight: 44, alignItems: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 14, maxWidth: '100%' },
	extras: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
