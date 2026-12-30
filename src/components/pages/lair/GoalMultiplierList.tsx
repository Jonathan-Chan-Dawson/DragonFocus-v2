import { ItemIcon } from './icons/ItemIcon';
import { InfoTip } from '@/components/ui/InfoTip';
import { LairPurchaseButton } from './LairPurchaseButton';
import { styles } from './lair.styles';
import { ActionButton, Card, ProgressBar, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { goalPower, goalMultiplierXpRequirement } from '@/data/calculations/formula-goal-multipliers';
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
		crius: state.levels.crius ?? 0,
	})));
	const darkEnergy = useWorldStore(state => state.resourceStore.resources.darkEnergy);
	useWorldStore(state => store.crius && store.gildedArchetypes.length ? state.resourceStore.resources.chaosEnergy : undefined);
	const gildCapacity = store.forgeLevel >= 6 ? GOAL_MULTIPLIER_ARCHETYPES.length : Math.min(5, store.forgeLevel);
	return (
		<View style={styles.itemList}>
			{GOAL_MULTIPLIER_ARCHETYPES.map(archetype => {
				const copy = GOAL_ARCHETYPE_COPY[archetype];
				const xp = store.xp[archetype];
				const level = store.levels[archetype];
				const completedGoals = store.completedGoals[archetype];
				const unlocked = store.isUnlocked(archetype);
				const amplifierLinked = store.upgradeLevels[archetype] > 0;
				const gilded = store.gildedArchetypes.includes(archetype);
				const gildEffect = store.getGildMultiplier(archetype, 'goal');
				const power = goalPower(xp, gildEffect);
				const multiplier = power.div(100).plus(1);
				const factor = '×' + formatDecimal(multiplier, 3);
				const balanced = archetype === 'balanced';
				const remaining = Math.max(0, 5 - completedGoals);
				const unlock = balanced ? 'Harvest 5 goals in each of the other five archetypes.' : `Harvest ${remaining} more goal${remaining === 1 ? '' : 's'} in these categories.`;
				const levelRequirement = goalMultiplierXpRequirement(level);
				const xpIntoLevel = xp % levelRequirement;
				const rewardReady = store.claimedShardLevels[archetype] < level;
				const gildSlotsFull = !gilded && store.gildedArchetypes.length >= gildCapacity;
				return (
					<Card key={archetype} accent={gilded ? 'violet' : unlocked ? 'gold' : undefined}>
						<View style={styles.goalMultiplierHeader}>
							<InfoTip title={copy.name + ' Goal Multiplier'}
								summary={balanced ? 'Balanced takes the lowest XP total among the five archetypes. Raise your lowest one to grow this bonus.' : 'Harvest goals in these categories to gain XP. Once unlocked, the bonus increases Dark Energy from matching goals.'}
								effect={unlocked ? [
									!balanced && factor + ' Dark Energy on harvest',
									amplifierLinked ? factor + ' production' : 'Link for ' + factor + ' production',
									gilded && 'Gild ×' + formatDecimal(gildEffect, 3) + ' Goal Power',
								].filter(Boolean).join('\n') : unlock + ' At your current XP, that unlocks ' + factor + '.'}
								details="Every 250 XP earns a level and 5 claimable Shards. Each XP multiplies the base multiplier by 1.002. Goal Power is the percentage above ×1. Spend 10 Dark Energy to apply this multiplier to Energy and special generators until Transcension. Links multiply together.">
								<ItemIcon id={archetype + '-goal-multiplier'} />
							</InfoTip>
							<View style={styles.itemCopy}>
								<Text style={styles.itemName}>{copy.name} · Level {level}</Text>
								<Text style={uiStyles.muted}>{copy.categories}</Text>
								<Text style={styles.metric}>{formatDecimal(power, 2)} Goal Power · {factor}{!unlocked && ' when unlocked'}</Text>
							</View>
						</View>
						<ProgressBar value={xpIntoLevel} max={levelRequirement} color={colors.gold} label={`${formatDecimal(xp, 0)} total XP · ${formatDecimal(xpIntoLevel, 0)} / ${levelRequirement} to Level ${level + 1}`} />
						{!unlocked ?
							<Text style={uiStyles.muted}>{unlock} {balanced ? 'Lowest count ' : ''}{completedGoals}/5</Text>
						: null}
						<View style={uiStyles.wrap}>
							{rewardReady ? <ActionButton cue="reward" compact tone="secondary" label={`Claim Level ${store.claimedShardLevels[archetype] + 1} · 5 Shards`} onPress={() => store.claimLevelShard(archetype)} /> : null}
							{unlocked && !amplifierLinked ? <LairPurchaseButton compact label="Link Amplifiers · 10 DE" disabled={darkEnergy.lt(10)} missing={darkEnergy.lt(10) ? [`Need ${formatDecimal(decimal(10).minus(darkEnergy))} more Dark Energy.`] : []} onPress={() => store.purchaseUpgrade(archetype)} /> : null}
							{unlocked && amplifierLinked ? <Text style={styles.maxedText}>AMPLIFIER LINKED</Text> : null}
							{store.forgeLevel > 0 && unlocked ? <ActionButton compact tone={gilded ? 'secondary' : 'quiet'} label={gilded ? 'Remove Gild' : level < 2 ? 'Gild · Level 2 Required' : gildSlotsFull ? 'Gild Slots Full' : 'Gild Archetype'} disabled={!gilded && (level < 2 || gildSlotsFull)} onPress={() => store.setGildedTargets('goal', gilded ? store.gildedArchetypes.filter(item => item !== archetype) : [...store.gildedArchetypes, archetype])} /> : null}
						</View>
					</Card>
				);
			})}
			<Card accent="violet">
				<SectionTitle title="Chaos's Forge" detail={store.forgeLevel > 0 ? `Level ${store.forgeLevel} · ${store.gildedArchetypes.length}/${gildCapacity} Gild slots selected` : 'Gild a level 2 archetype to increase Goal Power.'}
					action={<InfoTip title="Chaos’s Forge" summary="A gild boosts the extra power you’ve earned from XP. You can move a gild to another level 2 archetype."
						effect={store.forgeLevel ? `${store.gildedArchetypes.length} of ${gildCapacity} gild slots in use` : 'No gild slots unlocked yet.'}
						details="Gilds start at ×1.5 Goal Power. Each Forge upgrade costs 10 times more Plasma. Transcension clears gilds and links, while XP and levels stay." />} />
			</Card>
		</View>
	);
}
