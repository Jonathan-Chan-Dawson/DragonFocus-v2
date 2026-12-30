import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { CuePressable } from '@/components/ui/CuePressable';
import { moodIcon, moodIcons, quickMoods, type MoodIcon } from '@/constants/mood-icons';
import { dragonTheme } from '@/constants/dragon-theme';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { styles } from './options.styles';

const { colors } = dragonTheme;
export function MoodSettings() {
	const prefs = useProductivityStore(state => state.surveyPreferences);
	const [editing, edit] = useState('');
	const [name, rename] = useState('');
	const [icon, pick] = useState<MoodIcon>('heart');
	const [error, warn] = useState('');
	const [more, expand] = useState(false);
	const quick = quickMoods(prefs.emotions, prefs.pinnedMoods);
	const pinned = prefs.pinnedMoods.includes(editing);
	const select = (value: string) => {
		edit(value);
		pick(value ? moodIcon(value, prefs.moodIcons) : 'heart');
		rename('');
		warn('');
	};
	const save = () => {
		if (editing) prefs.setMoodIcon(editing, icon);
		else if (!prefs.addEmotion(name, icon)) return warn('Choose a different name. That feeling already exists.');
		else {
			expand(false);
			edit(name.trim().replace(/\s+/g, ' '));
			rename('');
			return;
		}
		select('');
	};
	const row = (value: string) => <CuePressable key={value} accessibilityRole="button" accessibilityState={{ selected: editing === value }}
		onPress={() => select(editing === value ? '' : value)} style={[s.choice, editing === value && s.selected]}>
		<ShellIcon name={moodIcon(value, prefs.moodIcons)} color={colors.gold} size={18} />
		<Text style={[uiStyles.body, { flexShrink: 1 }]}>{value}</Text>
		{prefs.pinnedMoods.includes(value) && <ShellIcon name="star" size={13} color={colors.gold} />}
	</CuePressable>;
	return <>
		<Card>
			<SectionTitle title="Quick feelings" detail="Tap to edit. Pin up to five for check-in and check-out. Empty slots fill automatically." />
			<View style={s.wrap}>{quick.map(row)}</View>
			{prefs.emotions.length > 5 && <ActionButton tone="quiet" label={more ? 'Show fewer' : 'All feelings (' + prefs.emotions.length + ')'} onPress={() => expand(!more)} />}
			{more && <View style={s.wrap}>{prefs.emotions.filter(value => !quick.includes(value)).map(row)}</View>}
		</Card>
		<Card accent="gold">
			<SectionTitle title={editing || 'Add a feeling'} action={<ShellIcon name={icon} size={26} color={colors.gold} />} />
			{!editing && <View style={styles.inputRow}><TextInput maxLength={32} accessibilityLabel="Feeling name" placeholder="e.g. Hopeful" placeholderTextColor={colors.muted}
				style={styles.input} value={name} onChangeText={value => { rename(value); warn(''); }} /></View>}
			<View style={s.wrap}>{moodIcons.map(value => <CuePressable key={value} accessibilityRole="button" accessibilityLabel={value}
				accessibilityState={{ selected: value === icon }} style={[s.choice, value === icon && s.selected]} onPress={() => pick(value)}>
				<ShellIcon name={value} size={21} color={value === icon ? colors.gold : colors.muted} />
			</CuePressable>)}</View>
			{!!error && <Text accessibilityRole="alert" style={uiStyles.muted}>{error}</Text>}
			<ActionButton label={editing ? 'Save icon' : 'Add feeling'} disabled={!editing && !name.trim()} onPress={save} />
			{!!editing && <>
				<ActionButton tone="secondary" disabled={!pinned && prefs.pinnedMoods.length >= 5} label={pinned ? 'Unpin' : prefs.pinnedMoods.length >= 5 ? 'Unpin a feeling first' : 'Pin to quick feelings'} onPress={() => prefs.togglePinnedMood(editing)} />
				<ActionButton tone="quiet" label="Done without changing icon" onPress={() => select('')} />
				<ActionButton tone="danger" label="Remove from surveys" onPress={() => { prefs.removeEmotion(editing); select(''); }} />
			</>}
		</Card>
	</>;
}
const s = StyleSheet.create({
	wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
	choice: { minHeight: 44, minWidth: 44, maxWidth: '100%', paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.canvas, borderRadius: 14, borderWidth: 1, borderColor: colors.line },
	selected: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
});
