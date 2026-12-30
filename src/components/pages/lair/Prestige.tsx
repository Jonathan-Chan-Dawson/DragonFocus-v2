import { apocalypseNames, consequence } from '@/store/store-prestige/apocalypse';
import { armageddonGate, transcensionGate } from '@/store/store-prestige/progression';
import { ResetProgress } from './ResetProgress';
import { ItemIcon } from './icons/ItemIcon';
import { InfoTip } from '@/components/ui/InfoTip';
import { playCue } from '@/audio/cues';
import { LairPurchaseButton, formatPurchaseCosts, missingPurchaseCosts } from './LairPurchaseButton';
import { type PrestigeTab } from './lair-tabs';
import { styles } from './lair.styles';
import { ActionButton, Card, ProgressBar, SectionTitle, Stat, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { ARMAGEDDON_MONUMENTS, DEITIES, FORGES, RESPEC_POWERS, TITANS, TRANSCENSION_MONUMENTS } from '@/data/production-data';
import { usePrestigeStore } from '@/store/store-prestige/_usePrestigeStore';
import { APOCALYPSE_GOAL_REQUIREMENTS, apocalypseUnlockCost, previewArmageddon } from '@/store/store-prestige/createArmageddonSlice';
import { calculateTranscensionRewards } from '@/store/store-prestige/createTrascensionSlice';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { FUELABLE_MONUMENT_IDS } from '@/store/store-production-special/createMonumentsSlice';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import type { RespecPowerId } from '@/store/store-production/createRespecSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { confirmAction } from '@/components/ui/confirmAction';
import { Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { ItemList } from './ItemList';
import { GOAL_ARCHETYPE_COPY } from './goal-archetypes';
import { formatDuration } from './format-duration';

const { colors } = dragonTheme;

export function Prestige({ tab }: { tab: PrestigeTab }) {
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
	const production = useProductionStore(useShallow(state => ({ levels: state.levels, isItemUnlocked: state.isItemUnlocked, effects: state.effects, purchase: state.purchase })));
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
	const needsKronos = (production.levels.kronos ?? 0) <= 0;
	const titanomachyNeeds = [
		!production.effects['chaos-awakened'] && 'Buy Awaken Chaos in Transcension',
		(production.levels.zeus ?? 0) <= 0 && 'Summon Zeus',
		needsKronos && 'Summon Kronos',
		prestige.tartarusActive && 'Seal Tartarus',
	].filter(Boolean);
	const tartarusNeeds = [
		!production.effects['tartarus-unlocked'] && 'Buy Tartarus in Transcension',
		needsKronos && 'Summon Kronos',
	].filter(Boolean);
	return (
		<>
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
			:	<>
					<Card accent="violet">
						<SectionTitle title={prestige.titanomachyActive ? 'Titanomachy · Active' : 'Titanomachy'} detail="As your dragon ages, production rises and Fury changes faster." />
						{!prestige.titanomachyActive && titanomachyNeeds.length > 0 && <Text style={uiStyles.body}>{titanomachyNeeds.join(' · ')}</Text>}
						<ActionButton disabled={!prestige.titanomachyActive && titanomachyNeeds.length > 0} label={prestige.titanomachyActive ? 'End Titanomachy' : 'Begin Titanomachy'} onPress={() => prestige.setTitanomachyActive(!prestige.titanomachyActive)} />
					</Card>
					<Card>
						<SectionTitle title={prestige.tartarusActive ? 'Tartarus · Open' : 'Tartarus · Sealed'} detail="Opening Tartarus ends Titanomachy and stops Kronos from weakening Zeus." />
						{!prestige.tartarusActive && tartarusNeeds.length > 0 && <Text style={uiStyles.body}>{tartarusNeeds.join(' · ')}</Text>}
						<ActionButton disabled={!prestige.tartarusActive && tartarusNeeds.length > 0} tone="danger" label={prestige.tartarusActive ? 'Seal Tartarus' : 'Open Tartarus'} onPress={() => prestige.setTartarusActive(!prestige.tartarusActive)} />
					</Card>
				</>
			}
		</>
	);
}

function Armageddon() {
	const aftermath = usePrestigeStore(state => state.aftermath);
	const last = usePrestigeStore(state => state.lastApocalypse);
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
	const { actual, casualties, outcomes, factors, combinedMultiplier, blocked, capped } = previewArmageddon(prestige);
	const { targets, ready } = armageddonGate(resources, actual);
	const canCommit = ready && !blocked;
	const shadow = prestige.selectedApocalypse === 'shadow';
	const survivors = resources.resources.population.minus(casualties).max(0);
	const roulette = prestige.selectedApocalypse === 'roulette';
	const effect = consequence[prestige.selectedApocalypse];
	const range = roulette ? 'One draw · ' + outcomes.map(entry => apocalypseNames[entry.type]).join(', ') + '.' : '';
	const cost = shadow ? 'Spend all Dark Energy (' + formatDecimal(resources.resources.darkEnergy) + ').' : 'Keep Dark Energy.';
	const survivorsText = (roulette ? 'At least ' : 'About ') + formatDecimal(survivors) + ' survivors. ' + cost;
	const damage = 'Buildings take damage. Energy, Fury, Amplifiers and Type I levels reset.';
	const loss = survivorsText + ' ' + damage;
	const apocalypseTypes = (['sacrifice', 'shadow', 'freeze', 'wrath', 'reincarnation', 'invasion', 'roulette'] as const).filter(type =>
		prestige.completedApocalypses.includes(type) || type === 'sacrifice' || type === 'shadow' || (APOCALYPSE_GOAL_REQUIREMENTS[type] ?? []).every(archetype => goalLevels[archetype] >= 1),
	);
	const unlockCost = apocalypseUnlockCost(prestige.completedApocalypses);
	return (
		<>
			<Card accent="crimson">
				<SectionTitle title={apocalypseNames[prestige.selectedApocalypse]} detail={'Run ' + (prestige.armageddonCount + 1) + (canCommit ? ' · Ready for review' : ' · Harvest goals for Dark Energy')} />
				{last && <Text style={styles.metric}>Last run · {last.doubled ? 'Roulette → ' : ''}{apocalypseNames[last.type]} · +{formatDecimal(decimal(last.plasma))} Plasma · {formatDecimal(decimal(last.lost))} lost</Text>}
				{(['freeze', 'wrath', 'invasion'] as const).map(type => aftermath[type] > 0 &&
					<Text key={type} style={styles.metric}>{apocalypseNames[type]} · {Math.ceil(aftermath[type])}s left</Text>)}
				<ResetProgress targets={targets} />
				<View style={styles.heartStatsRow}>
					<Stat label="Plasma gained" value={'+' + formatDecimal(actual)} tone="gold" />
					<Stat label={roulette ? 'Maximum loss' : 'Population lost'} value={formatDecimal(casualties)} tone="crimson" />
				</View>
				{(capped || combinedMultiplier.gt(1)) && <Text style={styles.metric}>{combinedMultiplier.gt(1) ? 'Goal pairs ×' + formatDecimal(combinedMultiplier, 2) : ''}{capped ? '  Population cap reached' : ''}</Text>}
				<Text style={uiStyles.body}>{effect}</Text>
				{roulette && <Text style={uiStyles.muted}>{range}</Text>}
				{blocked && <Text style={styles.metric}>{resources.resources.darkEnergy.lt(1000) ? 'Save 1K Dark Energy first.' : 'Shadow adds no Plasma at this cap. Choose Sacrifice.'}</Text>}
				<Text style={uiStyles.muted}>{resources.resources.population.lte(0) ? 'Restore population to earn Plasma.' : survivorsText}</Text>
				{prestige.armageddonCount >= WORLD_CONSTANTS.transcensionArmageddons && <Text style={uiStyles.body}>Another Armageddon restarts the 1T Energy rebuild for Transcension.</Text>}
				<ActionButton tone="danger" disabled={!canCommit} label={canCommit ? 'Review Armageddon' : 'Armageddon locked'} onPress={() => confirmAction(apocalypseNames[prestige.selectedApocalypse] + '?', [effect, range, 'Gain about ' + formatDecimal(actual) + ' Plasma and lose ' + (roulette ? 'up to ' : 'about ') + formatDecimal(casualties) + ' people. ' + loss + ' This cannot be undone.'].filter(Boolean).join('\n\n'), [
					{ text: 'Cancel', style: 'cancel' }, { text: 'Commit', style: 'destructive', onPress: () => prestige.commitArmageddon() },
				])} />
			</Card>
			<Card>
				<SectionTitle title="Apocalypse types" detail="Reach level 1 in both goal paths to reveal a type."
					action={<InfoTip title="Apocalypse types" summary="Harvest five goals in each path to activate its bonus. All unlocked pairs multiply Plasma together."
						effect={'Goal pairs ×' + formatDecimal(combinedMultiplier, 3) + ' Plasma' + (capped ? ' · Population cap reached' : '')}
						details="Selecting a type changes the outcome of your next Armageddon. Transcension keeps unlocked types and resets their paid levels." />} />
				{apocalypseTypes.map(type => {
					const unlocked = type === 'shadow' || prestige.completedApocalypses.includes(type);
					const requirements = APOCALYPSE_GOAL_REQUIREMENTS[type] ?? [];
					const selected = prestige.selectedApocalypse === type;
					const level = prestige.apocalypseLevels[type];
					const base = decimal(type === 'sacrifice' ? 5 : 25);
					const upgrade = { darkPlasma: base.times(base.pow(level)) };
					const lifetimePlasma = decimal(10_000).times(decimal(100).pow(level));
					const needsPlasma = type !== 'sacrifice' && resources.totalAllTime.plasma.lt(lifetimePlasma);
					const missing = missingPurchaseCosts(upgrade, resources.resources);
					if (needsPlasma) missing.unshift(`Earn ${formatDecimal(lifetimePlasma)} lifetime Plasma.`);
					return (
					<View key={type} style={styles.ability}>
						<View style={styles.itemCopy}>
							<View style={uiStyles.row}>
								<Text style={[styles.itemName, styles.itemCopy]}>{apocalypseNames[type]}</Text>
								<InfoTip title={apocalypseNames[type]} summary={consequence[type]}
									effect={() => {
										if (!unlocked) return 'Unlock for ' + formatDecimal(unlockCost) + ' Plasma.';
										const preview = previewArmageddon({ ...prestige, selectedApocalypse: type });
										if (preview.blocked) return resources.resources.darkEnergy.lt(1000) ? 'Save 1K Dark Energy first.' : 'Shadow adds no Plasma at this cap.';
										return '+' + formatDecimal(preview.actual) + ' Plasma · ' + (type === 'roulette' ? 'up to ' : '') + formatDecimal(preview.casualties) + ' people lost';
									}}
									details={damage} />
							</View>
							{type !== 'shadow' && <Text style={uiStyles.muted}>Level {prestige.apocalypseLevels[type]}{type === 'sacrifice' && prestige.apocalypseLevels[type] === 1 ? ' · Automatic base level' : ''}</Text>}
							{requirements.length ? <Text style={styles.metric}>{requirements.map(archetype => `${GOAL_ARCHETYPE_COPY[archetype].name} L${goalLevels[archetype]}`).join(' + ')}</Text> : null}
							{factors[type] && <Text style={styles.metric}>×{formatDecimal(factors[type]!, 2)} Plasma</Text>}
							{type === 'shadow' && <Text style={uiStyles.muted}>Spend all Dark Energy · ×2 Plasma</Text>}
							{selected && unlocked && type !== 'shadow' && <Text style={uiStyles.muted}>{needsPlasma ? missing[0] : formatPurchaseCosts(upgrade)}</Text>}
						</View>
						{!unlocked ?
							<LairPurchaseButton compact label={`Unlock · ${formatDecimal(unlockCost)} Plasma`} disabled={plasma.lt(unlockCost)} missing={plasma.lt(unlockCost) ? [`Need ${formatDecimal(unlockCost.minus(plasma))} more Plasma.`] : []} onPress={() => prestige.unlockApocalypse(type)} />
						: selected && type === 'shadow' ? <Text style={styles.metric}>Selected</Text>
						: selected ?
							<LairPurchaseButton compact itemName={apocalypseNames[type]} label="Upgrade" disabled={missing.length > 0} missing={missing} onPress={() => prestige.upgradeApocalypse(type)} />
						: <ActionButton cue="select" compact tone="quiet" label="Select" onPress={() => prestige.setSelectedApocalypse(type)} />}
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
	const effects = useProductionStore(state => state.effects);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const owned = FUELABLE_MONUMENT_IDS.filter(id => effects[`${id}-monument`]);
	if (!owned.length) return null;
	return (
		<Card accent="gold">
			<SectionTitle title="Primordial shrines" detail="Fuel a shrine to keep its bonus active." />
			{owned.map(id => {
				const capacity = store.getFuelCapacitySeconds(id);
				const remaining = capacity - store.fuelSeconds[id];
				const minutes = Math.min(30, Math.floor(remaining / 60));
				const cost = store.getFuelCost(id, minutes);
				const token = id === 'ananke' ? 'shards' : 'quarks';
				const missing = missingPurchaseCosts({ plasma: cost, [token]: decimal(1) }, resources);
				const name = id[0].toUpperCase() + id.slice(1);
				return (
				<View key={id} style={styles.monument}>
					<View style={styles.itemCopy}>
						<Text style={styles.itemName}>{name}</Text>
						<ProgressBar value={store.fuelSeconds[id]} max={capacity} color={colors.gold} label={`Level ${store.upgradeLevels[id]} · ${formatDuration(store.fuelSeconds[id])}`} />
						{remaining > 60 && <Text style={uiStyles.muted}>{formatDecimal(cost)} Plasma · 1 {token === 'shards' ? 'Shard' : 'Quark'}</Text>}
					</View>
					{remaining <= 60 ? <Text style={uiStyles.muted}>Topped up</Text>
					: <LairPurchaseButton compact itemName={name} label={`Fuel ${minutes}m`} disabled={missing.length > 0} missing={missing} onPress={() => store.fuelMonument(id)} />}
				</View>
			);})}
		</Card>
	);
}
function Transcension() {
	const prestige = usePrestigeStore(useShallow(state => ({ armageddonCount: state.armageddonCount, transcensionCount: state.transcensionCount, anomaliesFromPlasma: state.anomaliesFromPlasma, commitTranscension: state.commitTranscension })));
	const resourceState = useWorldStore(state => state.resourceStore);
	const darkEnergyEarned = resourceState.totalThisTranscension.darkEnergy;
	const { targets, ready: canTranscend } = transcensionGate(resourceState, prestige);
	const rewards = calculateTranscensionRewards(resourceState.totalAllTime.plasma, resourceState.totalAllTime.quarks, darkEnergyEarned, prestige.anomaliesFromPlasma);
	const protectedPopulation = useProductionStore(state => state.effects['nyx-realm']);
	const population = protectedPopulation ? 'Nyx preserves your population.' : 'Population returns to ' + formatDecimal(WORLD_CONSTANTS.initialPopulation) + '.';
	const loss = 'Energy, Fury, Dark Energy, Plasma, buildings, active spells, fuel and Heart charge reset. ' + population;
	const keep = 'Keep goal XP, Apocalypse unlocks, Dark Plasma, focus history, tap upgrades and transformations. Paid Apocalypse levels, goal upgrades and gilds reset. Quantum Growth Quarks are refunded.';
	return (
		<>
			<Card accent="violet">
				<SectionTitle title="Transcension" detail={`Transcensions ${prestige.transcensionCount} · Start a new era for Dark Plasma and Anomalies.`}
					action={<InfoTip title="Transcension" summary="Dark Energy earned this era counts toward Dark Plasma, including what you’ve spent."
						effect={formatDecimal(darkEnergyEarned) + ' Dark Energy earned → ' + formatDecimal(rewards.darkPlasma) + ' Dark Plasma'}
						details={loss + ' ' + keep} />} />
				<View style={styles.heartStatsRow}>
					<Stat label="Current Plasma" value={formatDecimal(resourceState.resources.plasma)} tone="gold" />
					<Stat label="Current Dark Energy" value={formatDecimal(resourceState.resources.darkEnergy)} tone="blue" />
					<Stat label="Potential Dark Plasma" value={formatDecimal(rewards.darkPlasma)} tone="crimson" />
					<Stat label="Potential Anomalies" value={formatDecimal(rewards.anomalies)} tone="gold" />
				</View>
				<ResetProgress targets={targets} />
				<Text style={uiStyles.muted}>{prestige.armageddonCount < WORLD_CONSTANTS.transcensionArmageddons ? 'After the second Armageddon, rebuild to 1T Energy in one run.' : 'Another Armageddon restarts the Energy rebuild.'}</Text>
				<Text style={uiStyles.body}>{loss}</Text>
				<Text style={uiStyles.muted}>{keep}</Text>
				<ActionButton tone="danger" disabled={!canTranscend} label={canTranscend ? 'Review Transcension' : 'Transcension locked'} onPress={() => confirmAction('Transcend?', 'Gain ' + formatDecimal(rewards.darkPlasma) + ' Dark Plasma and ' + formatDecimal(rewards.anomalies) + ' Anomalies. ' + loss + ' ' + keep + ' This cannot be undone.', [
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
	const canUnlock = production.effects['titan-pantheon'];
	const visiblePowers = RESPEC_POWERS.filter(item => canUnlock || (production.levels[item.id] ?? 0) > 0);
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="Respec Monolith" detail={canUnlock ? 'Unlock each refund once and reuse it for free.' : 'Buy Gaia’s Titan Pantheon in Transcension to unlock refund powers.'} />
			</Card>
			{visiblePowers.map(item => {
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
						<SectionTitle title={item.name.replace(/^Respec /, '')} detail={item.description}
							action={<InfoTip title={item.name} summary={item.description}
								effect={!unlocked ? 'Unlock once to reuse this refund for free.' : canPerform ? 'Ready to reset and refund.' : 'Nothing to refund.'}>
								<ItemIcon id={item.id} />
							</InfoTip>} />
						{unlocked ?
							canPerform ? <ActionButton tone="secondary" accessibilityLabel={item.name} label="Reset and refund" onPress={perform} />
							: <Text style={uiStyles.muted}>Nothing to refund</Text>
						: <LairPurchaseButton
							itemName={item.name}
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
