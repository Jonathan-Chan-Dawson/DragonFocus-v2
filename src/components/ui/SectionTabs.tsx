import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { dragonTheme, appFonts } from '@/constants/dragon-theme';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CuePressable } from './CuePressable';

const { colors, radius } = dragonTheme;
type Section<T> = { id: T; short: string; label: string; icon: ShellIconName; warning: boolean; lock?: string };

export function SectionTabs<T extends string>({ tabs, value, onChange }: {
	tabs: Section<T>[]; value: T; onChange: (id: T) => void;
}) {
	const [width, setWidth] = useState(0);
	const [expanded, setExpanded] = useState(false);
	const { fontScale } = useWindowDimensions();
	const slots = width ? Math.max(3, Math.floor(width / (67 * Math.max(1, fontScale)))) : 4;
	const split = tabs.length > slots ? slots - 1 : tabs.length;
	const extra = tabs.slice(split);
	const current = extra.find(tab => tab.id === value);
	const moreTint = current || expanded ? colors.gold : colors.muted;
	const moreWarning = extra.some(tab => tab.warning);
	const select = (id: T) => {
		setExpanded(false);
		onChange(id);
	};
	const render = (tab: Section<T>, row = false) => {
		const selected = !tab.lock && tab.id === value;
		const tint = selected ? colors.gold : colors.muted;
		const hint = tab.lock ? ', unlocks at milestone ' + tab.lock : tab.warning ? ', needs attention' : '';
		return <CuePressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label + hint}
			accessibilityState={{ selected, disabled: !!tab.lock }} disabled={!!tab.lock} cue="select" onPress={() => select(tab.id)}
			style={({ pressed }) => [row ? styles.row : styles.tab, !row && tab.id === 'command' && { flex: 1.5 }, pressed && styles.pressed]}>
			<View>
				{tab.lock && !row ? <View style={styles.lock}>
					<ShellIcon name="lock" color={colors.muted} size={14} />
					<Text style={styles.label}>M{tab.lock}</Text>
				</View> : <ShellIcon name={tab.icon} color={tint} size={18} />}
				{tab.warning && <View style={styles.dot} />}
			</View>
			<Text numberOfLines={row ? undefined : 1} adjustsFontSizeToFit={!row} style={[styles.label, row && styles.full, !!tab.lock && { opacity: 0.8 }, selected && styles.active]}>{row ? tab.label : tab.short}</Text>
			{row && tab.lock ? <View style={styles.lockRow}>
				<ShellIcon name="lock" size={12} color={colors.muted} />
				{row && <Text style={styles.label}>M{tab.lock}</Text>}
			</View> : row && <ShellIcon name={selected ? 'check' : 'right'} size={16} color={tint} />}
			{selected && !row && <View style={styles.line} />}
		</CuePressable>;
	};
	return <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
		<View accessibilityRole="tablist" style={styles.strip}>
			{tabs.slice(0, split).map(tab => render(tab))}
			{extra.length > 0 && <CuePressable accessibilityRole="button" accessibilityLabel={(current ? current.label + ', more sections' : 'More sections') + (moreWarning ? ', needs attention' : '')}
				accessibilityState={{ expanded, selected: !!current }} onPress={() => setExpanded(!expanded)} style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
				<View>
					<ShellIcon name={current?.icon ?? 'grid'} size={18} color={moreTint} />
					<View style={styles.chevron}><ShellIcon name={expanded ? 'up' : 'down'} size={13} color={moreTint} /></View>
					{moreWarning && <View style={[styles.dot, styles.moreDot]} />}
				</View>
				<Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, (current || expanded) && styles.active]}>{current?.short ?? 'More'}</Text>
				{current && <View style={styles.line} />}
			</CuePressable>}
		</View>
		{expanded && extra.length > 0 && <View style={styles.list}>{extra.map(tab => render(tab, true))}</View>}
	</View>;
}

const styles = StyleSheet.create({
	strip: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line },
	tab: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 48, paddingVertical: 6 },
	label: { maxWidth: '100%', color: colors.muted, fontFamily: appFonts.medium, fontSize: 11, textAlign: 'center' },
	active: { color: colors.gold, fontFamily: appFonts.semibold },
	line: { height: 2, position: 'absolute', bottom: 0, left: '15%', right: '15%', backgroundColor: colors.gold, borderRadius: 2 },
	dot: { position: 'absolute', top: -1, right: -9, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold },
	list: { backgroundColor: colors.surface, borderRadius: radius.medium, marginTop: 6, padding: 5 },
	row: { flexDirection: 'row', minHeight: 48, gap: 12, paddingHorizontal: 12, alignItems: 'center' },
	full: { flex: 1, textAlign: 'left', fontSize: 14 },
	lock: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 18 },
	lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
	chevron: { position: 'absolute', top: 4, right: -15 },
	moreDot: { right: 23 },
	pressed: { opacity: 0.65 },
});
