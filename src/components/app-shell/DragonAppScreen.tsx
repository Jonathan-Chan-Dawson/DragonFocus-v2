import { focusTime } from '@/components/pages/earth/living/week';
import { localDay } from '@/store/store-productivity/focus-history';
import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon } from './ShellIcon';
import { formatDecimal } from '@/utils/decimal';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { ActionButton } from '@/components/ui/DragonUI';
import { EffectsPanel } from '@/components/app-shell/EffectsPanel';
import { NewsBar } from '@/components/app-shell/NewsBar';
import { SecondaryPanel, type PanelMode } from '@/components/app-shell/SecondaryPanel';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { MILESTONES, milestoneLabel, milestoneForEnergy, milestoneProgress } from '@/data/world-data/milestones';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { router, useLocalSearchParams } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useEffect, useRef, useState } from 'react';

const { colors, radius, space } = dragonTheme;
const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);
const BACKGROUNDS = { nexus: colors.canvas, ember: '#1C0C0D', void: '#090713' } as const;

const menuItems = [
	{ label: 'Check-in survey', href: '/check-in-survey', milestone: 0 },
	{ label: 'Check-out survey', href: '/check-out-survey', milestone: 0 },
	{ label: 'View goals', href: '/(_tabs)/earth?tab=active', milestone: 0 },
	{ label: 'View account', href: '/(_tabs)/archives?tab=pact', milestone: 2 },
	{ label: 'Game modes', href: '/(_tabs)/options?tab=modes', milestone: 0 },
	{ label: 'Tutorial', href: '/tutorial', milestone: 0 },
	{ label: 'Snackbox market', href: '/(_tabs)/archives?tab=market', milestone: 3 },
] as const;

const panelChoices: { id: PanelMode; label: string; milestone: number }[] = [
	{ id: 'world', label: 'World', milestone: 0 },
	{ id: 'population', label: 'Population', milestone: 0.25 },
	{ id: 'resources', label: 'Production', milestone: 0.25 },
	{ id: 'goals', label: 'Goals', milestone: 0 },
	{ id: 'spells', label: 'Spells', milestone: 3 },
];

export function DragonAppScreen({ title, panel, children, scrollProps, simple }: PropsWithChildren<{ title: string; simple?: boolean; panel: PanelMode; scrollProps?: ScrollViewProps }>) {
	const milestone = useWorldStore(state => milestoneForEnergy(state.resourceStore.totalAllTime.energy));
	const backgroundStyle = useAppStore(state => state.backgroundStyle);
	const brightness = useAppStore(state => state.brightness);
	const weatherEffects = useAppStore(state => state.weatherEffects);
	const showNewsBar = useAppStore(state => state.showNewsBar);
	const scroll = useRef<ScrollView>(null);
	const { tab, pillar } = useLocalSearchParams<{ tab?: string; pillar?: string }>();
	const reduced = useReducedMotion();
	const insets = useSafeAreaInsets();
	useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [tab, pillar]);
	const sessionActive = useProductivityStore(state => state.pomodoro.status !== 'idle');
	const spellsUnlocked = milestone >= 3;
	const tremor = useSharedValue(0);
	const brightnessPulse = useSharedValue(0);
	useEffect(() => {
		if (!reduced && weatherEffects.tremors) tremor.value = withRepeat(withSequence(withTiming(-1, { duration: 90 }), withTiming(1, { duration: 90 }), withTiming(0, { duration: 90 })), -1);
		else {
			cancelAnimation(tremor);
			tremor.value = 0;
		}
		return () => cancelAnimation(tremor);
	}, [reduced, tremor, weatherEffects.tremors]);
	useEffect(() => {
		if (!reduced && weatherEffects.brightness) brightnessPulse.value = withRepeat(withSequence(withTiming(0.06, { duration: 1_800 }), withTiming(0, { duration: 1_800 })), -1);
		else {
			cancelAnimation(brightnessPulse);
			brightnessPulse.value = 0;
		}
		return () => cancelAnimation(brightnessPulse);
	}, [reduced, brightnessPulse, weatherEffects.brightness]);
	const tremorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tremor.value }] }));
	const brightnessOverlayStyle = useAnimatedStyle(() => ({ opacity: Math.abs(brightness - 1) * 0.22 + brightnessPulse.value }));
	const [menuOpen, setMenuOpen] = useState(false);
	const [panelOpen, setPanelOpen] = useState(false);
	const [chosenMode, setPanelMode] = useState<PanelMode>();
	const [expanded, setExpanded] = useState<boolean>();
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const shown = !lockedIn && (expanded ?? !simple);
	const available = panelChoices.filter(choice => milestone >= choice.milestone);
	const panelMode = available.find(choice => choice.id === (chosenMode ?? panel))?.id ?? 'world';
	return (
		<AnimatedSafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: BACKGROUNDS[backgroundStyle] }, tremorStyle]}>
			<DashboardHeader title={title} milestone={milestone} expanded={shown} onMenu={() => setMenuOpen(true)}
				onToggle={() => {
					setExpanded(!shown);
					if (!shown) scroll.current?.scrollTo({ y: 0, animated: !reduced });
				}} />
			{sessionActive && <ActionButton label="Return to session" onPress={() => router.navigate("/focus-session")} />}
			<ScrollView
				ref={scroll}
				{...scrollProps}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				style={[styles.scroll, scrollProps?.style]}
				contentContainerStyle={[{ paddingBottom: 98 + insets.bottom }, scrollProps?.contentContainerStyle]}>
				{shown && <Animated.View entering={reduced ? undefined : FadeInDown.duration(210)} style={styles.frame}>
					<SecondaryPanel key={panelMode} mode={panelMode} configure={() => setPanelOpen(true)} />
					{showNewsBar && <NewsBar milestone={milestone} />}
					{spellsUnlocked && <EffectsPanel />}
				</Animated.View>}
				<Animated.View entering={reduced ? undefined : FadeInDown.duration(260)} style={styles.content}>
					{children}
				</Animated.View>
			</ScrollView>
			<MenuModal visible={menuOpen} title="Dragon Focus" onClose={() => setMenuOpen(false)}>
				<Text style={styles.maker}>Made by Organization J</Text>
				{menuItems.filter(item => milestone >= item.milestone && (!lockedIn || !item.href.includes('archives'))).map(({ label, href }) => (
					<CuePressable
						key={label}
						accessibilityRole="button"
						style={({ pressed }) => [styles.menuRow, pressed && styles.menuRowSelected]}
						onPress={() => {
							setMenuOpen(false);
							router.navigate(href);
						}}>
						<Text style={styles.menuLabel}>{label}</Text>
						<ShellIcon name="right" size={16} color={colors.gold} />
					</CuePressable>
				))}
			</MenuModal>
			<MenuModal visible={panelOpen && !lockedIn} title="Information panel" onClose={() => setPanelOpen(false)}>
				{available.map(choice => (
					<CuePressable
						cue="select"
						key={choice.id}
						accessibilityRole="button"
						accessibilityState={{ selected: choice.id === panelMode }}
						style={[styles.menuRow, choice.id === panelMode && styles.menuRowSelected]}
						onPress={() => {
							setPanelMode(choice.id);
							setPanelOpen(false);
						}}>
						<Text style={styles.menuLabel}>{choice.label}</Text>
						{choice.id === panelMode && <ShellIcon name="check" size={18} color={colors.gold} />}
					</CuePressable>
				))}
			</MenuModal>
			{weatherEffects.rain ? <Text pointerEvents="none" accessibilityElementsHidden style={styles.rain}>· ︙ · ︙ · ︙ · ︙ · ︙ ·{`\n`}︙ · ︙ · ︙ · ︙ · ︙{`\n`}· ︙ · ︙ · ︙ · ︙ ·{`\n`}︙ · ︙ · ︙ · ︙ · ︙</Text> : null}
			{brightness !== 1 || weatherEffects.brightness ? <Animated.View pointerEvents="none" style={[styles.brightnessOverlay, { backgroundColor: brightness > 1 || weatherEffects.brightness ? '#FFF4D7' : '#000' }, brightnessOverlayStyle]} /> : null}
		</AnimatedSafeAreaView>
	);
}

function DashboardHeader({ title, milestone, expanded, onMenu, onToggle }: {
	title: string; milestone: number; expanded: boolean; onMenu: () => void; onToggle: () => void;
}) {
	const { width, fontScale } = useWindowDimensions();
	const { left, right } = useSafeAreaInsets();
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const compact = Math.min(width - left - right, 820) < 408 * Math.max(1, fontScale);
	const energy = useWorldStore(state => formatDecimal(state.resourceStore.resources.energy, 2, 'short'));
	const shards = useWorldStore(state => formatDecimal(state.resourceStore.resources.shards, 2, 'short'));
	const next = MILESTONES.find(item => item.id > milestone);
	const percent = useWorldStore(state => next ? milestoneProgress(state.resourceStore.totalAllTime.energy, next) : 100);
	return (
		<View style={styles.header}>
			<View style={styles.headerInner}>
				<CuePressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={onMenu}
					style={({ pressed }) => [styles.iconButton, pressed && styles.menuRowSelected]}>
					<ShellIcon name="menu" color={colors.gold} />
				</CuePressable>
				<View style={styles.heading}>
					<Text numberOfLines={compact && fontScale > 1.15 ? 2 : 1} adjustsFontSizeToFit style={[styles.headerTitle, compact && styles.compactTitle]}>{title}</Text>
					<Text numberOfLines={1} adjustsFontSizeToFit style={styles.level}>{lockedIn ? 'LOCK-IN' : 'MILESTONE ' + milestoneLabel(milestone)}</Text>
				</View>
				{lockedIn ? <FocusBalance /> : <CuePressable accessibilityRole="button" accessibilityState={{ expanded }}
					accessibilityLabel={`${energy} Energy, ${shards} Shards. ${expanded ? 'Collapse' : 'Expand'} information panel`}
					onPress={onToggle} style={({ pressed }) => [styles.wallet, compact && styles.compactWallet, (expanded || pressed) && styles.walletActive]}>
					<View style={compact ? styles.stackedBalances : styles.balances}>
						<View style={styles.currency}>
							<ShellIcon name="energy" size={compact ? 15 : 17} color={colors.gold} />
							<Text numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>{energy}</Text>
						</View>
						{!compact && <View style={styles.divider} />}
						<View style={styles.currency}>
							<ShellIcon name="shard" size={compact ? 15 : 18} color="#FF8992" />
							<Text numberOfLines={1} adjustsFontSizeToFit style={styles.amount}>{shards}</Text>
						</View>
					</View>
					<ShellIcon name={expanded ? 'up' : 'down'} color={colors.gold} size={15} />
				</CuePressable>}
			</View>
			{!lockedIn && <View accessibilityRole="progressbar" accessibilityLabel="Progress through current Energy milestone"
				accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} style={styles.track}>
				<View style={{ width: `${percent}%`, height: 2, backgroundColor: colors.gold }} />
			</View>}
		</View>
	);
}

function FocusBalance() {
	const seconds = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	return <View style={styles.balances}>
		<ShellIcon name="timer" size={17} color={colors.gold} />
		<Text style={styles.amount}>{focusTime(seconds)} today</Text>
	</View>;
}

function MenuModal({ visible, title, onClose, children }: PropsWithChildren<{ visible: boolean; title: string; onClose: () => void }>) {
	const reduced = useReducedMotion();
	return (
		<Modal visible={visible} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
			<View style={styles.scrim}>
				<CuePressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
				<Animated.View entering={reduced ? undefined : FadeInDown.duration(240)} style={styles.drawer}>
					<View style={styles.drawerHeader}>
						<Text style={styles.drawerTitle}>{title}</Text>
						<CuePressable accessibilityLabel="Close" accessibilityRole="button" style={styles.iconButton} onPress={onClose}>
							<ShellIcon name="close" color={colors.gold} />
						</CuePressable>
					</View>
					<ScrollView>{children}</ScrollView>
				</Animated.View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: colors.canvas },
	header: { backgroundColor: '#1D142B' },
	headerInner: { width: '100%', maxWidth: 820, alignSelf: 'center', minHeight: 72, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm, gap: 10 },
	iconButton: { width: 44, height: 44, borderRadius: 15, borderWidth: 1, borderColor: '#604262', backgroundColor: '#33243F', alignItems: 'center', justifyContent: 'center' },
	heading: { flex: 1, minWidth: 0 },
	headerTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 19, letterSpacing: -0.45 },
	compactTitle: { fontSize: 17 },
	level: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 9, letterSpacing: 1 },
	wallet: { maxWidth: '51%', borderRadius: 16, minHeight: 44, paddingHorizontal: 9, flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: '#100B19', borderWidth: 1, borderColor: colors.line },
	compactWallet: { width: '38%', maxWidth: 152, paddingHorizontal: space.sm, paddingVertical: space.xs, gap: space.xs },
	walletActive: { borderColor: '#B7885B', backgroundColor: '#2D1F2F' },
	balances: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
	stackedBalances: { flex: 1, minWidth: 0 },
	currency: { flexShrink: 1, minWidth: 33, flexDirection: 'row', alignItems: 'center', gap: 3 },
	amount: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 13, flexShrink: 1 },
	divider: { height: 18, width: 1, backgroundColor: colors.line },
	track: { height: 2, backgroundColor: '#503849' },
	scroll: { flex: 1 },
	frame: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: space.lg, paddingTop: space.md },
	content: { paddingHorizontal: space.lg, paddingTop: space.md, width: '100%', maxWidth: 820, alignSelf: 'center', gap: space.lg },
	scrim: { flex: 1, backgroundColor: '#050308D9', justifyContent: 'flex-end' },
	drawer: { width: '100%', maxWidth: 540, alignSelf: 'center', maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: colors.line, padding: space.lg, paddingBottom: 34, gap: 5 },
	drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: space.md },
	drawerTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 21 },
	maker: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 12, marginBottom: space.sm },
	menuRow: { minHeight: 50, borderRadius: radius.medium, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md },
	menuRowSelected: { backgroundColor: colors.surfaceRaised },
	menuLabel: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 14 },
	rain: { position: 'absolute', zIndex: 20, top: 52, left: 0, right: 0, bottom: 0, color: '#A8CBFF55', fontSize: 34, lineHeight: 78, letterSpacing: 18, textAlign: 'center' },
	brightnessOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 21 },
});
