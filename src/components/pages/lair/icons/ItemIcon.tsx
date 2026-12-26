import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { itemArt } from './catalogue';

export const ItemIcon = memo(function ItemIcon({ id, locked }: { id: string; locked?: boolean }) {
	const { name, color, rank, tier } = itemArt(id);
	const badge = locked ? 'lock' : tier;
	return <View style={[styles.tile, { backgroundColor: color + '12', borderColor: color + '54' }]}>
		<ShellIcon name={name ?? 'spark'} color={locked ? dragonTheme.colors.muted : color} size={28} />
		{(badge || rank) && <View style={styles.badge}>
			{badge ? <ShellIcon name={badge} size={13} color={dragonTheme.colors.gold} /> : <Text style={styles.rank}>{rank}</Text>}
		</View>}
	</View>;
});

const styles = StyleSheet.create({
	tile: { width: 50, height: 50, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
	badge: { position: 'absolute', bottom: -4, right: -4, borderRadius: 10, backgroundColor: dragonTheme.colors.canvas, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
	rank: { color: dragonTheme.colors.gold, fontFamily: appFonts.bold, fontSize: 10 },
});
