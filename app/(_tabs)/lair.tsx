import { useStatsStore } from '@/store/useStatsStore';
import { fleetCapacity, fleetOutput, FOCUS_RANK_SECONDS } from '@/data/calculations/focus-economy';
import { armageddonGate, transcensionGate, runMinutes, eraMinutes } from '@/store/store-prestige/progression';
import { ResetProgress } from '@/components/pages/lair/ResetProgress';
import { localDay } from '@/store/store-productivity/focus-history';
import { producerDiscovery } from '@/components/pages/lair/producer-discovery';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { ItemIcon } from '@/components/pages/lair/icons/ItemIcon';
import { playCue } from '@/audio/cues';
import { CuePressable } from '@/components/ui/CuePressable';
import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ClickerList } from '@/components/pages/lair/ClickerList';
import { DragonInsight } from '@/components/pages/lair/companion/DragonInsight';
import { useCompanionName, useNexusLine } from '@/components/pages/lair/companion/useCompanion';
import { heartLine } from '@/components/pages/lair/companion/voice';
import { LairPurchaseButton, formatPurchaseCosts, missingPurchaseCosts } from '@/components/pages/lair/LairPurchaseButton';
import { LAIR_TABS, PRESTIGE_TABS, PRODUCTION_TABS, SPECIAL_PRODUCTION_TABS, UPGRADE_TABS, type LairTab, type PrestigeTab, type ProductionTab, type SpecialProductionTab, type UpgradeTab } from '@/components/pages/lair/lair-tabs';
import { styles } from '@/components/pages/lair/lair.styles';
import { ActionButton, Card, Chip, EmptyState, PageIntro, ProgressBar, SectionTitle, Stat, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { calculateProgressionPreview } from '@/data/calculations/progression-preview';
import { goalMultiplierValue, goalMultiplierXpRequirement } from '@/data/calculations/formula-goal-multipliers';
import { AMPLIFIERS, AMPLIFIER_EFFICIENCY_UPGRADES, AMPLIFIER_UNLOCK_LEVEL, APOCALYPSE_BOOST_UPGRADES, ARMAGEDDON_MONUMENTS, CRIMSON_HEART_UPGRADES, DEITIES, DRAGON_CLICKERS, FORGES, PRODUCERS, PRODUCER_GLOBAL_UPGRADES, PRODUCER_UPGRADES, RESPEC_POWERS, SPECIAL_GENERATORS, TITANS, TRANSCENSION_MONUMENTS } from '@/data/production-data';
import { MILESTONES, milestoneForEnergy, milestoneLabel } from '@/data/world-data/milestones';
import { useOnlineProgressStore } from '@/store/store-online-progress/_useOnlineProgressStore';
import { usePrestigeStore } from '@/store/store-prestige/_usePrestigeStore';
import { APOCALYPSE_GOAL_REQUIREMENTS, apocalypseUnlockCost, previewArmageddon } from '@/store/store-prestige/createArmageddonSlice';
import { calculateTranscensionRewards } from '@/store/store-prestige/createTrascensionSlice';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import type { SpellConversionMode } from '@/store/store-production-special/createConvertorSlice';
import { FUELABLE_MONUMENT_IDS } from '@/store/store-production-special/createMonumentsSlice';
import { useProductionStore, type ProductionStoreState } from '@/store/store-production/_useProductionStore';
import { getProducerDisplayName } from '@/store/store-production/createProducerSlice';
import type { RespecPowerId } from '@/store/store-production/createRespecSlice';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import type { ProductionItem, UnlockRequirement } from '@/types/production.types';
import { GOAL_MULTIPLIER_ARCHETYPES, type GoalMultiplierArchetype } from '@/types/goal-multiplier.types';
import type { ResourceAmounts } from '@/types/resources.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { SPELL_SIZES } from '@/data/world-data/spells';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { confirmAction } from '@/components/ui/confirmAction';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;
const COSMETIC_GLOWS = { classic: colors.crimsonSoft, ember: '#7A2D16', astral: '#40276B' } as const;
const feedbackLeft = (x: number, width: number, stageWidth: number) => stageWidth ? Math.max(8, Math.min(x - width / 2, stageWidth - width - 8)) : x - width / 2;
const feedbackTop = (y: number) => Math.max(8, y - 10);
export default function LairRoute() {
	const params = useLocalSearchParams<{ tab?: LairTab }>();
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const tab = LAIR_TABS.find(item => item.id === params.tab)?.id ?? 'nexus';
	const setTab = (next: LairTab) => router.setParams({ tab: next });
	const requiredMilestone = LAIR_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	const checkInRequired = useAppStore(state => state.requireDailyCheckIn);
	const checkOutRequired = useAppStore(state => state.requireDailyCheckOut);
	const checkedIn = useProductivityStore(state => state.surveys.checkInCompleted);
	const checkedOut = useProductivityStore(state => state.surveys.checkOutCompleted);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const panel = tab === 'nexus' ? 'world' : 'resources';
	const surveyGateAvailable = milestone >= 0.5;
	const needsCheckIn = (checkInRequired || mode === 'hard' || mode === 'hard-plus') && !checkedIn;
	const gated = surveyGateAvailable && tab !== 'nexus' && tab !== 'heart' && (needsCheckIn || checkOutRequired && !checkedOut);
	return (
		<DragonAppScreen title="Dragon's Lair" simple={tab === "nexus" && milestone < 0.25} panel={panel}>
			<TabStrip tabs={LAIR_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Lair chamber sealed" description={`Unlocks at Milestone ${milestoneLabel(requiredMilestone)}.`} />
			: gated ?
				<Card accent="gold">
					<SectionTitle title="The Lair is sleeping" detail={needsCheckIn ? "Check in to open production and prestige." : "Check out to open production and prestige."} />
					<ActionButton label={needsCheckIn ? "Begin check-in" : "Begin check-out"} onPress={() => router.push(needsCheckIn ? "/check-in-survey" : "/check-out-survey")} />
				</Card>
			: tab === 'nexus' ?
				<Nexus />
			: tab === 'heart' ?
				<CrimsonHeart />
			: tab === 'production' ?
				<Production />
			: tab === 'special' ?
				<SpecialProduction />
			: tab === 'upgrades' ?
				<Upgrades />
			:	<Prestige />}
		</DragonAppScreen>
	);
}


function Nexus() {
	const focused = useProductivityStore(state => state.pomodoro.dailyFocusDate === localDay(new Date()) ? state.pomodoro.dailyFocusedSeconds : 0);
	const target = [30, 900, 1800, 2700, 3600].find(seconds => seconds > focused);
	const numberFormat = useAppStore(state => state.numberFormat);
	const noSpritesMode = useAppStore(state => state.noSpritesMode);
	const cosmetic = useAppStore(state => state.dragonCosmetic);
	const heroFormat = numberFormat === 'scientific' ? 'scientific' : 'long';
	const resources = useWorldStore(state => state.resourceStore.resources);
	const heartCharge = useProductionSpecialStore(state => state.crimsonHeart.charge);
	const totalAllTimeEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const dragon = useWorldStore(state => state.resourceStore.dragon);
	const worldDragon = useWorldStore(state => state.dragonStore);
	const currentMilestone = milestoneForEnergy(totalAllTimeEnergy);
	const nextMilestone = MILESTONES.find(candidate => candidate.id > currentMilestone);
	const progression = calculateProgressionPreview(heartCharge);
	const stage = WORLD_CONSTANTS.dragonStages.find(item => item.id === dragon.stage) ?? WORLD_CONSTANTS.dragonStages[0];
	const nextStage = WORLD_CONSTANTS.dragonStages.find(item => item.minimumAgeDays > dragon.ageDays);
	const minutesLeft = nextStage ? Math.ceil((nextStage.minimumAgeDays - dragon.ageDays) * 1440) : 0;
	const timeLeft = minutesLeft < 60 ? minutesLeft + ' min' : minutesLeft < 1440 ? Math.ceil(minutesLeft / 60) + ' hr' : Math.ceil(minutesLeft / 1440) + ' days';
	const tap = useSharedValue(1);
	const reduced = useReducedMotion();
	const line = useNexusLine(dragon.stage, focused);
	const [stageWidth, setStageWidth] = useState(0);
	const [clickFeedback, setClickFeedback] = useState<{ id: number; x: number; y: number; energy: string; fury: string }>();
	const animated = useAnimatedStyle(() => ({ transform: [{ scale: tap.value }] }));
	return (
		<>
			<CuePressable
				cue="gather"
				accessibilityRole="button"
				accessibilityLabel={`Gather Energy from ${dragon.name}, ${stage.label}. ${line ?? ''}`}
				style={[styles.dragonStage, { paddingVertical: 12 }]}
				onLayout={event => setStageWidth(event.nativeEvent.layout.width)}
				onPress={event => {
					const reward = worldDragon.clickDragon();
					if (reward) {
						if (!reduced) tap.set(withSequence(withSpring(0.94), withSpring(1.03), withSpring(1)));
						const id = Date.now();
						setClickFeedback({ id, x: event.nativeEvent.locationX, y: event.nativeEvent.locationY, energy: reward.energy, fury: reward.fury });
						setTimeout(() => setClickFeedback(current => (current?.id === id ? undefined : current)), reduced ? 900 : 16);
					}
					return Boolean(reward);
				}}>
				<Scenery />
				<View pointerEvents="none" style={styles.energyBadge}>
					<Text numberOfLines={1} adjustsFontSizeToFit style={styles.badgeText}>{formatDecimal(resources.energy, 2, heroFormat)} Energy</Text>
				</View>
				<View style={[styles.dragonHalo, { backgroundColor: COSMETIC_GLOWS[cosmetic] }]} />
				<Animated.View style={[styles.dragonWrap, { alignItems: 'center', justifyContent: 'center' }, animated]}>
					{noSpritesMode ?
						<ShellIcon name="lair" size={94} color={colors.gold} />
					:	<DragonSprite stage={dragon.stage} size={218} />}
				</Animated.View>
				{clickFeedback ?
					<Animated.Text key={clickFeedback.id} exiting={reduced ? undefined : FadeOutUp.duration(900)} style={[styles.clickFeedback, { left: feedbackLeft(clickFeedback.x, 220, stageWidth), top: feedbackTop(clickFeedback.y) }]}>
						+{formatDecimal(clickFeedback.energy)} Energy{currentMilestone >= 0.25 ? ` · +${formatDecimal(clickFeedback.fury, 3)} Fury` : ''}
					</Animated.Text>
				:	null}
				<Text style={styles.dragonName} numberOfLines={1} adjustsFontSizeToFit>{dragon.name}</Text>
				<Text style={styles.dragonMeta}>
					{stage.label}  ·  Tap to gather Energy
				</Text>
				{line && <Text style={[styles.dragonMeta, { color: colors.gold, textTransform: 'none', textAlign: 'center', fontSize: 14, paddingVertical: 5, maxWidth: '94%' }]}>“{line}”</Text>}
			</CuePressable>
			<DragonInsight />
			<Card style={styles.energyHero}>
				<SectionTitle title={nextMilestone ? "Next unlock" : "Energy production"} detail={nextMilestone ? [formatDecimal(totalAllTimeEnergy), formatDecimal(nextMilestone.energy)].join(" / ") + " lifetime Energy" : "All known milestones reached"} />
				{nextMilestone && <ProgressBar value={totalAllTimeEnergy.div(nextMilestone.energy).times(100).toNumber()} label={"Milestone " + milestoneLabel(nextMilestone.id)} color={colors.gold} />}
				{currentMilestone < 0.25 ?
					<Text style={uiStyles.muted}>Unlock production and the Crimson Heart at 50 Energy. Tap your dragon or save five minutes of focus to start building.</Text>
				: progression.heartTicksPerSecond <= 0 ?
					<View style={styles.heartWarning}>
						<Text style={styles.heartWarningTitle}>Crimson Heart inactive</Text>
						<Text style={styles.heartWarningText}>Heart is at 0% — passive Energy generation is paused.</Text>
					</View>
				: 		<View style={styles.generationStats}>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Energy / tick</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.energyPerTick, 2, heroFormat)}</Text>
						</View>
						<View style={styles.generationStat}>
							<Text style={styles.generationLabel}>Heart ticks / second</Text>
							<Text style={styles.generationValue}>{formatDecimal(progression.heartTicksPerSecond, 3, heroFormat)}</Text>
						</View>
					</View>}
			</Card>
			<Card>
				<SectionTitle title={nextStage ? "Next form · " + nextStage.label : stage.label} detail={nextStage ? timeLeft + " of dragon age to go" : "Your companion has reached its final form."} action={<DragonSprite stage={nextStage?.id ?? stage.id} size={64} />} />
				{nextStage && <ProgressBar value={dragon.ageDays - stage.minimumAgeDays} max={nextStage.minimumAgeDays - stage.minimumAgeDays} color={colors.violet} />}
				<ActionButton tone="secondary" label={currentMilestone < 0.25 ? "Choose a focus session" : "Visit production"} onPress={() => currentMilestone < 0.25 ? router.navigate("/(_tabs)/earth?tab=today") : router.setParams({tab: "production"})} />
			</Card>
			{currentMilestone >= 0.25 ?
				<>
					<Card accent="gold">
						<SectionTitle title="Dragon Clickers" detail="These upgrades survive Armageddon and Transcension." />
						<Text style={uiStyles.muted}>Each tap starts at 1 Energy and +0.1 Fury. Less Angry Clicks can lower Fury to 0.01.</Text>
						<Text style={uiStyles.muted}>Buy the last visible clicker to reveal the next one.</Text>
					</Card>
					<ClickerList items={DRAGON_CLICKERS} />
				</>
			: null}
			<Card>
				<SectionTitle title="Daily focus rituals" detail={target ? "Earn your next ritual by banking more focused time today." : "All five focus milestones reached today."} />
				{target && <ProgressBar value={focused} max={target} color={colors.gold} label={[Math.floor(focused), target].join(" / ") + " seconds focused"} />}
				<ActionButton tone="secondary" label="Plan and focus" onPress={() => router.navigate("/(_tabs)/earth?tab=today")} />
			</Card>
		</>
	);
}

function Production() {
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	useProductionStore(state => state.levels);
	const goalMultiplier = useProductionStore(state => state.goalMultiplierStore.getProductionMultiplier());
	const online = useOnlineProgressStore.getState();
	const base = online.calculateProducerEnergy(1, 1, 'idle');
	const amplification = online.calculateAmplification();
	const saved = useStatsStore(state => state.pomodoroSeconds);
	const raw = base.times(amplification);
	const capacity = fleetCapacity(saved);
	const perTick = fleetOutput(raw, saved).times(goalMultiplier).times(online.calculateOtherEnergyMultipliers());
	const minutesLeft = Math.ceil((FOCUS_RANK_SECONDS - saved % FOCUS_RANK_SECONDS) / 60);
	const [tab, setTab] = useState<ProductionTab>('producers');
	const requiredMilestone = PRODUCTION_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	const [quantity, setQuantity] = useState(1);
	const items = tab === 'producers' ? PRODUCERS : AMPLIFIERS;
	return (
		<>
			<PageIntro eyebrow="Energy systems" title="Production" description="Start with a Solar Panel. Amplifiers multiply output across your whole fleet." />
			<TabStrip tabs={PRODUCTION_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Production system sealed" description={`Unlocks at Milestone ${requiredMilestone}.`} />
			:	<>
			<Card accent="gold">
				<SectionTitle
					title={
						tab === 'amplifiers' ? `⌁ ×${formatDecimal(amplification)} amplification`
						: tab === 'goals' ?
							`×${formatDecimal(goalMultiplier)} goal multiplier`
						:	`${formatDecimal(perTick)} Energy / Heart tick`
					}
					detail={tab === 'goals' ? 'Goal bonuses apply after fleet capacity.' :
						`${formatDecimal(raw)} raw · ${formatDecimal(capacity)} capacity${raw.gt(capacity) ? ' · Slower gains above capacity' : ''}`}
				/>
				{tab !== 'goals' && <ProgressBar color={colors.gold} value={saved % FOCUS_RANK_SECONDS} max={FOCUS_RANK_SECONDS}
					label={`${minutesLeft} more focus min to double capacity`} />}
			</Card>
			{tab === 'amplifiers' ? <DarkEnergyBalance detail="Used by Amplifier Efficiency upgrades in the Energy Upgrades chamber." /> : null}
			{tab === 'goals' ? <DarkEnergyBalance detail="Spend 10 Dark Energy per archetype to link its multiplier to total Amplifier output until Transcension." /> : null}
			{tab === 'goals' ? <GoalMultiplierList /> : <>
					<Card>
						<SectionTitle title="Purchase amount" detail="Sell returns half of the Energy purchase cost where selling is allowed." />
						<View style={uiStyles.wrap}>
							{[1, 10, 25, 100].map(amount => (
								<Chip key={amount} label={`×${amount}`} selected={quantity === amount} onPress={() => setQuantity(amount)} />
							))}
							<Chip label="MAX" selected={quantity === 999} onPress={() => setQuantity(999)} />
						</View>
					</Card>
					<ItemList items={items} quantity={quantity} />
			</>}
			</>}
		</>
	);
}

const GOAL_ARCHETYPE_COPY: Record<GoalMultiplierArchetype, { name: string; categories: string }> = {
	personal: { name: 'Personal', categories: 'Personal · Mental Health · Fun · Custom' },
	scholar: { name: "Scholar's", categories: 'Intellectual · Educational' },
	athlete: { name: "Athlete's", categories: 'Health · Fitness · Diet' },
	entrepreneur: { name: "Entrepreneur's", categories: 'Financial · Career' },
	fellowship: { name: "Fellowship's", categories: 'Family · Relationships · Community · Spiritual' },
	balanced: { name: 'Balanced', categories: 'Minimum progress across all five normal archetypes' },
};

function GoalMultiplierList() {
	const store = useProductionStore(useShallow(state => ({
		xp: state.goalMultiplierStore.xp,
		levels: state.goalMultiplierStore.levels,
		completedGoals: state.goalMultiplierStore.completedGoals,
		claimedShardLevels: state.goalMultiplierStore.claimedShardLevels,
		upgradeLevels: state.goalMultiplierStore.upgradeLevels,
		purchaseUpgrade: state.goalMultiplierStore.purchaseUpgrade,
		claimLevelShard: state.goalMultiplierStore.claimLevelShard,
		isUnlocked: state.goalMultiplierStore.isUnlocked,
		forgeLevel: state.levels['chaos-forge-gilding'] ?? 0,
		gildedArchetypes: state.forgingStore.gildedGoalArchetypes,
		setGildedTargets: state.forgingStore.setGildedTargets,
		getGildMultiplier: state.forgingStore.getGildMultiplier,
	})));
	const darkEnergy = useWorldStore(state => state.resourceStore.resources.darkEnergy);
	const gildCapacity = store.forgeLevel >= 6 ? GOAL_MULTIPLIER_ARCHETYPES.length : Math.min(5, store.forgeLevel);
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="Chaos's Forge" detail={store.forgeLevel > 0 ? `Level ${store.forgeLevel} · ${store.gildedArchetypes.length}/${gildCapacity} Gild slots selected` : 'Unlock the Forge to gild Level 2 archetypes. Upgrade costs are 10^(upgrade number) Plasma.'} />
				<Text style={uiStyles.muted}>Each archetype earns a level every 250 XP. Tap a ready level reward for 5 Shards. Gilding improves Goal Power after that archetype reaches Level 2.</Text>
			</Card>
			{GOAL_MULTIPLIER_ARCHETYPES.map(archetype => {
				const copy = GOAL_ARCHETYPE_COPY[archetype];
				const xp = store.xp[archetype];
				const level = store.levels[archetype];
				const completedGoals = store.completedGoals[archetype];
				const unlocked = store.isUnlocked(archetype);
				const amplifierLinked = store.upgradeLevels[archetype] > 0;
				const gilded = store.gildedArchetypes.includes(archetype);
				const gildEffect = store.getGildMultiplier(archetype, 'goal');
				const multiplier = goalMultiplierValue(xp, gildEffect);
				const goalPower = Math.max(0, (multiplier - 1) * 100);
				const levelRequirement = goalMultiplierXpRequirement(level);
				const xpIntoLevel = xp % levelRequirement;
				const rewardReady = store.claimedShardLevels[archetype] < level;
				const gildSlotsFull = !gilded && store.gildedArchetypes.length >= gildCapacity;
				return (
					<Card key={archetype} accent={gilded ? 'violet' : unlocked ? 'gold' : undefined}>
						<View style={styles.goalMultiplierHeader}>
							<ItemIcon id={archetype + '-goal-multiplier'} />
							<View style={styles.itemCopy}>
								<Text style={styles.itemName}>{copy.name} · Level {level}</Text>
								<Text style={uiStyles.muted}>{copy.categories}</Text>
								<Text style={styles.metric}>{formatDecimal(goalPower, 2)} Goal Power · ×{formatDecimal(multiplier, 3)}</Text>
							</View>
						</View>
						<ProgressBar value={xpIntoLevel} max={levelRequirement} color={colors.gold} label={`${formatDecimal(xp, 0)} total XP · ${formatDecimal(xpIntoLevel, 0)} / ${levelRequirement} to Level ${level + 1}`} />
						{!unlocked ?
							<Text style={uiStyles.muted}>Complete and harvest {Math.max(0, 5 - completedGoals)} more {copy.name.toLowerCase()} goal${5 - completedGoals === 1 ? '' : 's'} to unlock this archetype. Progress: {completedGoals}/5.</Text>
						: <Text style={styles.maxedText}>ARCHETYPE UNLOCKED</Text>}
						<View style={uiStyles.wrap}>
							{rewardReady ? <ActionButton cue="reward" compact tone="secondary" label={`Claim Level ${store.claimedShardLevels[archetype] + 1} · 5 Shards`} onPress={() => store.claimLevelShard(archetype)} /> : null}
							{unlocked && !amplifierLinked ? <LairPurchaseButton compact label="Link Amplifiers · 10 DE" disabled={darkEnergy.lt(10)} missing={darkEnergy.lt(10) ? [`Need ${formatDecimal(decimal(10).minus(darkEnergy))} more Dark Energy.`] : []} onPress={() => store.purchaseUpgrade(archetype)} /> : null}
							{unlocked && amplifierLinked ? <Text style={styles.maxedText}>AMPLIFIER LINKED</Text> : null}
							{store.forgeLevel > 0 && unlocked ? <ActionButton compact tone={gilded ? 'secondary' : 'quiet'} label={gilded ? 'Remove Gild' : level < 2 ? 'Gild · Level 2 Required' : gildSlotsFull ? 'Gild Slots Full' : 'Gild Archetype'} disabled={!gilded && (level < 2 || gildSlotsFull)} onPress={() => store.setGildedTargets('goal', gilded ? store.gildedArchetypes.filter(item => item !== archetype) : [...store.gildedArchetypes, archetype])} /> : null}
						</View>
					</Card>
				);
			})}
		</View>
	);
}

function ItemList({ items, quantity = 1, revealSequentially = false, purchaseItem }: { items: readonly ProductionItem[]; quantity?: number; revealSequentially?: boolean; purchaseItem?: (itemId: string, quantity: number) => boolean }) {
	const reverseItemLayout = useAppStore(state => state.reverseItemLayout);
	const store = useProductionStore(
		useShallow(state => ({
			levels: state.levels,
			unlockedItemIds: state.unlockedItemIds,
			unlockState: state.unlockState,
			effects: state.effects,
			producerStore: state.producerStore,
			forgedDeityIds: state.forgingStore.forgedDeityIds,
			forgedTitanIds: state.forgingStore.forgedTitanIds,
			setForgedTargets: state.forgingStore.setForgedTargets,
			getItem: state.getItem,
			getCosts: state.getCosts,
			canPurchase: state.canPurchase,
			isItemUnlocked: state.isItemUnlocked,
			purchase: state.purchase,
			sell: state.sell,
		})),
	);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const totalAllTime = useWorldStore(state => state.resourceStore.totalAllTime);
	const [showEarlier, setShowEarlier] = useState(false);
	const known = (id: string) => (store.levels[id] ?? 0) > 0 || store.unlockedItemIds.includes(id);
	const discovery = items[0]?.kind === 'producer' ? producerDiscovery(items, store.isItemUnlocked, known) : undefined;
	const firstLockedIndex = discovery ? -1 : items.findIndex(item => !store.isItemUnlocked(item.id));
	const visibleItems = discovery ? discovery.active : revealSequentially
		? items.filter((_, index) => index === 0 || (store.levels[items[index - 1]!.id] ?? 0) > 0)
		: items.filter((item, index) => store.isItemUnlocked(item.id) || index === firstLockedIndex);
	const blueprint = (item: ProductionItem, next = false) => {
		const index = items.indexOf(item);
		const previous = items[index - 1];
		const requirements: UnlockRequirement[] = [
			...(item.kind === 'amplifier' && previous ? [{ metric: 'owned-item' as const, itemId: previous.id, amount: AMPLIFIER_UNLOCK_LEVEL }] : []),
			...(item.unlocks ?? []),
		];
		const level = store.levels[item.id] ?? 0;
		return <Card key={item.id} style={styles.blueprintCard}>
			<View style={styles.blueprintHeader}>
				<ItemIcon id={item.id} locked />
				<View style={styles.blueprintCopy}>
					<Text style={styles.lockedLabel}>{next ? 'NEXT DISCOVERY · LOCKED' : level ? 'LOCKED · LEVEL ' + formatDecimal(level, 0) : 'LOCKED'}</Text>
					<Text style={styles.lockedName}>{next ? 'Unknown building' : item.name}</Text>
				</View>
			</View>
			{requirements.length ? requirements.map((requirement, i) => {
				const { label, value, progress } = blueprintRequirementProgress(requirement, store, resources, totalAllTime);
				const binary = requirement.metric === 'check-out' || requirement.metric === 'check-in';
				return <View key={i} style={styles.blueprintRequirement}>
					<View style={styles.blueprintRequirementRow}>
						<Text style={styles.blueprintRequirementLabel}>{label}</Text>
						{!binary && <Text style={styles.blueprintRequirementProgress}>{value}</Text>}
					</View>
					{!binary && <ProgressBar value={progress} color={progress >= 100 ? colors.green : colors.violet} />}
				</View>;
			}) : <Text style={styles.blueprintRequirementLabel}>Unlock the preceding discovery.</Text>}
		</Card>;
	};
	return (
		<View style={styles.itemList}>
			{visibleItems.map((item, index) => {
				const level = store.levels[item.id] ?? 0;
				if (!discovery && !store.isItemUnlocked(item.id)) return blueprint(item);
				const requestedCount = quantity === 999 ? maximumAffordable(store, item.id, resources) : quantity;
				const remainingLevels = item.maxLevel === undefined ? Number.POSITIVE_INFINITY : Math.max(0, item.maxLevel - level);
				const count = Math.min(requestedCount, remainingLevels);
				const costs = store.getCosts(item.id, Math.max(1, count));
				const maxed = remainingLevels === 0;
				const missing = maxed ? ['Maximum level reached.'] : missingPurchaseCosts(costs, resources);
				const progress = store.producerStore.progress[item.id];
				const forgeTarget = item.kind === 'deity' ? 'deity' : item.kind === 'titan' ? 'titan' : undefined;
				const forgeLevel = forgeTarget ? (store.levels[forgeTarget === 'deity' ? 'olympian-cyclopes-forge' : 'titan-cyclopes-forge'] ?? 0) : 0;
				const forgedIds = forgeTarget === 'deity' ? store.forgedDeityIds : store.forgedTitanIds;
				const forged = forgedIds.includes(item.id);
				const forgeSlotsFull = !forged && forgedIds.length >= Math.min(3, forgeLevel);
				const itemRate = item.kind === 'producer' && 'baseProduction' in item ? decimal(item.baseProduction).times(level) : decimal(0);
				const itemAmplification = item.kind === 'amplifier' && 'amplification' in item ? decimal(item.amplification).times(level) : decimal(0);
				return (
					<Animated.View key={item.id} entering={FadeInDown.delay(Math.min(index * 25, 250))}>
						<Card style={styles.itemCard}>
							<View style={[styles.itemRow, reverseItemLayout && styles.itemRowReversed]}>
								<ItemIcon id={item.id} />
								<View style={styles.itemCopy}>
									<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.itemLevel}>
										LEVEL {formatDecimal(level, 0)}{item.maxLevel === undefined ? '' : ` / ${formatDecimal(item.maxLevel, 0)}`}
									</Text>
									<Text style={styles.itemName}>
										{progress && item.kind === 'producer' ? getProducerDisplayName(item as (typeof PRODUCERS)[number], progress) : item.name}
									</Text>
									<Text style={uiStyles.muted}>
										{item.description}
									</Text>
									{item.kind === 'producer' ?
										<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.62} style={styles.metric}>
											Base · {formatDecimal(itemRate)} Energy / 100 ticks
										</Text>
									:	null}
									{item.kind === 'amplifier' ?
										<Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.62} style={styles.metric}>
											Base boost · +{formatDecimal(itemAmplification)}
										</Text>
									:	null}
								</View>
							</View>
							<View style={[styles.purchaseRow, reverseItemLayout && styles.itemRowReversed]}>
								<Text style={styles.cost}>{maxed ? 'Maximum level reached' : formatPurchaseCosts(costs) || 'Free'}</Text>
								<View style={styles.itemActions}>
									{maxed ? null : <LairPurchaseButton
										compact
										label={item.kind === 'deity' || item.kind === 'titan' ? (level > 0 ? 'Upgrade' : 'Summon') : item.maxLevel === 1 ? 'Unlock' : quantity === 999 ? `Buy MAX (${formatDecimal(count, 0)})` : `Buy ${formatDecimal(count, 0)}`}
										disabled={!count || !store.canPurchase(item.id) || missing.length > 0}
										missing={missing}
										onPress={() => (purchaseItem ?? store.purchase)(item.id, count)}
									/>}
								{level > 0 && (item.kind === 'producer' || item.kind === 'amplifier') ?
										<ActionButton cue="purchase" compact tone="quiet" label="Sell 1" onPress={() => store.sell(item.id, 1)} />
									:	null}
								{forgeTarget && level > 0 && forgeLevel > 0 ?
									<ActionButton
										compact
										tone={forged ? 'secondary' : 'quiet'}
										disabled={forgeSlotsFull}
										label={forged ? 'Forged' : forgeSlotsFull ? 'Forge slots full' : 'Forge'}
										onPress={() => store.setForgedTargets(forgeTarget, forged ? forgedIds.filter(id => id !== item.id) : [...forgedIds, item.id])}
									/>
								:	null}
								</View>
							</View>
						</Card>
					</Animated.View>
				);
			})}
			{discovery?.next && blueprint(discovery.next, true)}
			{!!discovery?.earlier.length && <>
				<CuePressable accessibilityRole="button" accessibilityState={{ expanded: showEarlier }} onPress={() => setShowEarlier(!showEarlier)} style={styles.earlier}>
					<ShellIcon name="lock" size={16} color={colors.muted} />
					<Text style={styles.blueprintRequirementLabel}>Earlier blueprints ({discovery.earlier.length})</Text>
					<ShellIcon name={showEarlier ? 'up' : 'down'} size={16} color={colors.muted} />
				</CuePressable>
				{showEarlier && discovery.earlier.map(item => blueprint(item))}
			</>}
		</View>
	);
}

type BlueprintProgressStore = Pick<ProductionStoreState, 'levels' | 'unlockedItemIds' | 'unlockState' | 'effects' | 'getItem'>;

const blueprintRequirementProgress = (requirement: UnlockRequirement, store: BlueprintProgressStore, resources: ResourceAmounts, totalAllTime: ResourceAmounts) => {
	const target = Math.max(1, requirement.amount ?? 1);
	const progress = (current: number | string, required = target) => decimal(current).div(Math.max(1, required)).max(0).min(1).times(100).toNumber();
	const count = (label: string, current: number | string, required = target) => ({ label, value: `${formatDecimal(current)} / ${formatDecimal(required)}`, progress: progress(current, required) });
	const complete = (label: string, done: boolean) => ({ label, value: done ? 'Complete' : '0 / 1', progress: done ? 100 : 0 });
	const resource = requirement.resource ?? 'energy';
	const resourceName = resource.replace(/([A-Z])/g, ' $1').replace(/^./, character => character.toUpperCase());
	switch (requirement.metric) {
		case 'milestone':
			return { label: `Reach Milestone ${milestoneLabel(requirement.amount ?? 0)}`, value: `${milestoneLabel(store.unlockState.milestone)} / ${milestoneLabel(requirement.amount ?? 0)}`, progress: progress(store.unlockState.milestone, requirement.amount ?? 0) };
		case 'check-in': return complete("Complete today’s check-in", store.unlockState.checkInCompleted);
		case 'check-out': return complete("Complete today’s check-out", store.unlockState.checkOutCompleted);
		case 'pomodoro-minutes': return count('Total Pomodoro focus minutes', store.unlockState.pomodoroMinutes);
		case 'pomodoro-sessions': return count('Completed Pomodoro sessions', store.unlockState.pomodoroSessions);
		case 'completed-goals': return count('Completed goals', store.unlockState.completedGoals);
		case 'completed-habits': return count('Completed habits', store.unlockState.completedHabits);
		case 'completed-tasks': return count('Completed tasks', store.unlockState.completedTasks);
		case 'population': return count('Current Population', resources.population.toString());
		case 'dragon-age': return count('Dragon age in days', store.unlockState.dragonAge);
		case 'dark-energy-earned': return count('Dark Energy earned', store.unlockState.darkEnergyEarned);
		case 'plasma-earned': return count('Plasma earned', store.unlockState.plasmaEarned);
		case 'resource-earned': return count(`${resourceName} earned all-time`, totalAllTime[resource].toString());
		case 'resource-amount': return count(`Current ${resourceName}`, resources[resource].toString());
		case 'owned-producer':
		case 'owned-item': {
			const itemId = requirement.itemId ?? '';
			return count(`${store.getItem(itemId)?.name ?? itemId.replaceAll('-', ' ')} item level`, store.levels[itemId] ?? 0);
		}
		case 'unlocked-item': {
			const itemId = requirement.itemId ?? '';
			return complete(`${store.getItem(itemId)?.name ?? itemId.replaceAll('-', ' ')} previously unlocked`, store.unlockedItemIds.includes(itemId));
		}
		case 'armageddons': return count('Armageddons committed', store.unlockState.armageddons);
		case 'transcensions': return count('Transcensions committed', store.unlockState.transcensions);
		case 'pantheon-members': {
			const members = Object.entries(store.levels).filter(([id, level]) => level > 0 && ['deity', 'titan'].includes(store.getItem(id)?.kind ?? '')).length;
			return count('Summoned Pantheon members', members);
		}
		case 'titan-equivalents': {
			const equivalents = Object.entries(store.levels).reduce((total, [id, level]) => total + (store.getItem(id)?.kind === 'titan' ? level : 0), 0);
			return count('Titan-equivalent levels', equivalents);
		}
		case 'effect': return complete(`Activate ${(requirement.effectId ?? 'required effect').replaceAll('-', ' ')}`, Boolean(requirement.effectId && store.effects[requirement.effectId]));
	}
};

const maximumAffordable = (store: Pick<ProductionStoreState, 'getCosts'>, itemId: string, resources: ResourceAmounts) => {
	const canAfford = (quantity: number) => Object.entries(store.getCosts(itemId, quantity)).every(([resource, cost]) => resources[resource as keyof ResourceAmounts].gte(cost!));
	if (!canAfford(1)) return 0;
	let low = 1;
	let high = 2;
	while (high < 1_000_000 && canAfford(high)) {
		low = high;
		high *= 2;
	}
	high = Math.min(high, 1_000_000);
	while (low + 1 < high) {
		const middle = Math.floor((low + high) / 2);
		if (canAfford(middle)) low = middle;
		else high = middle;
	}
	return canAfford(high) ? high : low;
};

function CrimsonHeart() {
	const minimal = useAppStore(state => state.noSpritesMode);
	const reduced = useReducedMotion();
	const name = useCompanionName();
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const heart = useProductionSpecialStore(useShallow(state => ({
		charge: state.crimsonHeart.charge,
		getMaximumCharge: state.crimsonHeart.getMaximumCharge,
		getTargetCharge: state.crimsonHeart.getTargetCharge,
	})));
	const upgrades = CRIMSON_HEART_UPGRADES;
	const pulse = useSharedValue(1);
	const [reply, setReply] = useState<{ taps: number; text: string }>();
	const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
	const onApp = heart.getTargetCharge('idle');
	const onPhone = heart.getTargetCharge('allowed-app');
	const blocked = heart.getTargetCharge('blocked-app');
	const offPhone = heart.getTargetCharge('off-app');
	const pomodoro = heart.getTargetCharge('pomodoro');
	const pomodoroBreak = heart.getTargetCharge('pomodoro-break');
	const maximumCharge = heart.getMaximumCharge();
	const heartPercent = Math.max(0, heart.charge);
	return (
		<>
			<PageIntro eyebrow="Real-time production clock" title="Crimson Heart" description="The Heart converts real seconds into ticks. Its upgrades survive Transcension and reset only through a respec." />
			<Card>
				<View style={styles.heartStatsRow}>
					<Stat label="Dragon Focus" value={`${onApp.toFixed(1)}%`} tone="crimson" />
					<Stat label="Allowed app" value={`${onPhone.toFixed(1)}%`} tone="blue" />
					<Stat label="Off phone" value={`${offPhone.toFixed(1)}%`} tone="gold" />
				</View>
				<View style={styles.heartStatsRow}>
					<Stat label="Blocked app" value={`${blocked.toFixed(1)}%`} tone="crimson" />
					<Stat label="Pomodoro" value={`${pomodoro.toFixed(1)}%`} tone="blue" />
					<Stat label="Break / Focus" value={`${pomodoroBreak.toFixed(1)}%`} tone="gold" />
				</View>
				<Text style={uiStyles.muted}>Affects all Energy, Population, Special Generation, Chaos Energy, and Dragon Fury ticks. It does not affect Harvests, conversions, the Incinerator, Shrines, or Spells. Lock-In and blocked apps always produce at 0%.</Text>
			</Card>
			<Card accent="crimson">
				<SectionTitle title="Current charge" detail="Game mode and the Dragon Pact scale the Heart and its maximum." />
				<CuePressable
					accessibilityRole="button"
					accessibilityLabel="Listen to the Crimson Heart"
					onPress={() => {
						if (!reduced) pulse.set(withSequence(withSpring(0.94), withSpring(1.05), withSpring(1)));
						if (name) setReply(previous => {
							const taps = (previous?.taps ?? 0) + 1;
							return { taps, text: heartLine(stage, heartPercent, maximumCharge, taps) };
						});
					}}
					style={styles.heartStage}>
					<Animated.View style={heartStyle}>{minimal ? <ShellIcon name="heart" size={106} color={colors.crimsonBright} /> : <DragonSprite stage="heart-of-chaos" size={164} />}</Animated.View>
				</CuePressable>
				{name && <Text accessibilityLiveRegion="polite" style={[styles.heartQuote, { position: 'relative', width: '100%', minHeight: 36 }]}>
					{reply ? `“${reply.text}”` : `Tap the Heart to hear ${name}.`}
				</Text>}
				<Text style={styles.heartNumber}>{heartPercent.toFixed(1)}%</Text>
				<Text style={styles.heartChargeDetail}>{heart.charge.toFixed(1)} / {maximumCharge.toFixed(0)} charge</Text>
				<ProgressBar value={heart.charge} max={maximumCharge} label={`Crimson Heart · ${heartPercent.toFixed(1)}%`} />
			</Card>
			<Card accent="gold">
				<SectionTitle title="Crimson Heart upgrades" detail="Buy one level of the last visible upgrade to reveal the next. Revealing an upgrade has no additional cost." />
				<Text style={uiStyles.muted}>Offline means an allowed app or off-phone time. Off-phone Tempo doubles only the off-phone target; Pomodoro Tempo multiplies Pomodoro and break targets by ten.</Text>
			</Card>
			<ItemList items={upgrades} revealSequentially />
		</>
	);
}

function SpecialProduction() {
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const [tab, setTab] = useState<SpecialProductionTab>('generation');
	const requiredMilestone = SPECIAL_PRODUCTION_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	return (
		<>
			<PageIntro eyebrow="Independent systems" title="Special Production" description="Generate resources, burn fuel for a temporary boost or convert your reserves." />
			<TabStrip tabs={SPECIAL_PRODUCTION_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Special system sealed" description={`Unlocks at Milestone ${requiredMilestone}.`} />
			: tab === 'generation' ?
				<ItemList items={SPECIAL_GENERATORS} />
			: tab === 'incinerator' ?
				<Incinerator />
			:	<Convertor />}
		</>
	);
}

function Incinerator() {
	const incinerator = useProductionSpecialStore(state => state.incinerator);
	const population = useWorldStore(state => state.populationStore);
	return (
		<>
			<Card accent="crimson">
				<SectionTitle title="Primordial Incinerator" detail={`Level ${incinerator.level} · ${formatDuration(incinerator.fuelSeconds)} fuel`} />
				<Text style={uiStyles.body}>
					Zombie effect ×{incinerator.getZombieEffect().toFixed(2)} · Cyborg effect ×{incinerator.getCyborgEffect().toFixed(2)}
				</Text>
				<View style={uiStyles.wrap}>
					{!incinerator.unlocked ?
						<ActionButton cue="purchase" label="Unlock" onPress={incinerator.unlock} />
					:	<>
							<ActionButton cue="purchase" label="Fuel 30 min" onPress={() => incinerator.fuel(30)} />
							<ActionButton cue="purchase" tone="secondary" label="Upgrade" onPress={incinerator.upgrade} />
						</>
					}
				</View>
			</Card>
			<Card>
				<SectionTitle title="Population threats" detail={`Zombies ${formatDecimal(population.zombies)} · Cyborgs ${formatDecimal(population.cyborgs)}`} />
				<View style={styles.itemList}>
					<Ability title="Plasma Nuke" unlocked={incinerator.nukeUnlocked} onUnlock={incinerator.unlockNuke} onUse={incinerator.useNuke} />
					<Ability title="Cyber Hack" unlocked={incinerator.cyberHackUnlocked} onUnlock={incinerator.unlockCyberHack} onUse={incinerator.useCyberHack} />
					<Ability title="Angry Virus" unlocked={incinerator.angryVirusUnlocked} onUnlock={incinerator.unlockAngryVirus} onUse={incinerator.useAngryVirus} />
				</View>
			</Card>
		</>
	);
}
function Ability({ title, unlocked, onUnlock, onUse }: { title: string; unlocked: boolean; onUnlock: () => boolean; onUse: () => boolean }) {
	return (
		<View style={styles.ability}>
			<Text style={styles.itemName}>{title}</Text>
			<ActionButton cue={unlocked ? 'select' : 'purchase'} compact tone={unlocked ? 'danger' : 'quiet'} label={unlocked ? 'Activate' : 'Unlock'} onPress={unlocked ? onUse : onUnlock} />
		</View>
	);
}

function Convertor() {
	const { converter, spellInventory } = useProductionSpecialStore(useShallow(state => ({ converter: state.convertor, spellInventory: state.spells.spellInventory })));
	const { ageDays, bestDragonAge } = useWorldStore(useShallow(state => ({ ageDays: state.resourceStore.dragon.ageDays, bestDragonAge: state.dragonStore.bestDragonAge })));
	const [darkPlasmaAmount, setDarkPlasmaAmount] = useState('1');
	const [spellMode, setSpellMode] = useState<SpellConversionMode>('next-size');
	const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>([]);
	const erosUses = converter.erosConversionDate === new Date().toISOString().slice(0, 10) ? converter.erosConversionsToday : 0;
	const erosPlasmaCost = decimal(4).pow(erosUses);
	const agePlasmaCost = decimal(4).pow(Math.floor(ageDays));
	const spellModeCopy: Record<SpellConversionMode, string> = {
		'next-size': '3 same-type spells → 1 next size (up to Titanic)',
		mega: 'All 6 different types at one size → 1 Mega spell',
		'next-mega-size': '3 same-type Mega spells → 1 next-size Mega',
		split: '1 spell → 2 spells of the next smaller size',
		'divine-upgrade': 'Divine I → Impossible or Divine II → Infinity',
	};
	const toggleSpell = (id: string) => setSelectedSpellIds(current => current.includes(id) ? current.filter(selected => selected !== id) : [...current, id]);
	const convertSelectedSpells = () => {
		if (converter.convertSpells(spellMode, selectedSpellIds)) setSelectedSpellIds([]);
	};
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="The Convertor" detail="Uses Quarks to reshape special currencies and spells. Converted outputs never increase lifetime, Armageddon, or Transcension earned totals." />
				<Text style={uiStyles.body}>Choose a mode below. The converter is available after the Primordial Convertor monument is active.</Text>
			</Card>
			<Card>
				<SectionTitle title="Special Plasma → Plasma" detail="Choose a special plasma source when one is available. This currency is not currently generated in the resource model." />
				<Text style={uiStyles.muted}>The source picker will appear here when a special plasma type is unlocked; no conversion rate is invented until that source is defined.</Text>
			</Card>
			<Card>
				<SectionTitle title="Dark Plasma → Dark Energy" detail="1 Quark + N Dark Plasma → N × 100 Dark Energy" />
				<View style={styles.converterInputRow}>
					<TextInput value={darkPlasmaAmount} onChangeText={setDarkPlasmaAmount} keyboardType="decimal-pad" style={styles.converterInput} />
					<Text style={uiStyles.body}>Dark Plasma</Text>
					<ActionButton compact label="Convert" onPress={() => converter.convertDarkPlasmaToDarkEnergy(Number(darkPlasmaAmount))} />
				</View>
			</Card>
			<Card>
				<SectionTitle title="Quark exchange" detail="Nano-Quarks are displayed as Micro-Quarks in the current resource model." />
				<View style={styles.ability}><Text style={styles.itemName}>1 Quark → 10,000 Micro-Quarks</Text><ActionButton compact label="Convert" onPress={converter.convertQuarkToMicroQuarks} /></View>
				<View style={styles.ability}><Text style={styles.itemName}>1 Shard + 1,000,000 Micro-Quarks → 1 Quark</Text><ActionButton compact label="Convert" onPress={converter.convertMicroQuarksToQuark} /></View>
			</Card>
			<Card>
				<SectionTitle title="Spell Conversion Mode" detail={`${spellModeCopy[spellMode]} · 1 Quark per conversion`} />
				<View style={uiStyles.wrap}>{(Object.keys(spellModeCopy) as SpellConversionMode[]).map(mode => <Chip key={mode} label={modeCopyLabel(mode)} selected={spellMode === mode} onPress={() => { setSpellMode(mode); setSelectedSpellIds([]); }} />)}</View>
				{spellInventory.length ?
					<View style={uiStyles.wrap}>{spellInventory.map(spell => <Chip key={spell.id} label={`${spell.name} · ${SPELL_SIZES[spell.size - 1]?.name ?? spell.size}`} selected={selectedSpellIds.includes(spell.id)} onPress={() => toggleSpell(spell.id)} />)}</View>
				:	<EmptyState icon="backpack" title="No spells in the backpack" description="Create or earn spells before using spell conversion." />}
				<ActionButton label={`Convert selected (${selectedSpellIds.length})`} disabled={!selectedSpellIds.length} onPress={convertSelectedSpells} />
			</Card>
			<Card accent="gold">
				<SectionTitle title="Eros Conversion" detail="Requires Eros · 5 Quarks + Plasma → -1 Fury. The Plasma cost quadruples with each use today." />
				<View style={styles.ability}><Text style={styles.itemName}>Cost this day: {formatDecimal(erosPlasmaCost)} Plasma</Text><ActionButton compact label="Reduce Fury" onPress={converter.convertPlasmaToFury} /></View>
				<Text style={uiStyles.muted}>Used today: {erosUses}. Fury cannot be restored into shields through this conversion.</Text>
			</Card>
			<Card accent="blue">
				<SectionTitle title="Chronos Conversion" detail="Requires Chronos · 10 Quarks + 4^(current age number) Plasma → +1 Age, up to your best age." />
				<View style={styles.ability}><Text style={styles.itemName}>Cost now: {formatDecimal(agePlasmaCost)} Plasma · Age {formatDecimal(ageDays)} / {formatDecimal(bestDragonAge)}</Text><ActionButton compact label="Advance Age" disabled={ageDays >= bestDragonAge} onPress={converter.convertPlasmaToAge} /></View>
			</Card>
		</View>
	);
}

const modeCopyLabel = (mode: SpellConversionMode) => ({
	'next-size': 'Next size',
	mega: 'Make Mega',
	'next-mega-size': 'Next Mega',
	split: 'Split spell',
	'divine-upgrade': 'Divine upgrade',
}[mode]);

function Upgrades() {
	const [tab, setTab] = useState<UpgradeTab>('amplifier');
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const requiredMilestone = UPGRADE_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	const producerTypeOne = [...PRODUCER_UPGRADES.filter(item => item.id.endsWith('-core-upgrade')), ...PRODUCER_GLOBAL_UPGRADES];
	const producerTypeTwo = PRODUCER_UPGRADES.filter(item => item.id.endsWith('-special-upgrade'));
	const items =
		tab === 'amplifier' ? AMPLIFIER_EFFICIENCY_UPGRADES
		: tab === 'producer1' ? producerTypeOne
		: tab === 'producer2' ? producerTypeTwo
		: tab === 'boosts' ? APOCALYPSE_BOOST_UPGRADES
		: [];
	return (
		<>
			<PageIntro eyebrow="Dark energy" title="Upgrades" description="Spend Dark Energy from harvested goals to improve your machines and evolve producers." />
			<TabStrip tabs={UPGRADE_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Upgrade chamber sealed" description={`Unlocks at Milestone ${milestoneLabel(requiredMilestone)}.`} />
			: tab === 'evolution' ?
				<Evolution />
			:	<>
					{tab === 'amplifier' ? <DarkEnergyBalance detail="Available now for Amplifier Efficiency and its related permanent unlocks." /> : null}
					<ItemList items={items} />
				</>}
		</>
	);
}

function Evolution() {
	const producerStore = useProductionStore(state => state.producerStore);
	return (
		<View style={styles.itemList}>
			{PRODUCERS.map(producer => {
				const progress = producerStore.progress[producer.id] ?? { durability: producer.baseDurability * 100, quantumGrowths: 0, evolutions: 0, metamorphosed: false };
				return (
					<Card key={producer.id} accent={progress.metamorphosed ? 'gold' : undefined}>
						<SectionTitle action={<ItemIcon id={producer.id} />} title={getProducerDisplayName(producer, progress)} detail={`${progress.quantumGrowths} Quantum Growths · ${progress.evolutions} Evolutions`} />
						<Text style={uiStyles.muted}>{producer.metamorphosis.specialEffect}</Text>
						<View style={uiStyles.wrap}>
							<ActionButton cue="purchase" compact label="Quantum Growth" onPress={() => producerStore.grow(producer.id)} />
							<ActionButton cue="awaken" compact tone="secondary" label="Evolution Serum" onPress={() => producerStore.evolve(producer.id)} />
							<ActionButton cue="awaken" compact tone="danger" disabled={progress.metamorphosed} label={progress.metamorphosed ? 'Metamorphosed' : 'Metamorphose'} onPress={() => producerStore.metamorphose(producer.id)} />
						</View>
					</Card>
				);
			})}
		</View>
	);
}

function Prestige() {
	const [selected, setTab] = useState<PrestigeTab>('armageddon');
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const veteran = usePrestigeStore(state => state.transcensionCount > 0);
	const available = PRESTIGE_TABS.filter(item => veteran || item.unlockMilestone <= milestone);
	const tab = available.find(item => item.id === selected)?.id ?? 'armageddon';
	const prestige = usePrestigeStore(
		useShallow(state => ({
			titanomachyActive: state.titanomachyActive,
			tartarusActive: state.tartarusActive,
			setTitanomachyActive: state.setTitanomachyActive,
			setTartarusActive: state.setTartarusActive,
			deityRerolls: state.deityRerolls,
			titanRerolls: state.titanRerolls,
			deityChoiceOffset: state.deityChoiceOffset,
			titanChoiceOffset: state.titanChoiceOffset,
			unlockDeity: state.unlockDeity,
			unlockTitan: state.unlockTitan,
			rerollPantheon: state.rerollPantheon,
		})),
	);
	const production = useProductionStore(useShallow(state => ({ levels: state.levels, isItemUnlocked: state.isItemUnlocked, isEffectActive: state.isEffectActive, purchase: state.purchase })));
	const darkPlasma = useWorldStore(state => state.resourceStore.resources.darkPlasma);
	const pantheonChoices = (kind: 'deity' | 'titan') => {
		const catalogue = kind === 'deity' ? DEITIES : TITANS;
		const firstId = kind === 'deity' ? 'zeus' : 'kronos';
		const summoned = catalogue.filter(item => (production.levels[item.id] ?? 0) > 0);
		if ((production.levels[firstId] ?? 0) === 0) return catalogue.filter(item => item.id === firstId);
		const pool = catalogue.filter(item => (production.levels[item.id] ?? 0) === 0 && production.isItemUnlocked(item.id));
		const offset = (kind === 'deity' ? prestige.deityChoiceOffset : prestige.titanChoiceOffset) % Math.max(1, pool.length);
		const choices = Array.from({ length: Math.min(3, pool.length) }, (_, index) => pool[(offset + index) % pool.length]!);
		return [...summoned, ...choices];
	};
	const deityItems = pantheonChoices('deity');
	const titanItems = pantheonChoices('titan');
	const deityChoicesRemain = DEITIES.filter(item => (production.levels[item.id] ?? 0) === 0 && production.isItemUnlocked(item.id)).length > 3;
	const titanChoicesRemain = TITANS.filter(item => (production.levels[item.id] ?? 0) === 0 && production.isItemUnlocked(item.id)).length > 3;
	const rerollCost = (kind: 'deity' | 'titan') => decimal(4).pow(kind === 'deity' ? prestige.deityRerolls : prestige.titanRerolls);
	const purchaseTitan = (itemId: string, quantity: number) => {
		if (itemId === 'kronos' && (production.levels.kronos ?? 0) === 0) {
			confirmAction('Summon Kronos?', 'Kronos weakens Zeus to ×2.5, begins Chaos Energy production, and opens the risky Titan path.', [
				{ text: 'Cancel', style: 'cancel' },
				{ text: 'Summon', style: 'destructive', onPress: () => { if (prestige.unlockTitan(itemId)) playCue('purchase'); } },
			]);
			return false;
		}
		return quantity === 1 && TITANS.some(item => item.id === itemId) ? prestige.unlockTitan(itemId) : production.purchase(itemId, quantity);
	};
	const canBeginTitanomachy = production.isEffectActive('chaos-awakened') && !prestige.tartarusActive && (production.levels.zeus ?? 0) > 0 && (production.levels.kronos ?? 0) > 0;
	const canOpenTartarus = production.isEffectActive('tartarus-unlocked') && (production.levels.kronos ?? 0) > 0;
	return (
		<>
			<PageIntro eyebrow="Beyond the world" title="Prestige & Pantheons" description={veteran || milestone >= 8 ? "Armageddon ends a run. Transcension ends an era." : "Transcension opens at Milestone 8. Complete two Armageddons along the way."} />
			<TabStrip tabs={available} value={tab} onChange={setTab} />
			{tab === 'armageddon' ?
				<Armageddon />
			: tab === 'transcension' ?
				<Transcension />
			: tab === 'olympians' ?
				<>
					{(production.levels.zeus ?? 0) > 0 && deityChoicesRemain ? <Card><LairPurchaseButton label={`Reroll choices · ${formatDecimal(rerollCost('deity'))} Dark Plasma`} disabled={darkPlasma.lt(rerollCost('deity'))} missing={darkPlasma.lt(rerollCost('deity')) ? [`Need ${formatDecimal(rerollCost('deity').minus(darkPlasma))} more Dark Plasma.`] : []} onPress={() => prestige.rerollPantheon('deity')} /></Card> : null}
					<ItemList items={[...deityItems, ...FORGES.filter(item => item.forgeTarget === 'deity')]} purchaseItem={(itemId, quantity) => quantity === 1 && DEITIES.some(item => item.id === itemId) ? prestige.unlockDeity(itemId) : production.purchase(itemId, quantity)} />
				</>
			: tab === 'titans' ?
				<>
					{(production.levels.kronos ?? 0) > 0 && titanChoicesRemain ? <Card><LairPurchaseButton label={`Reroll choices · ${formatDecimal(rerollCost('titan'))} Dark Plasma`} disabled={darkPlasma.lt(rerollCost('titan'))} missing={darkPlasma.lt(rerollCost('titan')) ? [`Need ${formatDecimal(rerollCost('titan').minus(darkPlasma))} more Dark Plasma.`] : []} onPress={() => prestige.rerollPantheon('titan')} /></Card> : null}
					<ItemList items={[...titanItems, ...FORGES.filter(item => item.forgeTarget === 'titan')]} purchaseItem={purchaseTitan} />
				</>
			: tab === 'respec' ?
				<RespecMonolith />
			:	<Card accent="violet">
					<SectionTitle title="Titanomachy & Tartarus" detail="A dangerous accord between Olympians and Titans." />
					<Text style={uiStyles.body}>
						Titanomachy: {prestige.titanomachyActive ? 'active' : 'inactive'} · Tartarus: {prestige.tartarusActive ? 'open' : 'sealed'}
					</Text>
					<View style={uiStyles.wrap}>
						<ActionButton disabled={!prestige.titanomachyActive && !canBeginTitanomachy} label={prestige.titanomachyActive ? 'End Titanomachy' : canBeginTitanomachy ? 'Begin Titanomachy' : 'Titanomachy requirements unmet'} onPress={() => prestige.setTitanomachyActive(!prestige.titanomachyActive)} />
						<ActionButton disabled={!prestige.tartarusActive && !canOpenTartarus} tone="danger" label={prestige.tartarusActive ? 'Seal Tartarus' : canOpenTartarus ? 'Open Tartarus' : 'Tartarus unavailable'} onPress={() => prestige.setTartarusActive(!prestige.tartarusActive)} />
					</View>
				</Card>
			}
		</>
	);
}

function Armageddon() {
	const prestige = usePrestigeStore(
		useShallow(state => ({
			armageddonCount: state.armageddonCount,
			commitArmageddon: state.commitArmageddon,
			completedApocalypses: state.completedApocalypses,
			apocalypseLevels: state.apocalypseLevels,
			selectedApocalypse: state.selectedApocalypse,
			unlockApocalypse: state.unlockApocalypse,
			upgradeApocalypse: state.upgradeApocalypse,
			setSelectedApocalypse: state.setSelectedApocalypse,
		})),
	);
	const resources = useWorldStore(state => state.resourceStore);
	const plasma = resources.resources.plasma;
	const goalLevels = useProductionStore(state => state.goalMultiplierStore.levels);
	const { actual, casualties } = previewArmageddon(prestige);
	const { targets, ready: canCommit } = armageddonGate(resources, actual, useStatsStore(runMinutes));
	const loss = 'Lose about ' + formatDecimal(casualties) + ' population. Energy, fury and temporary production reset. Your focus history stays.';
	const apocalypseNames: Record<keyof typeof prestige.apocalypseLevels, string> = {
		sacrifice: 'Great Sacrifice',
		shadow: 'Shadow Apocalypse',
		freeze: 'Freeze Apocalypse',
		wrath: 'Wrath Apocalypse',
		reincarnation: 'Reincarnation Apocalypse',
		invasion: 'Invasion Apocalypse',
		roulette: 'Roulette Apocalypse',
	};
	const apocalypseTypes = (['sacrifice', 'freeze', 'wrath', 'reincarnation', 'invasion', 'roulette'] as const).filter(type =>
		prestige.completedApocalypses.includes(type) || type === 'sacrifice' || (APOCALYPSE_GOAL_REQUIREMENTS[type] ?? []).every(archetype => goalLevels[archetype] >= 1),
	);
	const unlockCost = apocalypseUnlockCost(prestige.completedApocalypses);
	return (
		<>
			<Card accent="crimson">
				<SectionTitle title={apocalypseNames[prestige.selectedApocalypse]} detail={'Run ' + (prestige.armageddonCount + 1) + ' · Save focus time and collect goal rewards for Dark Energy.'} />
				<ResetProgress targets={targets} />
				<View style={styles.heartStatsRow}>
					<Stat label="Plasma gained" value={'+' + formatDecimal(actual)} tone="gold" />
					<Stat label="Population lost" value={formatDecimal(casualties)} tone="crimson" />
				</View>
				<Text style={uiStyles.muted}>{resources.resources.population.lte(0) ? 'Restore population to earn Plasma.' : 'Energy, fury and temporary production reset. You keep your focus history.'}</Text>
				{prestige.armageddonCount >= WORLD_CONSTANTS.transcensionArmageddons && <Text style={uiStyles.body}>Another Armageddon restarts the 1T Energy rebuild for Transcension.</Text>}
				<ActionButton tone="danger" disabled={!canCommit} label={canCommit ? 'Review Armageddon' : 'Armageddon locked'} onPress={() => confirmAction('Commit Armageddon?', 'Gain about ' + formatDecimal(actual) + ' Plasma. ' + loss + ' This cannot be undone.', [
					{ text: 'Cancel', style: 'cancel' }, { text: 'Commit', style: 'destructive', onPress: () => prestige.commitArmageddon() },
				])} />
			</Card>
			<Card>
				<SectionTitle title="Apocalypse types" detail="A special Apocalypse remains classified until both of its required archetypes reach Goal Level 1." />
				{apocalypseTypes.map(type => {
					const unlocked = prestige.completedApocalypses.includes(type);
					const requirements = APOCALYPSE_GOAL_REQUIREMENTS[type] ?? [];
					return (
					<View key={type} style={styles.ability}>
						<View style={styles.itemCopy}>
							<Text style={styles.itemName}>{apocalypseNames[type]}</Text>
							<Text style={uiStyles.muted}>Level {prestige.apocalypseLevels[type]}{type === 'sacrifice' && prestige.apocalypseLevels[type] === 1 ? ' · Automatic base level' : ''}</Text>
							{requirements.length ? <Text style={styles.metric}>{requirements.map(archetype => `${GOAL_ARCHETYPE_COPY[archetype].name} L${goalLevels[archetype]}`).join(' + ')}</Text> : null}
						</View>
						{!unlocked ?
							<LairPurchaseButton compact label={`Unlock · ${formatDecimal(unlockCost)} Plasma`} disabled={plasma.lt(unlockCost)} missing={plasma.lt(unlockCost) ? [`Need ${formatDecimal(unlockCost.minus(plasma))} more Plasma.`] : []} onPress={() => prestige.unlockApocalypse(type)} />
						: <ActionButton cue={prestige.selectedApocalypse === type ? 'purchase' : 'select'} compact tone={prestige.selectedApocalypse === type ? 'primary' : 'quiet'} label={prestige.selectedApocalypse === type ? 'Upgrade' : 'Select'} onPress={() => (prestige.selectedApocalypse === type ? prestige.upgradeApocalypse(type) : prestige.setSelectedApocalypse(type))} />}
					</View>
				);})}
			</Card>
			<ItemList items={ARMAGEDDON_MONUMENTS} />
			<MonumentBars />
		</>
	);
}
function MonumentBars() {
	const store = useProductionSpecialStore(state => state.monuments);
	return (
		<Card accent="gold">
			<SectionTitle title="Primordial shrines" detail="Fuelable boosts remain independent from Crimson Heart and spell effects." />
			{FUELABLE_MONUMENT_IDS.map(id => (
				<View key={id} style={styles.monument}>
					<View style={{ flex: 1 }}>
						<Text style={styles.itemName}>{id}</Text>
						<ProgressBar value={store.fuelSeconds[id]} max={store.getFuelCapacitySeconds(id)} color={colors.gold} label={`Level ${store.upgradeLevels[id]} · ${formatDuration(store.fuelSeconds[id])}`} />
					</View>
					<ActionButton cue="purchase" compact label="Fuel" onPress={() => store.fuelMonument(id)} />
				</View>
			))}
		</Card>
	);
}
function Transcension() {
	const prestige = usePrestigeStore(useShallow(state => ({ armageddonCount: state.armageddonCount, transcensionCount: state.transcensionCount, anomaliesFromPlasma: state.anomaliesFromPlasma, commitTranscension: state.commitTranscension })));
	const resourceState = useWorldStore(state => state.resourceStore);
	const darkEnergyEarned = resourceState.totalThisTranscension.darkEnergy;
	const { targets, ready: canTranscend } = transcensionGate(resourceState, prestige, useStatsStore(eraMinutes));
	const rewards = calculateTranscensionRewards(resourceState.totalAllTime.plasma, resourceState.totalAllTime.quarks, darkEnergyEarned, prestige.anomaliesFromPlasma);
	return (
		<>
			<Card accent="violet">
				<SectionTitle title="Transcension" detail={`Transcensions ${prestige.transcensionCount} · reset deep progression for permanent currencies.`} />
				<View style={styles.heartStatsRow}>
					<Stat label="Current Plasma" value={formatDecimal(resourceState.resources.plasma)} tone="gold" />
					<Stat label="Current Dark Energy" value={formatDecimal(resourceState.resources.darkEnergy)} tone="blue" />
					<Stat label="Potential Dark Plasma" value={formatDecimal(darkEnergyEarned)} tone="crimson" />
					<Stat label="Potential Anomalies" value={formatDecimal(rewards.anomalies)} tone="gold" />
				</View>
				<ResetProgress targets={targets} />
				<Text style={uiStyles.muted}>{prestige.armageddonCount < WORLD_CONSTANTS.transcensionArmageddons ? 'Save 1,000 focus minutes across the era. After the second Armageddon, rebuild to 1T Energy in one run.' : 'Another Armageddon restarts the Energy rebuild.'}</Text>
				<ActionButton tone="danger" disabled={!canTranscend} label={canTranscend ? 'Review Transcension' : 'Transcension locked'} onPress={() => confirmAction('Transcend?', 'Gain ' + formatDecimal(darkEnergyEarned) + ' Dark Plasma and ' + formatDecimal(rewards.anomalies) + ' Anomalies. Temporary production, Armageddon progress, spells, fuel and Heart charge reset. This cannot be undone.', [
					{ text: 'Cancel', style: 'cancel' }, { text: 'Transcend', style: 'destructive', onPress: () => prestige.commitTranscension() },
				])} />
			</Card>
			<ItemList items={TRANSCENSION_MONUMENTS} />
			<MonumentBars />
		</>
	);
}

const RESPEC_POWER_IDS: Partial<Record<string, RespecPowerId>> = {
	'respec-dark-energy': 'dark-energy',
	'respec-amplifiers': 'amplifiers',
	'respec-goal-multipliers': 'goal-multipliers',
	'respec-boost-upgrades': 'boost-upgrades',
	'respec-primordial-monuments': 'primordial-monuments',
	'respec-pantheons': 'pantheons',
	'respec-chaos-growths': 'chaos-growths',
	'respec-cyclopes-forge': 'cyclopes-forge',
};

function RespecMonolith() {
	const production = useProductionStore(useShallow(state => ({
		levels: state.levels,
		effects: state.effects,
		getCosts: state.getCosts,
		canPurchase: state.canPurchase,
		purchase: state.purchase,
		canRespec: state.respecStore.canRespec,
		performRespec: state.respecStore.performRespec,
	})));
	const prestige = usePrestigeStore(useShallow(state => ({
		apocalypseLevels: state.apocalypseLevels,
		respecApocalypseUpgrades: state.respecApocalypseUpgrades,
		setTitanomachyActive: state.setTitanomachyActive,
		setTartarusActive: state.setTartarusActive,
		resetPantheonRerolls: state.resetPantheonRerolls,
	})));
	const resources = useWorldStore(state => state.resourceStore.resources);
	const apocalypseProgress = Object.entries(prestige.apocalypseLevels).some(([type, level]) => level > (type === 'sacrifice' ? 1 : 0));
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="Respec Monolith" detail="Unlock each power once, then refund its eligible purchases in full without an additional use fee." />
			</Card>
			{RESPEC_POWERS.map(item => {
				const unlocked = (production.levels[item.id] ?? 0) > 0;
				const costs = production.getCosts(item.id, 1);
				const missing = missingPurchaseCosts(costs, resources);
				const power = RESPEC_POWER_IDS[item.id];
				const apocalypse = item.id === 'respec-apocalypse-upgrades';
				const canPerform = apocalypse ? Boolean(production.effects['apocalypse-respec']) && apocalypseProgress : Boolean(power && production.canRespec(power));
				const perform = () => {
					if (apocalypse) return prestige.respecApocalypseUpgrades();
					if (!power) return false;
					const completed = production.performRespec(power);
					if (completed && power === 'pantheons') {
						prestige.setTitanomachyActive(false);
						prestige.setTartarusActive(false);
						prestige.resetPantheonRerolls('deity');
						prestige.resetPantheonRerolls('titan');
					}
					return completed;
				};
				return (
					<Card key={item.id}>
						<SectionTitle action={<ItemIcon id={item.id} />} title={item.name} detail={item.description} />
						{unlocked ?
							<ActionButton tone="secondary" disabled={!canPerform} label={canPerform ? 'Respec now' : 'Nothing eligible to respec'} onPress={perform} />
						: <LairPurchaseButton
							label={`Unlock · ${formatPurchaseCosts(costs) || 'Free'}`}
							disabled={!production.canPurchase(item.id) || missing.length > 0}
							missing={missing}
							onPress={() => production.purchase(item.id)}
						/>}
					</Card>
				);
			})}
		</View>
	);
}

function DarkEnergyBalance({ detail }: { detail: string }) {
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

const formatDuration = (seconds: number) => (seconds < 60 ? `${Math.floor(seconds)}s` : `${Math.floor(seconds / 60)}m`);
