import { CuePressable } from '@/components/ui/CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WEEKDAYS } from '@/store/store-productivity/habit-schedule';
import type { Weekday } from '@/types/goals.types';
import { StyleSheet, Text, View } from 'react-native';

const { colors } = dragonTheme;

export function HabitDays({ days, onChange }: { days: Weekday[]; onChange: (days: Weekday[]) => void }) {
	return <View style={styles.week}>
		{WEEKDAYS.map(day => {
			const selected = days.includes(day);
			return <CuePressable key={day} cue="select" accessibilityRole="checkbox"
				accessibilityLabel={day[0].toUpperCase() + day.slice(1)} accessibilityState={{ checked: selected }}
				style={styles.touch}
				onPress={() => onChange(WEEKDAYS.filter(item => item === day ? !selected : days.includes(item)))}>
				<View style={[styles.day, selected && styles.selected]}>
					<Text style={[styles.label, selected && styles.active]}>{day[0].toUpperCase() + day[1]}</Text>
				</View>
			</CuePressable>;
		})}
	</View>;
}

const styles = StyleSheet.create({
	week: { flexDirection: 'row' },
	touch: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
	day: { width: '90%', maxWidth: 54, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.line },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold + '80' },
	label: { fontFamily: appFonts.semibold, color: colors.muted, fontSize: 12 },
	active: { color: colors.gold },
});
