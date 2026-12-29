import { armageddonGate, transcensionGate } from '@/store/store-prestige/progression';
import { ResetProgress } from './ResetProgress';
import { ItemIcon } from './icons/ItemIcon';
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
	const { targets, ready: canCommit } = armageddonGate(resources, actual);
	const survivors = resources.resources.population.minus(casualties).max(0);
	const loss = 'About ' + formatDecimal(survivors) + ' people will remain. Buildings take damage. Energy, Fury, Amplifiers and Type I producer levels reset. You keep Dark Energy, Type II upgrades and focus history.';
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
				<SectionTitle title={apocalypseNames[prestige.selectedApocalypse]} detail={'Run ' + (prestige.armageddonCount + 1) + ' · Collect goal rewards to earn Dark Energy.'} />
				<ResetProgress targets={targets} />
				<View style={styles.heartStatsRow}>
					<Stat label="Plasma gained" value={'+' + formatDecimal(actual)} tone="gold" />
					<Stat label="Population lost" value={formatDecimal(casualties)} tone="crimson" />
				</View>
				<Text style={uiStyles.muted}>{resources.resources.population.lte(0) ? 'Restore population to earn Plasma.' : loss}</Text>
				{prestige.armageddonCount >= WORLD_CONSTANTS.transcensionArmageddons && <Text style={uiStyles.body}>Another Armageddon restarts the 1T Energy rebuild for Transcension.</Text>}
				<ActionButton tone="danger" disabled={!canCommit} label={canCommit ? 'Review Armageddon' : 'Armageddon locked'} onPress={() => confirmAction('Commit Armageddon?', 'Gain about ' + formatDecimal(actual) + ' Plasma and lose about ' + formatDecimal(casualties) + ' people. ' + loss + ' This cannot be undone.', [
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
			<SectionTitle title="Primordial shrines" detail="Fuel a shrine to keep its bonus active." />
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
	const { targets, ready: canTranscend } = transcensionGate(resourceState, prestige);
	const rewards = calculateTranscensionRewards(resourceState.totalAllTime.plasma, resourceState.totalAllTime.quarks, darkEnergyEarned, prestige.anomaliesFromPlasma);
	const protectedPopulation = useProductionStore(state => state.effects['nyx-realm']);
	const population = protectedPopulation ? 'Nyx preserves your population.' : 'Population returns to ' + formatDecimal(WORLD_CONSTANTS.initialPopulation) + '.';
	const loss = 'Energy, Fury, Dark Energy, Plasma, buildings, goal multipliers, Apocalypse levels, spells, fuel and Heart charge reset. ' + population;
	const keep = 'Focus history, tap upgrades and metamorphoses stay. Quantum Growth Quarks are refunded.';
	return (
		<>
			<Card accent="violet">
				<SectionTitle title="Transcension" detail={`Transcensions ${prestige.transcensionCount} · Start a new era for Dark Plasma and Anomalies.`} />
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
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="Respec Monolith" detail="Unlock a refund once. You can use it again for free." />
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
