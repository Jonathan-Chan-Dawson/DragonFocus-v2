import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { itemArt } from './catalogue';

export const ItemIcon = memo(function ItemIcon({ id, locked }: { id: string; locked?: boolean }) {
	if (locked) return <View style={styles.sealed}>
		<ShellIcon name="lock" color="#B6A9C5" size={20} />
	</View>;
	const { name, color, rank, tier: badge } = itemArt(id);
	return <View style={[styles.tile, { backgroundColor: color + '12', borderColor: color + '54' }]}>
		<ShellIcon name={name ?? 'spark'} color={color} size={28} />
		{(badge || rank) && <View style={styles.badge}>
			{badge ? <ShellIcon name={badge} size={13} color={dragonTheme.colors.gold} /> : <Text style={styles.rank}>{rank}</Text>}
		</View>}
	</View>;
});

const styles = StyleSheet.create({
	sealed: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#0C0911', borderColor: '#393046', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
	tile: { width: 50, height: 50, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
	badge: { position: 'absolute', bottom: -4, right: -4, borderRadius: 10, backgroundColor: dragonTheme.colors.canvas, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
	rank: { color: dragonTheme.colors.gold, fontFamily: appFonts.bold, fontSize: 10 },
});
