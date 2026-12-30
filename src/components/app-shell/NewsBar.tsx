import { ShellIcon } from './ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { getUnlockedNews, type NewsItem } from '@/data/news-data';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

const { colors, radius, space } = dragonTheme;

const chooseNews = (items: readonly NewsItem[], currentId?: string) => {
	if (items.length === 0) return undefined;
	const choices = items.length > 1 ? items.filter(item => item.id !== currentId) : items;
	return choices[Math.floor(Math.random() * choices.length)] ?? items[0];
};

export function NewsBar({ milestone }: { milestone: number }) {
	const unlockedItems = useMemo(() => getUnlockedNews(milestone), [milestone]);
	return <RotatingNewsBar key={milestone} items={unlockedItems} />;
}

function RotatingNewsBar({ items }: { items: readonly NewsItem[] }) {
	const reduced = useReducedMotion();
	const [itemId, setItemId] = useState<string | undefined>(() => chooseNews(items)?.id);
	const chooseNext = useCallback(() => {
		setItemId(currentId => chooseNews(items, currentId)?.id);
	}, [items]);

	useEffect(() => {
		if (reduced || items.length < 2) return;
		const rotation = setInterval(chooseNext, 20_000);
		return () => clearInterval(rotation);
	}, [chooseNext, items.length, reduced]);

	const item = items.find(candidate => candidate.id === itemId) ?? items[0];
	if (!item) return null;

	return (
		<View style={styles.bar}>
			<View style={[styles.badge, item.kind === 'tip' ? styles.tipBadge : styles.newsBadge]}>
				<ShellIcon name={item.kind === 'tip' ? 'spark' : 'scrolls'} color={colors.gold} size={13} />
				<Text style={styles.badgeText}>{item.kind === 'tip' ? 'TIP' : 'NEWS'}</Text>
			</View>
			<Animated.View key={item.id} entering={reduced ? undefined : FadeIn.duration(230)} style={styles.copy}>
				<Text style={styles.text}>{item.text}</Text>
			</Animated.View>
			<CuePressable accessibilityRole="button" accessibilityLabel="Show another news item" onPress={chooseNext} style={styles.nextButton}>
				<ShellIcon name="loop" color={colors.gold} size={18} />
			</CuePressable>
		</View>
	);
}

const styles = StyleSheet.create({
	bar: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, minHeight: 64, backgroundColor: colors.canvasRaised, borderRadius: radius.medium, borderWidth: 1, borderColor: colors.line },
	badge: { minWidth: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: space.xs, paddingVertical: 5, borderRadius: radius.pill },
	newsBadge: { backgroundColor: colors.goldSoft },
	tipBadge: { backgroundColor: colors.crimsonSoft },
	badgeText: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 9, letterSpacing: 0.7 },
	copy: { flex: 1, gap: 1 },
	text: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 12, lineHeight: 18 },
	nextButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: colors.surface },
});
