import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import type { Goal } from '@/types/goals.types';

const { colors } = dragonTheme;

export function CarryForward({ tasks, selected, onChange }: {
	tasks: Goal[]; selected?: string; onChange: (id?: string) => void;
}) {
	const [open, expand] = useState(false);
	if (!tasks.length) return null;
	if (tasks.length === 1) {
		const only = tasks[0];
		const checked = selected === only.id;
		return <CuePressable accessibilityRole="checkbox" accessibilityState={{ checked }} style={[styles.box, styles.row]}
			onPress={() => onChange(checked ? undefined : only.id)}>
			<ShellIcon name="sun" size={19} color={colors.gold} />
			<View style={styles.copy}>
				<Text style={styles.title}>{checked ? 'First tomorrow' : 'Start here tomorrow?'}</Text>
				<Text style={uiStyles.muted} numberOfLines={2}>{only.title}</Text>
			</View>
			<ShellIcon name={checked ? 'check' : 'add'} size={18} color={colors.gold} />
		</CuePressable>;
	}
	const task = tasks.find(item => item.id === selected);
	return <View style={styles.box}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.row}
			onPress={() => expand(!open)}>
			<ShellIcon name="sun" size={19} color={colors.gold} />
			<View style={styles.copy}>
				<Text style={styles.title}>{task ? 'First tomorrow' : 'Carry a task into tomorrow'}</Text>
				<Text style={uiStyles.muted}>{task ? task.title : 'Optional · Due dates stay the same'}</Text>
			</View>
			<ShellIcon name={open ? 'up' : 'down'} size={16} color={colors.gold} />
		</CuePressable>
		{open && tasks.map(item => <CuePressable key={item.id} accessibilityRole="checkbox" accessibilityState={{ checked: item.id === selected }}
			style={styles.row} onPress={() => { onChange(item.id === selected ? undefined : item.id); expand(false); }}>
			<ShellIcon name={item.id === selected ? 'check' : 'right'} size={16} color={colors.gold} />
			<Text style={[uiStyles.body, styles.copy]}>{item.title}</Text>
		</CuePressable>)}
	</View>;
}

const styles = StyleSheet.create({
	box: { backgroundColor: colors.surface, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10, paddingVertical: 6 },
	copy: { flex: 1, gap: 3 },
	title: { fontFamily: appFonts.semibold, fontSize: 14, color: colors.ink },
});
