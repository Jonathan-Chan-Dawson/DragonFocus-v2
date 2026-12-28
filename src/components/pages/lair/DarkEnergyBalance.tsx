import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { styles } from './lair.styles';
import { Card, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { formatDecimal } from '@/utils/decimal';
import { Text, View } from 'react-native';

const { colors } = dragonTheme;

export function DarkEnergyBalance({ detail }: { detail: string }) {
	const darkEnergy = useWorldStore(state => state.resourceStore.resources.darkEnergy);
	return (
		<Card accent="violet" style={styles.resourceBalanceCard}>
			<View style={styles.resourceBalanceRow}>
				<ShellIcon name="darkEnergy" size={32} color={colors.violet} />
				<View style={styles.resourceBalanceCopy}>
					<Text style={styles.resourceBalanceLabel}>Available Dark Energy</Text>
					<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.resourceBalanceAmount}>{formatDecimal(darkEnergy)}</Text>
				</View>
			</View>
			<Text style={uiStyles.muted}>{detail}</Text>
		</Card>
	);
}
