import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable, type CuePressableProps } from './CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { milestoneLabel } from '@/data/world-data/milestones';
import { PAGE_UNLOCK_NOTICE_BY_ID } from '@/data/world-data/page-unlocks';
import { useAppStore } from '@/store/useAppStore';
import { useEffect, useRef, useState } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type LayoutRectangle, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, useReducedMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const { colors, radius, space } = dragonTheme;

export function PageIntro({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
	return (
		<Animated.View entering={FadeInDown.duration(360)} style={styles.intro}>
			{eyebrow ?
				<Text style={styles.eyebrow}>{eyebrow}</Text>
			:	null}
			<Text style={styles.title}>{title}</Text>
			{description ?
				<Text style={styles.description}>{description}</Text>
			:	null}
		</Animated.View>
	);
}

export function Card({ children, style, accent }: PropsWithChildren<{ style?: StyleProp<ViewStyle>; accent?: 'crimson' | 'gold' | 'violet' | 'blue' | 'green' }>) {
	return (
		<Animated.View layout={LinearTransition.duration(210)} style={[styles.card, accent ? { borderColor: colors[accent] + '88' } : null, style]}>
			{children}
		</Animated.View>
	);
}

export function SectionTitle({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
	return (
		<View style={styles.sectionHeader}>
			<View style={styles.sectionCopy}>
				<Text style={styles.sectionTitle}>{title}</Text>
				{detail ?
					<Text style={styles.sectionDetail}>{detail}</Text>
				:	null}
			</View>
			{action}
		</View>
	);
}

export function ActionButton({ label, tone = 'primary', compact = false, disabled, cue, onPress, onDisabledPress, onPressIn, onPressOut, style, ...props }: CuePressableProps & { label: string; tone?: 'primary' | 'secondary' | 'danger' | 'quiet'; compact?: boolean; onDisabledPress?: () => void }) {
	const scale = useSharedValue(1);
	const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
	return (
		<Animated.View style={[animatedStyle, disabled && styles.disabled]}>
			<CuePressable
				{...props}
				cue={disabled ? false : cue}
				accessibilityRole="button"
				accessibilityState={{ ...props.accessibilityState, disabled: Boolean(disabled) }}
				disabled={Boolean(disabled && !onDisabledPress)}
				onPress={disabled ? onDisabledPress : onPress}
				onPressIn={event => {
					onPressIn?.(event);
					// Reanimated shared values are intentionally mutable animation handles.
					// eslint-disable-next-line react-hooks/immutability
					scale.value = withSpring(0.96, { damping: 18, stiffness: 320 });
				}}
				onPressOut={event => {
					onPressOut?.(event);
					// eslint-disable-next-line react-hooks/immutability
					scale.value = withSpring(1, { damping: 18, stiffness: 320 });
				}}
				style={state => [styles.button, styles[`button_${tone}`], compact && styles.buttonCompact, state.pressed && styles.pressed, typeof style === 'function' ? style(state) : style]}>
				<Text style={[styles.buttonText, tone === 'secondary' && styles.buttonGoldText]}>{label}</Text>
			</CuePressable>
		</Animated.View>
	);
}

export function Chip({ label, selected = false, onPress, disabled = false }: { label: string; selected?: boolean; onPress?: () => void; disabled?: boolean }) {
	return (
		<CuePressable cue="select" accessibilityRole="button" accessibilityState={{ disabled, selected }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.chip, selected && styles.chipSelected, disabled && styles.disabled, pressed && styles.pressed]}>
			<Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
		</CuePressable>
	);
}


export function TabStrip<T extends string>({ tabs, value, onChange, milestone = Number.POSITIVE_INFINITY }: { tabs: readonly { id: T; label: string; unlockMilestone?: number; noticeId?: string; childNoticeIds?: readonly string[]; actionWarning?: boolean }[]; value: T; onChange: (tab: T) => void; milestone?: number }) {
	const noticesInitialized = useAppStore(state => state.pageUnlockNoticesInitialized);
	const seenNoticeIds = useAppStore(state => state.seenPageUnlockNoticeIds);
	const dismissNotice = useAppStore(state => state.dismissPageUnlockNotice);
	const currentTab = tabs.find(tab => tab.id === value);
	const currentUnlocked = milestone >= (currentTab?.unlockMilestone ?? 0);
	const currentNoticeId = currentTab?.noticeId;
	useEffect(() => {
		if (noticesInitialized && currentUnlocked && currentNoticeId && !seenNoticeIds.includes(currentNoticeId)) dismissNotice(currentNoticeId);
	}, [currentNoticeId, currentUnlocked, dismissNotice, noticesInitialized, seenNoticeIds]);
	const scroll = useRef<ScrollView>(null);
	const [offset, setOffset] = useState(0);
	const reduced = useReducedMotion();
	const [width, setWidth] = useState(0);
	const [contentWidth, setContentWidth] = useState(0);
	const [positions, setPositions] = useState<Record<string, LayoutRectangle>>({});
	const anchor = positions[value];
	const end = Math.max(0, contentWidth - width);
	const canGoBack = offset > 1;
	const canGoForward = width > 0 && offset < end - 1;
	const move = (distance: number) => {
		scroll.current?.scrollTo({ x: Math.max(0, Math.min(end, offset + distance)), animated: !reduced });
	};
	useEffect(() => {
		if (!anchor || !width) return;
		const x = Math.max(0, Math.min(end, anchor.x - (width - anchor.width) / 2));
		scroll.current?.scrollTo({ x, animated: !reduced });
	}, [anchor, end, reduced, width]);
	return (
		<View style={styles.tabFrame}>
			<ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabStrip}
				onLayout={event => setWidth(event.nativeEvent.layout.width)}
				onContentSizeChange={setContentWidth}
				scrollEventThrottle={32}
				onScroll={event => setOffset(event.nativeEvent.contentOffset.x)}>
				{tabs.map(tab => {
					const locked = milestone < (tab.unlockMilestone ?? 0);
					const selected = tab.id === value;
					const noticeIds = [tab.noticeId, ...(tab.childNoticeIds ?? [])].filter((id): id is string => Boolean(id));
					const warning = !locked && (Boolean(tab.actionWarning) || noticesInitialized && noticeIds.some(id => milestone >= (PAGE_UNLOCK_NOTICE_BY_ID[id]?.milestone ?? Number.POSITIVE_INFINITY) && !seenNoticeIds.includes(id)));
					const unlock = milestoneLabel(tab.unlockMilestone ?? 0);
					return (
						<CuePressable cue="select" key={tab.id} disabled={locked}
							accessibilityRole="tab" accessibilityState={{ selected, disabled: locked }}
							accessibilityLabel={locked ? `${tab.label}, unlocks at milestone ${unlock}` : warning ? `${tab.label}, needs attention` : tab.label}
							onLayout={event => {
								const layout = event.nativeEvent.layout;
								setPositions(previous => previous[tab.id]?.x === layout.x && previous[tab.id]?.width === layout.width
									? previous : { ...previous, [tab.id]: layout });
							}}
							onPress={() => {
								if (tab.noticeId) dismissNotice(tab.noticeId);
								onChange(tab.id);
							}}
							style={({ pressed }) => [styles.tab, selected && styles.tabActive, pressed && styles.pressed]}>
							{locked && <ShellIcon name="lock" color={colors.muted} size={13} />}
							<Text numberOfLines={1} style={[styles.tabLabel, selected && styles.tabLabelActive]}>{tab.label}</Text>
							{locked && <Text style={styles.unlock}>M{unlock}</Text>}
							{warning && <View style={styles.notice} />}
							{selected && <Animated.View entering={FadeIn.duration(180)} style={styles.underline} />}
						</CuePressable>
					);
				})}
			</ScrollView>
			{canGoBack && (
				<CuePressable accessibilityRole="button" accessibilityLabel="Show previous tabs" style={[styles.pager, { left: 0 }]} onPress={() => move(-width * 0.7)}>
					<ShellIcon name="left" size={17} color={colors.gold} />
				</CuePressable>
			)}
			{canGoForward && (
				<CuePressable accessibilityRole="button" accessibilityLabel="Show more tabs" style={[styles.pager, { right: 0 }]} onPress={() => move(width * 0.7)}>
					<ShellIcon name="right" size={17} color={colors.gold} />
				</CuePressable>
			)}
		</View>
	);
}

export function Stat({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'crimson' | 'gold' | 'green' | 'blue' }) {
	return (
		<View style={styles.stat}>
			<Text style={styles.statLabel}>{label}</Text>
			<Text numberOfLines={1} adjustsFontSizeToFit style={[styles.statValue, tone !== 'default' && { color: colors[tone] }]}>
				{value}
			</Text>
		</View>
	);
}

export function ProgressBar({ value, max = 100, color = colors.crimsonBright, label }: { value: number; max?: number; color?: string; label?: string }) {
	const safeValue = Number.isFinite(value) ? value : 0;
	const safeMaximum = Number.isFinite(max) && max > 0 ? max : 1;
	const width = `${Math.max(0, Math.min(100, (safeValue / safeMaximum) * 100))}%` as `${number}%`;
	return (
		<View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: safeMaximum, now: Math.min(safeMaximum, Math.max(0, safeValue)) }} style={styles.progressGroup}>
			{label ?
				<Text style={styles.progressLabel}>{label}</Text>
			:	null}
			<View style={styles.progressTrack}>
				<Animated.View layout={LinearTransition.duration(250)} style={[styles.progressFill, { width, backgroundColor: color }]} />
			</View>
		</View>
	);
}

export function EmptyState({ icon = '◇', title, description }: { icon?: string; title: string; description: string }) {
	return (
		<View style={styles.empty}>
			<Text style={styles.emptyIcon}>{icon}</Text>
			<Text style={styles.emptyTitle}>{title}</Text>
			<Text style={styles.emptyDescription}>{description}</Text>
		</View>
	);
}

export const uiStyles = StyleSheet.create({
	body: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 14, lineHeight: 21 },
	muted: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18 },
	row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
	wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

const styles = StyleSheet.create({
	intro: { gap: 5, paddingTop: 4 },
	eyebrow: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase' },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 28, lineHeight: 35, letterSpacing: -0.7 },
	description: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 13, lineHeight: 21, maxWidth: 620 },
	card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.large, padding: space.lg, gap: space.md, boxShadow: '0px 5px 14px rgba(4,2,9,0.18)' },
	sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md },
	sectionCopy: { flex: 1, gap: 3 },
	sectionTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 17, lineHeight: 23 },
	sectionDetail: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18 },
	button: { minHeight: 48, borderRadius: radius.medium, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1 },
	buttonCompact: { minHeight: 39, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.small },
	button_primary: { backgroundColor: '#AB374F', borderColor: '#E77179', borderBottomWidth: 3, borderBottomColor: '#772239' },
	button_secondary: { backgroundColor: '#3D2930', borderColor: '#876044' },
	button_danger: { backgroundColor: '#461C25', borderColor: colors.danger },
	button_quiet: { backgroundColor: colors.surfaceRaised, borderColor: colors.line },
	buttonText: { textAlign: 'center', color: '#FFF9F0', fontFamily: appFonts.semibold, fontSize: 13 },
	buttonGoldText: { color: colors.gold },
	pressed: { opacity: 0.72 },
	disabled: { opacity: 0.65 },
	chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	chipSelected: { backgroundColor: '#432C32', borderColor: '#DAA463' },
	chipText: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 12 },
	chipTextSelected: { color: colors.gold, fontFamily: appFonts.semibold },
	tabFrame: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line },
	tabStrip: { gap: 3 },
	tab: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 10, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
	tabActive: { backgroundColor: '#F8AD5313' },
	tabLabel: { fontFamily: appFonts.medium, fontSize: 13, color: colors.muted },
	tabLabelActive: { fontFamily: appFonts.semibold, color: colors.gold },
	unlock: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10, backgroundColor: colors.surfaceRaised, paddingHorizontal: 5, borderRadius: 5 },
	notice: { width: 7, height: 7, backgroundColor: colors.gold, borderRadius: 4 },
	underline: { position: 'absolute', bottom: 0, left: 4, right: 4, height: 3, borderRadius: 2, backgroundColor: colors.gold },
	pager: { position: 'absolute', width: 32, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvasRaised, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
	stat: { minWidth: 92, flex: 1, gap: 2 },
	statLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10, letterSpacing: 0.7, textTransform: 'uppercase' },
	statValue: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 15 },
	progressGroup: { gap: 6 },
	progressLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11 },
	progressTrack: { backgroundColor: '#0C0910', borderRadius: radius.pill, height: 9, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
	progressFill: { height: '100%', borderRadius: radius.pill },
	empty: { alignItems: 'center', gap: 7, paddingHorizontal: 22, paddingVertical: 30 },
	emptyIcon: { color: colors.gold, fontSize: 30 },
	emptyTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 16 },
	emptyDescription: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
