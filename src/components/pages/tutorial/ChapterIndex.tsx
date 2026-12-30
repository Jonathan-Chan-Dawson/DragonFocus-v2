import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { dragonTheme } from '@/constants/dragon-theme';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { groups, guideSearch } from './guide-search';
import { styles } from './tutorial.styles';

const { colors } = dragonTheme;

export function ChapterIndex({ active, select }: { active?: number; select: (index: number) => void }) {
	const [query, search] = useState('');
	const [limit, show] = useState(6);
	const [open, expand] = useState('');
	const { lessons, items } = guideSearch(query);
	return <View style={{ gap: 12 }}>
		<View style={[styles.more, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }]}>
			<ShellIcon name="book" size={18} color={colors.gold} />
			<TextInput accessibilityLabel="Search lessons and items" placeholder="Try Resonance, Fury or habits" placeholderTextColor={colors.muted}
				value={query} onChangeText={value => { search(value); show(6); expand(''); }} style={[styles.label, { minHeight: 48 }]} />
			{!!query && <CuePressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => search('')} style={styles.close}>
				<ShellIcon name="close" color={colors.muted} size={17} />
			</CuePressable>}
		</View>
		{!items.length && !lessons.length && <Text style={styles.body}>No match. Try a shorter word or a building name.</Text>}
		{lessons.map(({ chapter: item, index: i }) => {
			const group = groups.find(([, id]) => id === item.id);
			return <View key={item.id} style={{ gap: 8 }}>
				{group && !query && <Text style={styles.kicker}>{group[0].toUpperCase()}</Text>}
				<CuePressable accessibilityRole="button" accessibilityState={{ selected: i === active }} onPress={() => select(i)}
					style={({ pressed }) => [styles.more, styles.row, (pressed || i === active) && styles.selected]}>
					<ShellIcon name={item.icon} size={19} color={colors.gold} />
					<View style={styles.copy}><Text style={styles.stepTitle}>{item.label}</Text><Text style={styles.body}>{item.title}</Text></View>
					<ShellIcon name={i === active ? 'book' : 'right'} size={16} color={colors.muted} />
				</CuePressable>
			</View>;
		})}
		{!!items.length && <Text style={styles.kicker}>ITEMS · {items.length}</Text>}
		{items.slice(0, limit).map(item => <View key={item.id} style={styles.more}>
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open === item.id }} style={styles.row}
				onPress={() => expand(open === item.id ? '' : item.id)}>
				<Text style={styles.label}>{item.name}</Text>
				<ShellIcon name={open === item.id ? 'up' : 'down'} color={colors.gold} size={16} />
			</CuePressable>
			{open === item.id && <Text style={styles.answer}>{item.detail}</Text>}
		</View>)}
		{items.length > limit && <CuePressable accessibilityRole="button" style={styles.row} onPress={() => show(limit + 10)}><Text style={styles.link}>Show more items</Text></CuePressable>}
	</View>;
}
