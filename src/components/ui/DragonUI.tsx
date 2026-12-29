import { visibleDestinations } from '@/features/navigation/discovery';
import { SectionTabs } from './SectionTabs';
import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { CuePressable, type CuePressableProps } from './CuePressable';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { milestoneLabel } from '@/data/world-data/milestones';
import { PAGE_UNLOCK_NOTICE_BY_ID } from '@/data/world-data/page-unlocks';
import { useAppStore } from '@/store/useAppStore';
import { useEffect, useState } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const { colors, radius, space } = dragonTheme;

export function PageIntro({ eyebrow, title, description, centered }: { eyebrow?: string; title: string; description?: string; centered?: boolean }) {
	return (
		<Animated.View entering={FadeInDown.duration(360)} style={styles.intro}>
			{eyebrow ?
				<Text style={[styles.eyebrow, centered && styles.centered]}>{eyebrow}</Text>
			:	null}
			<Text style={[styles.title, centered && styles.centered]}>{title}</Text>
			{description ?
				<Text style={[styles.description, centered && styles.centered]}>{description}</Text>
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

export function SectionTitle({ title, detail, action, centered }: { title: string; detail?: string; action?: ReactNode; centered?: boolean }) {
	return (
		<View style={styles.sectionHeader}>
			<View style={styles.sectionCopy}>
				<Text style={[styles.sectionTitle, centered && styles.centered]}>{title}</Text>
				{detail ?
					<Text style={[styles.sectionDetail, centered && styles.centered]}>{detail}</Text>
				:	null}
			</View>
			{action}
		</View>
	);
}

export function ActionButton({ label, icon, tone = 'primary', compact = false, disabled, cue, onPress, onDisabledPress, onPressIn, onPressOut, style, ...props }: CuePressableProps & { label: string; icon?: ShellIconName; tone?: 'primary' | 'secondary' | 'danger' | 'quiet'; compact?: boolean; onDisabledPress?: () => void }) {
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
				{icon && <ShellIcon name={icon} size={17} color={tone === 'secondary' ? colors.gold : colors.ink} />}
				<Text style={[styles.buttonText, tone === 'primary' && styles.buttonPrimaryText, tone === 'secondary' && styles.buttonGoldText]}>{label}</Text>
			</CuePressable>
		</Animated.View>
	);
}

export function Chip({ label, selected = false, onPress, disabled = false, locked = false }: { label: string; selected?: boolean; onPress?: () => void; disabled?: boolean; locked?: boolean }) {
	return (
		<CuePressable cue="select" accessibilityRole="button" accessibilityState={{ disabled: disabled || locked, selected }} disabled={disabled || locked} onPress={onPress} style={({ pressed }) => [styles.chip, selected && styles.chipSelected, (disabled || locked) && styles.disabled, pressed && styles.pressed]}>
			{locked && <ShellIcon name="lock" color={colors.muted} size={13} />}
			<Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
		</CuePressable>
	);
}


export function TabStrip<T extends string>({ tabs: allTabs, value, onChange, milestone = Number.POSITIVE_INFINITY }: { tabs: readonly { id: T; label: string; icon?: ShellIconName; short?: string; unlockMilestone?: number; noticeId?: string; childNoticeIds?: readonly string[]; actionWarning?: boolean }[]; value: T; onChange: (tab: T) => void; milestone?: number }) {
	const noticesInitialized = useAppStore(state => state.pageUnlockNoticesInitialized);
	const seenNoticeIds = useAppStore(state => state.seenPageUnlockNoticeIds);
	const dismissNotice = useAppStore(state => state.dismissPageUnlockNotice);
	const tabs = visibleDestinations(allTabs, milestone);
	const currentTab = tabs.find(tab => tab.id === value);
	const currentUnlocked = !!currentTab && milestone >= (currentTab.unlockMilestone ?? 0);
	const currentNoticeId = currentTab?.noticeId;
	useEffect(() => {
		if (noticesInitialized && currentUnlocked && currentNoticeId && !seenNoticeIds.includes(currentNoticeId)) dismissNotice(currentNoticeId);
	}, [currentNoticeId, currentUnlocked, dismissNotice, noticesInitialized, seenNoticeIds]);
	const { width, fontScale } = useWindowDimensions();
	const [frameWidth, setFrameWidth] = useState(0);
	const hasNotice = (tab: (typeof tabs)[number]) => {
		const locked = milestone < (tab.unlockMilestone ?? 0);
		const noticeIds = [tab.noticeId, ...(tab.childNoticeIds ?? [])].filter((id): id is string => Boolean(id));
		return !locked && (Boolean(tab.actionWarning) || noticesInitialized && noticeIds.some(id => milestone >= (PAGE_UNLOCK_NOTICE_BY_ID[id]?.milestone ?? Number.POSITIVE_INFINITY) && !seenNoticeIds.includes(id)));
	};
	if (tabs.length < 2 && currentTab) return null;
	if (tabs[0]?.icon) return <SectionTabs value={value} onChange={onChange} tabs={tabs.map(tab => ({
		id: tab.id, label: tab.label, short: tab.short ?? tab.label, icon: tab.icon ?? 'grid', warning: hasNotice(tab),
		lock: milestone < (tab.unlockMilestone ?? 0) ? milestoneLabel(tab.unlockMilestone ?? 0) : undefined,
	}))} />;
	// Keep every destination reachable without paging, including after text or window resizing.
	const available = (frameWidth || width) / Math.max(1, fontScale);
	const minWidth = Math.max(...tabs.map(tab => (tab.short ?? tab.label).length)) > 10 ? 98 : 78;
	const capacity = Math.max(1, Math.floor(available / minWidth));
	const columns = Math.ceil(tabs.length / Math.ceil(tabs.length / capacity)) || 1;
	const cellWidth = available / columns;
	return (
		<View style={styles.tabFrame} onLayout={event => setFrameWidth(event.nativeEvent.layout.width)}>
			{tabs.map(tab => {
				const locked = milestone < (tab.unlockMilestone ?? 0);
				const selected = !locked && tab.id === value;
				const warning = hasNotice(tab);
				const unlock = milestoneLabel(tab.unlockMilestone ?? 0);
				const compact = cellWidth < tab.label.length * 7.4 + 12;
				return (
					<CuePressable cue="select" key={tab.id} disabled={locked}
						accessibilityRole="tab" accessibilityState={{ selected, disabled: locked }}
						accessibilityLabel={locked ? `${tab.label}, unlocks at milestone ${unlock}` : warning ? `${tab.label}, needs attention` : tab.label}
						onPress={() => {
							if (tab.noticeId) dismissNotice(tab.noticeId);
							onChange(tab.id);
						}}
						style={({ pressed }) => [styles.tab, { width: `${100 / columns}%` }, locked && styles.disabled, pressed && styles.pressed]}>
						<Text style={[styles.tabLabel, cellWidth < 110 && styles.tabSmall, selected && styles.tabLabelActive]}>{compact ? tab.short ?? tab.label : tab.label}</Text>
						{locked && <View style={styles.tabLock}><ShellIcon name="lock" color={colors.muted} size={11} /><Text style={styles.unlock}>M{unlock}</Text></View>}
						{warning && <View style={styles.notice} />}
						{selected && <View style={styles.underline} />}
					</CuePressable>
				);
			})}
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

export function EmptyState({ icon = 'spark', title, description }: { icon?: ShellIconName; title: string; description: string }) {
	return (
		<View style={styles.empty}>
			<ShellIcon name={icon} size={30} color={colors.gold} />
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
	centered: { alignSelf: 'center', textAlign: 'center' },
	intro: { gap: 5, paddingTop: 4 },
	eyebrow: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase' },
	title: { color: colors.ink, fontFamily: appFonts.display, fontSize: 29, lineHeight: 36, letterSpacing: -0.4 },
	description: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 13, lineHeight: 21, maxWidth: 620 },
	card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.large, padding: space.lg, gap: space.md },
	sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md },
	sectionCopy: { flex: 1, gap: 3 },
	sectionTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 17, lineHeight: 23 },
	sectionDetail: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18 },
	button: { flexDirection: 'row', gap: 8, minHeight: 48, borderRadius: radius.medium, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1 },
	buttonCompact: { minHeight: 42, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.small },
	button_primary: { backgroundColor: colors.crimson, borderColor: colors.crimsonBright },
	button_secondary: { backgroundColor: colors.goldSoft, borderColor: '#715139' },
	button_danger: { backgroundColor: '#461C25', borderColor: colors.danger },
	button_quiet: { backgroundColor: colors.surfaceRaised, borderColor: colors.line },
	buttonPrimaryText: { color: colors.ink },
	buttonText: { flexShrink: 1, textAlign: 'center', color: '#FFF9F0', fontFamily: appFonts.semibold, fontSize: 13 },
	buttonGoldText: { color: colors.gold },
	pressed: { opacity: 0.72 },
	disabled: { opacity: 0.65 },
	chip: { minHeight: 40, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 12, borderRadius: radius.small, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	chipSelected: { backgroundColor: colors.goldSoft, borderColor: '#DAA463' },
	chipText: { flexShrink: 1, textAlign: 'center', color: colors.muted, fontFamily: appFonts.medium, fontSize: 12 },
	chipTextSelected: { color: colors.gold, fontFamily: appFonts.semibold },
	tabFrame: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.line },
	tab: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, paddingVertical: 5 },
	tabLabel: { textAlign: 'center', fontFamily: appFonts.medium, fontSize: 13, color: colors.muted },
	tabSmall: { fontSize: 12 },
	tabLock: { flexDirection: 'row', alignItems: 'center', gap: 3 },
	tabLabelActive: { fontFamily: appFonts.semibold, color: colors.gold },
	unlock: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10 },
	notice: { position: 'absolute', top: 5, right: 5, width: 6, height: 6, backgroundColor: colors.gold, borderRadius: 4 },
	underline: { position: 'absolute', bottom: 0, left: 8, right: 8, height: 3, borderRadius: 2, backgroundColor: colors.gold },
	stat: { minWidth: 92, flex: 1, gap: 2 },
	statLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 10, letterSpacing: 0.7, textTransform: 'uppercase' },
	statValue: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 15 },
	progressGroup: { gap: 6 },
	progressLabel: { color: colors.muted, fontFamily: appFonts.medium, fontSize: 11 },
	progressTrack: { backgroundColor: '#0C0910', borderRadius: radius.pill, height: 9, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
	progressFill: { height: '100%', borderRadius: radius.pill },
	empty: { alignItems: 'center', gap: 7, paddingHorizontal: 22, paddingVertical: 30 },
	emptyTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 16 },
	emptyDescription: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 18, textAlign: 'center' },
});
