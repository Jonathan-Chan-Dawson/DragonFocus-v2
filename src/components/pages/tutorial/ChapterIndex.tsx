import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { dragonTheme } from '@/constants/dragon-theme';
import { Text, View } from 'react-native';
import { TUTORIAL_CHAPTERS } from './tutorial-chapters';
import { styles } from './tutorial.styles';

const { colors } = dragonTheme;

export function ChapterIndex({ active, select }: { active?: number; select: (index: number) => void }) {
	return <View style={styles.more}>
		{TUTORIAL_CHAPTERS.map((item, i) => <CuePressable key={item.id} accessibilityRole="button"
			accessibilityState={{ selected: i === active }} onPress={() => select(i)}
			style={({ pressed }) => [styles.row, i > 0 && styles.divider, (pressed || i === active) && styles.selected]}>
			<ShellIcon name={item.icon} size={19} color={i === active ? colors.gold : colors.muted} />
			<Text style={styles.label}>{item.label}</Text>
			<ShellIcon name={i === active ? 'book' : 'right'} size={16} color={colors.gold} />
		</CuePressable>)}
	</View>;
}
