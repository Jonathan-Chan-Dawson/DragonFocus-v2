import { hasSaveError, watchSaveErrors } from '@/store/persistence';
import { focusTime } from '@/components/pages/earth/living/week';
import { localDay } from '@/store/store-productivity/focus-history';
import { CuePressable } from '@/components/ui/CuePressable';
import { ShellIcon, type ShellIconName } from './ShellIcon';
import { formatDecimal } from '@/utils/decimal';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { ActionButton } from '@/components/ui/DragonUI';
import { SpellBackpack } from './SpellBackpack';
import { EffectsPanel } from '@/components/app-shell/EffectsPanel';
import { SecondaryPanel, type PanelMode } from '@/components/app-shell/SecondaryPanel';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { MILESTONES, milestoneLabel, worldMilestone, discoveryProgress } from '@/data/world-data/milestones';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { router, useIsFocused, useLocalSearchParams, useRoute, useScrollToTop } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { setTestSpeed, useTestClock } from '@/store/store-development/test-clock';
import { settleProgress } from '@/store/progress-clock';
import { Modal, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewProps } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Activity, createContext, useContext, useEffect, useRef, useSyncExternalStore, useState } from 'react';

const { colors, radius, space } = dragonTheme;
const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView);
const BACKGROUNDS = { nexus: colors.canvas, ember: '#1C0C0D', void: '#090713' } as const;

const menuItems = [
	{ label: 'Command Center', href: '/(_tabs)/earth?tab=command', milestone: 0 },
	{ label: 'Focus timers', href: '/(_tabs)/earth?tab=focus', milestone: 0 },
	{ label: 'Tasks & habits', href: '/(_tabs)/earth?tab=active', milestone: 0 },
	{ label: 'Surveys & history', href: '/(_tabs)/earth?tab=active&filter=surveys', milestone: 0 },
	{ label: 'Crimson Heart', href: '/(_tabs)/lair?tab=upgrades&view=heart', milestone: 0.25 },
	{ label: 'Hoard’s Cave', href: '/(_tabs)/earth?tab=hoard', milestone: 0.75 },
	{ label: 'Goal Multipliers', href: '/(_tabs)/lair?tab=production&view=goals', milestone: 3 },
	{ label: 'Dragon Pact', href: '/(_tabs)/archives?tab=pact', milestone: 2 },
	{ label: 'Game modes', href: '/(_tabs)/options?tab=modes', milestone: 0 },
	{ label: 'Tutorial', href: '/tutorial', milestone: 0 },
	{ label: 'Snackbox market', href: '/(_tabs)/archives?tab=market', milestone: 3 },
] as const;

const panelChoices: { id: PanelMode; label: string; icon: ShellIconName; hint: string; milestone: number }[] = [
	{ id: 'focus', icon: 'timer', hint: 'Focus time · Sessions · Longest', label: 'Focus', milestone: 0 },
	{ id: 'world', icon: 'earth', hint: 'Heart · Fury · Streak · Age', label: 'World', milestone: 0 },
	{ id: 'population', icon: 'people', hint: 'Population · Growth · Deaths', label: 'Population', milestone: 0 },
	{ id: 'resources', icon: 'energy', hint: 'Energy per second · Resources', label: 'Production', milestone: 0.25 },
	{ id: 'goals', icon: 'tasks', hint: 'Habits · Tasks · Surveys · Streaks', label: 'Goals', milestone: 0 },
	{ id: 'spells', icon: 'scrolls', hint: 'Stored · Active · Sizes', label: 'Spells', milestone: 3 },
];

// A modal can blur a tab while it remains visible underneath. Only suspend
// subscriptions when another tab is selected, preserving drafts and scroll state.
export const SelectedTab = createContext<string | undefined>(undefined);

type ScreenProps = PropsWithChildren<{ title: string; navigation?: React.ReactNode; panel: PanelMode; scrollProps?: ScrollViewProps }>;

export function DragonAppScreen(props: ScreenProps) {
	const selected = useContext(SelectedTab);
	const route = useRoute();
	return <Activity mode={selected && selected !== route.key ? 'hidden' : 'visible'}>
		<Dashboard {...props} />
	</Activity>;
}

function Dashboard({ title, navigation, panel, children, scrollProps }: ScreenProps) {
	const speed = useTestClock(state => state.speed);
	const milestone = useWorldStore(worldMilestone);
	const backgroundStyle = useAppStore(state => state.backgroundStyle);
	const brightness = useAppStore(state => state.brightness);
	const weatherEffects = useAppStore(state => state.weatherEffects);

	const focused = useIsFocused();
	const scroll = useRef<ScrollView>(null);
	useScrollToTop(scroll);
	const { tab, pillar, view, filter } = useLocalSearchParams<{ tab?: string; pillar?: string; view?: string; filter?: string }>();
	const reduced = useReducedMotion();
	const insets = useSafeAreaInsets();
	const destination = JSON.stringify([tab, pillar, view, filter]);
	const previous = useRef(destination);
	useEffect(() => {
		if (previous.current !== destination) scroll.current?.scrollTo({ y: 0, animated: false });
		previous.current = destination;
	}, [destination]);
	const sessionActive = useProductivityStore(state => state.pomodoro.status !== 'idle');
	const spellsUnlocked = milestone >= 3;
	const tremor = useSharedValue(0);
	const brightnessPulse = useSharedValue(0);
	useEffect(() => {
		if (focused && !reduced && weatherEffects.tremors) tremor.value = withRepeat(withSequence(withTiming(-1, { duration: 90 }), withTiming(1, { duration: 90 }), withTiming(0, { duration: 90 })), -1);
		else {
			cancelAnimation(tremor);
			tremor.value = 0;
		}
		return () => cancelAnimation(tremor);
	}, [focused, reduced, tremor, weatherEffects.tremors]);
	useEffect(() => {
		if (focused && !reduced && weatherEffects.brightness) brightnessPulse.value = withRepeat(withSequence(withTiming(0.06, { duration: 1_800 }), withTiming(0, { duration: 1_800 })), -1);
		else {
			cancelAnimation(brightnessPulse);
			brightnessPulse.value = 0;
		}
		return () => cancelAnimation(brightnessPulse);
	}, [focused, reduced, brightnessPulse, weatherEffects.brightness]);
	const tremorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tremor.value }] }));
	const brightnessOverlayStyle = useAnimatedStyle(() => ({ opacity: Math.abs(brightness - 1) * 0.22 + brightnessPulse.value }));
	const [menuOpen, setMenuOpen] = useState(false);
	const [panelOpen, setPanelOpen] = useState(false);
	const scope = [panel, tab, view].join('/');
	const [choice, setChoice] = useState<{ scope: string; mode: PanelMode }>();
	const chosenMode = choice?.scope === scope ? choice.mode : panel;
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const available = panelChoices.filter(choice => milestone >= choice.milestone);
	const panelMode = available.find(choice => choice.id === chosenMode)?.id ?? 'world';
	return (
		<AnimatedSafeAreaView edges={['top', 'left', 'right']} style={[styles.safe, { backgroundColor: BACKGROUNDS[backgroundStyle] }, tremorStyle]}>
			<DashboardHeader title={title} onMenu={() => setMenuOpen(true)}
				onConfigure={() => setPanelOpen(true)} />
			{sessionActive && <ActionButton label="Return to session" onPress={() => router.navigate("/focus-session")} />}
			{navigation && <View style={styles.frame}>{navigation}</View>}
			<ScrollView
				ref={scroll}
				{...scrollProps}
				keyboardShouldPersistTaps="handled"
				showsVerticalScrollIndicator={false}
				style={[styles.scroll, scrollProps?.style]}
				contentContainerStyle={[{ paddingBottom: 98 + insets.bottom }, scrollProps?.contentContainerStyle]}>
				{focused && !lockedIn && <Animated.View entering={reduced ? undefined : FadeInDown.duration(210)} style={styles.frame}>
					<View style={styles.metrics}>
						<View style={styles.heading}><SecondaryPanel key={panelMode} mode={panelMode} /></View>
						{spellsUnlocked && <SpellBackpack />}
					</View>
					{spellsUnlocked && <EffectsPanel />}
					<MilestoneBar milestone={milestone} />
				</Animated.View>}
				<Animated.View entering={reduced ? undefined : FadeInDown.duration(260)} style={styles.content}>
					{speed > 1 && <Text accessibilityRole="button" style={{ color: dragonTheme.colors.gold, padding: 12, textAlign: 'center' }}
						onPress={() => { settleProgress(); setTestSpeed(1); }}>Test clock ×{speed} · Return to normal speed</Text>}
					{children}

				</Animated.View>
			</ScrollView>
			<MenuModal visible={menuOpen} title="Dragon Focus" onClose={() => setMenuOpen(false)}>

				{menuItems.filter(item => milestone >= item.milestone && (!lockedIn || item.milestone === 0)).map(({ label, href }) => (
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
			<MenuModal visible={panelOpen && !lockedIn} centered title="Information panel" onClose={() => setPanelOpen(false)}>
				{available.map(choice => (
					<CuePressable
						cue="select"
						key={choice.id}
						accessibilityRole="button"
						accessibilityState={{ selected: choice.id === panelMode }}
						style={[styles.menuRow, styles.panelRow, choice.id === panelMode && styles.menuRowSelected]}
						onPress={() => {
							setChoice({ scope, mode: choice.id });
							scroll.current?.scrollTo({ y: 0, animated: !reduced });
							setPanelOpen(false);
						}}>
						<ShellIcon name={choice.icon} size={20} color={choice.id === panelMode ? colors.gold : colors.muted} />
						<View style={{ flex: 1, gap: 2 }}>
							<Text style={styles.menuLabel}>{choice.label}</Text>
							<Text style={styles.walletHint}>{choice.hint}</Text>
						</View>
						{choice.id === panelMode && <ShellIcon name="check" size={18} color={colors.gold} />}
					</CuePressable>
				))}
			</MenuModal>
			{weatherEffects.rain ? <Text pointerEvents="none" accessibilityElementsHidden style={styles.rain}>· ︙ · ︙ · ︙ · ︙ · ︙ ·{`\n`}︙ · ︙ · ︙ · ︙ · ︙{`\n`}· ︙ · ︙ · ︙ · ︙ ·{`\n`}︙ · ︙ · ︙ · ︙ · ︙</Text> : null}
			{brightness !== 1 || weatherEffects.brightness ? <Animated.View pointerEvents="none" style={[styles.brightnessOverlay, { backgroundColor: brightness > 1 || weatherEffects.brightness ? '#FFF4D7' : '#000' }, brightnessOverlayStyle]} /> : null}
		</AnimatedSafeAreaView>
	);
}

function MilestoneBar({ milestone }: { milestone: number }) {
	const next = MILESTONES.find(item => item.id > milestone);
	const percent = useWorldStore(state => next ? discoveryProgress(state.resourceStore, next) : 100);
	return <View style={styles.milestone}>
		<Text style={styles.level}>MILESTONE {milestoneLabel(milestone)}</Text>
		<View accessibilityRole="progressbar" accessibilityLabel={next ? 'Progress to Milestone ' + milestoneLabel(next.id) : 'All milestones reached'}
			accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }} style={styles.track}>
			<View style={{ width: `${percent}%`, height: 4, backgroundColor: colors.gold }} />
		</View>
	</View>;
}

function DashboardHeader({ title, onMenu, onConfigure }: {
	title: string; onMenu: () => void; onConfigure: () => void;
}) {
	const { width, fontScale } = useWindowDimensions();
	const { left, right } = useSafeAreaInsets();
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const compact = Math.min(width - left - right, 820) < 408 * Math.max(1, fontScale);
	const focused = useIsFocused();
	const energy = useWorldStore(state => focused && !lockedIn ? formatDecimal(state.resourceStore.resources.energy, 2, 'short') : '');
	const shards = useWorldStore(state => focused && !lockedIn ? formatDecimal(state.resourceStore.resources.shards, 2, 'short') : '');
	const failed = useSyncExternalStore(watchSaveErrors, hasSaveError, () => false);
	return (
		<View style={styles.header}>
			<View style={styles.headerInner}>
				<CuePressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={onMenu}
					style={({ pressed }) => [styles.iconButton, pressed && styles.menuRowSelected]}>
					<ShellIcon name="menu" color={colors.gold} />
				</CuePressable>
				<View style={styles.heading}>
					<Text accessibilityRole="header" numberOfLines={compact && fontScale > 1.15 ? 2 : 1} adjustsFontSizeToFit style={[styles.headerTitle, compact && styles.compactTitle]}>{title}</Text>
					{lockedIn && <Text style={styles.level}>LOCK-IN</Text>}
				</View>
				{lockedIn ? <FocusBalance /> : <CuePressable accessibilityRole="button"
					accessibilityLabel={`${energy} Energy, ${shards} Shards. Switch stats panel`}
					onPress={onConfigure} style={({ pressed }) => [styles.wallet, compact && styles.compactWallet, pressed && styles.walletActive]}>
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
					<ShellIcon name="sliders" color={colors.gold} size={15} />
				</CuePressable>}
			</View>
			{failed && <Text accessibilityRole="alert" style={styles.saveError}>Save failed · Retrying. Check device storage.</Text>}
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

function MenuModal({ visible, title, onClose, children, centered }: PropsWithChildren<{ centered?: boolean; visible: boolean; title: string; onClose: () => void }>) {
	const reduced = useReducedMotion();
	return (
		<Modal visible={visible} transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
			<View style={[styles.scrim, centered && { justifyContent: 'center', padding: 14 }]}>
				<CuePressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
				<Animated.View entering={reduced ? undefined : FadeInDown.duration(240)} style={[styles.drawer, centered && { maxWidth: 420, borderRadius: 24, padding: 14, paddingBottom: 14 }]}>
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
	header: { backgroundColor: colors.canvas },
	headerInner: { width: '100%', maxWidth: 820, alignSelf: 'center', minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: 6, gap: 6 },
	iconButton: { width: 44, height: 44, borderRadius: radius.small, alignItems: 'center', justifyContent: 'center' },
	heading: { flex: 1, minWidth: 0 },
	headerTitle: { color: colors.ink, fontFamily: appFonts.display, fontSize: 21, letterSpacing: -0.35 },
	compactTitle: { fontSize: 18 },
	level: { color: colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 1 },
	panelRow: { minHeight: 60, paddingVertical: 8, paddingHorizontal: 10, gap: 10 },
	walletHint: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12 },
	wallet: { maxWidth: '51%', borderRadius: 16, minHeight: 44, paddingHorizontal: 9, flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
	compactWallet: { width: '38%', maxWidth: 152, paddingHorizontal: space.sm, paddingVertical: space.xs, gap: space.xs },
	walletActive: { borderColor: '#B7885B', backgroundColor: '#2D1F2F' },
	balances: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
	stackedBalances: { flex: 1, minWidth: 0 },
	currency: { flexShrink: 1, minWidth: 33, flexDirection: 'row', alignItems: 'center', gap: 3 },
	amount: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 13, flexShrink: 1 },
	divider: { height: 18, width: 1, backgroundColor: colors.line },
	milestone: { width: '86%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 28 },
	saveError: { color: colors.danger, textAlign: 'center', fontFamily: appFonts.medium, padding: 4 },
	track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: colors.line },
	scroll: { flex: 1 },
	metrics: { flexDirection: 'row', alignItems: 'center', borderColor: colors.line, borderBottomWidth: 1 },
	frame: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: space.md, paddingTop: 0 },
	content: { paddingHorizontal: space.md, paddingTop: 0, width: '100%', maxWidth: 820, alignSelf: 'center', gap: space.md },
	scrim: { flex: 1, backgroundColor: '#050308D9', justifyContent: 'flex-end' },
	drawer: { width: '100%', maxWidth: 540, alignSelf: 'center', maxHeight: '90%', backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: colors.line, padding: space.lg, paddingBottom: 34, gap: 5 },
	drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: space.md },
	drawerTitle: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 21 },
	menuRow: { minHeight: 50, borderRadius: radius.medium, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.md },
	menuRowSelected: { backgroundColor: colors.surfaceRaised },
	menuLabel: { color: colors.ink, fontFamily: appFonts.medium, fontSize: 14 },
	rain: { position: 'absolute', zIndex: 20, top: 52, left: 0, right: 0, bottom: 0, color: '#A8CBFF55', fontSize: 34, lineHeight: 78, letterSpacing: 18, textAlign: 'center' },
	brightnessOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 21 },
});
