import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { styles } from './lair.styles';
import { uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { Text, View } from 'react-native';

const { colors } = dragonTheme;

export function DarkEnergyBalance({ detail }: { detail: string }) {
	const darkEnergy = useWorldStore(state => state.resourceStore.resources.darkEnergy);
	return (
		<View style={styles.resourceBalanceCard}>
			<View style={styles.resourceBalanceRow}>
				<ShellIcon name="darkEnergy" size={16} color={colors.violet} />
				<Text style={styles.resourceBalanceAmount}>{formatDecimal(darkEnergy)} Dark Energy</Text>
			</View>
			<Text style={uiStyles.muted}>{detail}</Text>
		</View>
	);
}
