import { ItemIcon } from './icons/ItemIcon';
import { LairPurchaseButton } from './LairPurchaseButton';
import { styles } from './lair.styles';
import { ActionButton, Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { goalMultiplierValue, goalMultiplierXpRequirement } from '@/data/calculations/formula-goal-multipliers';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { GOAL_MULTIPLIER_ARCHETYPES } from '@/types/goal-multiplier.types';
import { decimal, formatDecimal } from '@/utils/decimal';
import { Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { GOAL_ARCHETYPE_COPY } from './goal-archetypes';

const { colors } = dragonTheme;

export function GoalMultiplierList() {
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
				<SectionTitle title="Chaos's Forge" detail={store.forgeLevel > 0 ? `Level ${store.forgeLevel} · ${store.gildedArchetypes.length}/${gildCapacity} Gild slots selected` : 'Gild a level 2 archetype to increase Goal Power. Each upgrade costs 10 times more Plasma.'} />
				<Text style={uiStyles.muted}>Every 250 XP earns a level. Tap a ready reward to collect 5 Shards.</Text>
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
