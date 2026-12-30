import { SPECIAL_PRODUCTION_TABS, type SpecialProductionTab } from './lair-tabs';
import { styles } from './lair.styles';
import { ActionButton, Card, Chip, EmptyState, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { InfoTip } from '@/components/ui/InfoTip';
import { canPayToCalm } from '@/data/calculations/formula-resources';
import { SPECIAL_GENERATORS } from '@/data/production-data';
import { worldMilestone } from '@/data/world-data/milestones';
import { usePrestigeStore } from '@/store/store-prestige/_usePrestigeStore';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import type { SpellConversionMode } from '@/store/store-production-special/createConvertorSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import type { ResourceAmounts } from '@/types/resources.types';
import { LairPurchaseButton, formatPurchaseCosts, missingPurchaseCosts } from './LairPurchaseButton';
import { validSpellTrade } from './spell-trade';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { ItemList } from './ItemList';
import { formatDuration } from './format-duration';

export function SpecialProduction() {
	const milestone = useWorldStore(worldMilestone);
	const [tab, setTab] = useState<SpecialProductionTab>('generation');
	const requiredMilestone = SPECIAL_PRODUCTION_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	return (
		<>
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
	const completed = usePrestigeStore(state => state.completedApocalypses);
	const levels = usePrestigeStore(state => state.apocalypseLevels);
	const ready = completed.includes('invasion') || completed.includes('reincarnation');
	const hasUpgrade = (type: 'invasion' | 'freeze' | 'wrath') => completed.includes(type) && levels[type] >= 1;
	const seconds = Math.min(1800, incinerator.level * 1800 - incinerator.fuelSeconds);
	const commonUnlock = { plasma: decimal(1e9), darkPlasma: decimal(10_000) };
	const commonUse = { plasma: decimal(50e6), quarks: decimal(5) };
	return (
		<>
			<Card accent="crimson">
				<SectionTitle title="Primordial Incinerator" detail={incinerator.unlocked ? `Level ${incinerator.level} · ${formatDuration(incinerator.fuelSeconds)} fuel` : 'Burn Plasma to fight zombies and cyborgs.'}
					action={<InfoTip title="Primordial Incinerator" summary="Fuel the Incinerator with Plasma to fight zombies and cyborgs. Each level holds another 30 minutes of fuel."
						effect={incinerator.unlocked ? formatDuration(incinerator.fuelSeconds) + ' of ' + formatDuration(incinerator.level * 1800) + ' stored' : 'Unlock after Reincarnation or Invasion.'}
						details="One refill adds up to 30 minutes. Each upgrade doubles the zombie effect and multiplies the cyborg effect by 1.5. Transcension resets the Incinerator." />} />
				{!incinerator.unlocked ?
					<PaidAction title="Unlock" costs={{ plasma: decimal(100_000) }} requirement={!ready && 'Unlock Reincarnation or Invasion in Armageddon.'} onPress={incinerator.unlock} />
				: <>
					<Text style={uiStyles.body}>Zombie effect ×{incinerator.getZombieEffect().toFixed(2)} · Cyborg effect ×{incinerator.getCyborgEffect().toFixed(2)}</Text>
					{seconds > 60 ?
						<PaidAction title="Fuel" detail={`Add ${formatDuration(seconds)}`} costs={{ plasma: decimal(1.5).pow(incinerator.level).times(seconds / 60) }} onPress={() => incinerator.fuel(30)} />
					: <Text style={uiStyles.muted}>Fuel topped up</Text>}
					<PaidAction title="Upgrade" costs={{ darkPlasma: decimal(200).times(decimal(2).pow(incinerator.level - 1)) }} onPress={incinerator.upgrade} />
				</>}
			</Card>
			<Card>
				<SectionTitle title="Population threats" detail={`Zombies ${formatDecimal(population.zombies)} · Cyborgs ${formatDecimal(population.cyborgs)}`} />
				<PaidAction title="Plasma Nuke" unlocked={incinerator.nukeUnlocked} detail={'Divides Population, zombies and cyborgs by ' + formatDecimal(decimal(10).pow(incinerator.nukeLevel)) + '.'}
					preview={() => formatDecimal(useWorldStore.getState().resourceStore.resources.population.div(decimal(10).pow(incinerator.nukeLevel))) + ' people would remain.'}
					requirement={!incinerator.unlocked ? 'Unlock the Incinerator first.' : !hasUpgrade('freeze') && 'Requires Freeze Apocalypse level 1.'}
					costs={incinerator.nukeUnlocked ? { plasma: decimal(5e6).times(decimal(5).pow(incinerator.nukeLevel - 1)), quarks: decimal(5) } : { plasma: decimal(10e6), darkPlasma: decimal(1000) }}
					onPress={incinerator.nukeUnlocked ? incinerator.useNuke : incinerator.unlockNuke} />
				<PaidAction title="Cyber Hack" unlocked={incinerator.cyberHackUnlocked} detail="Reduces cyborgs."
					preview={() => formatDecimal(population.cyborgs.sqrt()) + ' cyborgs would remain.'}
					requirement={!hasUpgrade('invasion') && 'Requires Invasion Apocalypse level 1.'} costs={incinerator.cyberHackUnlocked ? commonUse : commonUnlock}
					onPress={incinerator.cyberHackUnlocked ? incinerator.useCyberHack : incinerator.unlockCyberHack} />
				<PaidAction title="Angry Virus" unlocked={incinerator.angryVirusUnlocked} detail="Reduces Population and zombies."
					preview={() => formatDecimal(useWorldStore.getState().resourceStore.resources.population.sqrt()) + ' people and ' + formatDecimal(population.zombies.pow(1 / 3)) + ' zombies would remain.'}
					requirement={!hasUpgrade('wrath') && 'Requires Wrath Apocalypse level 1.'} costs={incinerator.angryVirusUnlocked ? commonUse : commonUnlock}
					onPress={incinerator.angryVirusUnlocked ? incinerator.useAngryVirus : incinerator.unlockAngryVirus} />
			</Card>
		</>
	);
}
function PaidAction({ title, unlocked, costs, requirement, detail, preview, onPress }: {
	title: string;
	unlocked?: boolean;
	costs: Partial<ResourceAmounts>;
	requirement?: string | false;
	detail?: string;
	preview?: () => string;
	onPress: () => boolean;
}) {
	const resources = useWorldStore(state => state.resourceStore.resources);
	const missing = missingPurchaseCosts(costs, resources);
	if (!unlocked && requirement) missing.unshift(requirement);
	return (
		<View style={styles.ability}>
			<View style={styles.itemCopy}>
				{unlocked !== undefined && <View style={uiStyles.row}>
					<Text style={[styles.itemName, styles.itemCopy]}>{title}</Text>
					{preview && detail && <InfoTip title={title} summary={detail} effect={preview} />}
				</View>}
				{detail && <Text style={uiStyles.muted}>{detail}</Text>}
				{!unlocked && requirement && <Text style={uiStyles.muted}>{requirement}</Text>}
				<Text style={uiStyles.body}>{formatPurchaseCosts(costs)}</Text>
			</View>
			{unlocked ? <ActionButton compact tone="danger" accessibilityLabel={`Activate ${title}`} disabled={missing.length > 0} label="Activate" onPress={onPress} />
			: <LairPurchaseButton compact itemName={unlocked === false ? title : 'Primordial Incinerator'} label={unlocked === false ? 'Unlock' : title} disabled={missing.length > 0} missing={missing} onPress={onPress} />}
		</View>
	);
}

function Convertor() {
	const effects = useProductionStore(state => state.effects);
	const resources = useWorldStore(state => state.resourceStore.resources);
	const canReduceFury = useWorldStore(state => canPayToCalm(state.optionsStore.gameMode));
	const { converter, spellInventory } = useProductionSpecialStore(useShallow(state => ({ converter: state.convertor, spellInventory: state.spells.spellInventory })));
	const { ageDays, bestDragonAge } = useWorldStore(useShallow(state => ({ ageDays: state.resourceStore.dragon.ageDays, bestDragonAge: state.dragonStore.bestDragonAge })));
	const [darkPlasmaAmount, setDarkPlasmaAmount] = useState('1');
	const [spellMode, setSpellMode] = useState<SpellConversionMode>('next-size');
	const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>([]);
	if (!effects['primordial-converter']) {
		const cost = formatPurchaseCosts(useProductionStore.getState().getCosts('primordial-converter', 1));
		return <Card accent="violet">
			<SectionTitle title="The Convertor" detail="Exchange resources and combine spells." />
			<Text style={uiStyles.body}>In Prestige → Armageddon, {effects['signal-chaos'] ? '' : 'buy Signal Chaos, then '}buy the Primordial Converter for {cost}.</Text>
		</Card>;
	}
	const amount = Number(darkPlasmaAmount.trim().replace(',', '.'));
	const hasQuark = resources.quarks.gte(1);
	const amountIssue = !Number.isFinite(amount) || amount <= 0 ? 'Enter an amount above zero.'
		: resources.darkPlasma.lt(amount) ? 'Not enough Dark Plasma.' : !hasQuark ? 'Requires 1 Quark.' : '';
	const selected = spellInventory.filter(spell => selectedSpellIds.includes(spell.id));
	const validSelection = selected.length === selectedSpellIds.length && validSpellTrade(spellMode, selected);
	const erosUses = converter.erosConversionDate === new Date().toISOString().slice(0, 10) ? converter.erosConversionsToday : 0;
	const erosPlasmaCost = decimal(4).pow(erosUses);
	const agePlasmaCost = decimal(4).pow(Math.floor(ageDays));
	const furyIssue = !canReduceFury ? 'Paid Fury reduction is unavailable in this mode.'
		: !effects['eros-monument'] ? 'Buy Primordial Eros in Armageddon.'
		: resources.fury.lte(0) ? 'Fury is already zero.'
		: missingPurchaseCosts({ quarks: decimal(5), plasma: erosPlasmaCost }, resources).join(' · ');
	const ageIssue = !effects['chronos-monument'] ? 'Buy Primordial Chronos in Armageddon.'
		: ageDays >= bestDragonAge ? 'Already at your best age.'
		: missingPurchaseCosts({ quarks: decimal(10), plasma: agePlasmaCost }, resources).join(' · ');
	const spellModeCopy: Record<SpellConversionMode, string> = {
		'next-size': '3 matching non-Mega spells below Titanic → 1 next size',
		mega: 'All 6 different types at one size → 1 Mega spell',
		'next-mega-size': '3 matching Mega spells below Infinity → 1 next-size Mega',
		split: '1 spell above Small → 2 of the next smaller size',
		'divine-upgrade': 'Non-Mega Divine I → Impossible or Divine II → Infinity',
	};
	const toggleSpell = (id: string) => setSelectedSpellIds(current => current.includes(id) ? current.filter(selected => selected !== id) : [...current, id]);
	const convertSelectedSpells = () => {
		if (converter.convertSpells(spellMode, selectedSpellIds)) setSelectedSpellIds([]);
	};
	return (
		<View style={styles.itemList}>
			<Card accent="violet">
				<SectionTitle title="The Convertor" detail="Trades don’t count toward milestones or reset rewards."
					action={<InfoTip title="The Convertor" summary="Exchange resources or combine spells. Each Dark Plasma trade uses one Quark, regardless of the amount."
						effect={amountIssue || formatDecimal(amount) + ' Dark Plasma → ' + formatDecimal(decimal(amount).times(100)) + ' Dark Energy'}
						details="Spell conversions use the selected spells and one Quark. Unlock Eros to reduce Fury or Chronos to recover lost age." />} />
				<Text style={uiStyles.body}>{formatDecimal(resources.quarks)} Quarks · {formatDecimal(resources.shards)} Shards · {formatDecimal(resources.microQuarks)} Micro-Quarks</Text>
				<Text style={uiStyles.body}>{formatDecimal(resources.darkPlasma)} Dark Plasma · {formatDecimal(resources.plasma)} Plasma</Text>
			</Card>
			<Card>
				<SectionTitle title="Dark Plasma → Dark Energy" detail="Spend 1 Quark per trade. Each Dark Plasma gives 100 Dark Energy." />
				<View style={styles.converterInputRow}>
					<TextInput accessibilityLabel="Dark Plasma amount" value={darkPlasmaAmount} onChangeText={setDarkPlasmaAmount} keyboardType="decimal-pad" style={styles.converterInput} />
					<Text style={uiStyles.body}>Dark Plasma</Text>
					<ActionButton compact label="Convert" accessibilityLabel="Convert Dark Plasma to Dark Energy" disabled={Boolean(amountIssue)} onPress={() => converter.convertDarkPlasmaToDarkEnergy(amount)} />
				</View>
				<Text style={uiStyles.muted}>{amountIssue || `Receive ${formatDecimal(decimal(amount).times(100))} Dark Energy`}</Text>
			</Card>
			<Card>
				<SectionTitle title="Quark exchange" />
				<View style={styles.ability}><Text style={[styles.itemName, styles.itemCopy]}>1 Quark → 10K Micro-Quarks</Text><ActionButton compact label="Convert" accessibilityLabel="Convert Quark to Micro-Quarks" disabled={!hasQuark} onPress={converter.convertQuarkToMicroQuarks} /></View>
				<View style={styles.ability}><Text style={[styles.itemName, styles.itemCopy]}>1 Shard + 1M Micro-Quarks → 1 Quark</Text><ActionButton compact label="Convert" accessibilityLabel="Convert Shard and Micro-Quarks to Quark" disabled={resources.shards.lt(1) || resources.microQuarks.lt(1_000_000)} onPress={converter.convertMicroQuarksToQuark} /></View>
			</Card>
			<Card>
				<SectionTitle title="Spell Conversion Mode" detail={`${spellModeCopy[spellMode]} · 1 Quark per conversion`} />
				<View style={uiStyles.wrap}>{(Object.keys(spellModeCopy) as SpellConversionMode[]).map(mode => <Chip key={mode} label={modeCopyLabel(mode)} selected={spellMode === mode} onPress={() => { setSpellMode(mode); setSelectedSpellIds([]); }} />)}</View>
				{spellInventory.length ?
					<View style={uiStyles.wrap}>{spellInventory.map(spell => <Chip key={spell.id} label={spell.name} selected={selectedSpellIds.includes(spell.id)} onPress={() => toggleSpell(spell.id)} />)}</View>
				:	<EmptyState icon="backpack" title="No spells in the backpack" description="Create or earn spells before using spell conversion." />}
				{spellInventory.length > 0 && <ActionButton label={`Convert selected (${selected.length})`} disabled={!hasQuark || !validSelection} onPress={convertSelectedSpells} />}
			</Card>
			<Card accent="gold">
				<SectionTitle title="Eros Conversion" detail="Reduce Fury by 1. The Plasma cost quadruples with each use today." />
				<View style={styles.ability}><Text style={[styles.itemName, styles.itemCopy]}>5 Quarks · {formatDecimal(erosPlasmaCost)} Plasma</Text><ActionButton compact disabled={Boolean(furyIssue)} label="Reduce Fury" onPress={converter.convertPlasmaToFury} /></View>
				<Text style={uiStyles.muted}>{furyIssue || `Used today · ${erosUses}. Conversion cannot create shields.`}</Text>
			</Card>
			<Card accent="blue">
				<SectionTitle title="Chronos Conversion" detail="Gain a day, up to your best age. The Plasma cost quadruples each day of age." />
				<View style={styles.ability}><Text style={[styles.itemName, styles.itemCopy]}>10 Quarks · {formatDecimal(agePlasmaCost)} Plasma</Text><ActionButton compact label="Advance Age" disabled={Boolean(ageIssue)} onPress={converter.convertPlasmaToAge} /></View>
				<Text style={uiStyles.muted}>{ageIssue || `Age ${formatDecimal(ageDays)} / ${formatDecimal(bestDragonAge)}`}</Text>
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
