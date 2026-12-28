import { SPECIAL_PRODUCTION_TABS, type SpecialProductionTab } from './lair-tabs';
import { styles } from './lair.styles';
import { ActionButton, Card, Chip, EmptyState, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { canPayToCalm } from '@/data/calculations/formula-resources';
import { SPECIAL_GENERATORS } from '@/data/production-data';
import { worldMilestone } from '@/data/world-data/milestones';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import type { SpellConversionMode } from '@/store/store-production-special/createConvertorSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { SPELL_SIZES } from '@/data/world-data/spells';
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
	const canReduceFury = useWorldStore(state => canPayToCalm(state.optionsStore.gameMode));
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
				<SectionTitle title="The Convertor" detail="The Primordial Convertor trades resources and spells. Trades don’t count toward milestones or reset rewards." />
			</Card>
			<Card>
				<SectionTitle title="Dark Plasma → Dark Energy" detail="Spend 1 Quark per trade. Each Dark Plasma gives 100 Dark Energy." />
				<View style={styles.converterInputRow}>
					<TextInput value={darkPlasmaAmount} onChangeText={setDarkPlasmaAmount} keyboardType="decimal-pad" style={styles.converterInput} />
					<Text style={uiStyles.body}>Dark Plasma</Text>
					<ActionButton compact label="Convert" onPress={() => converter.convertDarkPlasmaToDarkEnergy(Number(darkPlasmaAmount))} />
				</View>
			</Card>
			<Card>
				<SectionTitle title="Quark exchange" />
				<View style={styles.ability}><Text style={styles.itemName}>1 Quark → 10K Micro-Quarks</Text><ActionButton compact label="Convert" onPress={converter.convertQuarkToMicroQuarks} /></View>
				<View style={styles.ability}><Text style={styles.itemName}>1 Shard + 1M Micro-Quarks → 1 Quark</Text><ActionButton compact label="Convert" onPress={converter.convertMicroQuarksToQuark} /></View>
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
				<View style={styles.ability}><Text style={styles.itemName}>Cost this day: {formatDecimal(erosPlasmaCost)} Plasma</Text><ActionButton compact disabled={!canReduceFury} label="Reduce Fury" onPress={converter.convertPlasmaToFury} /></View>
				<Text style={uiStyles.muted}>{canReduceFury ? 'Used today · ' + erosUses + '. Conversion cannot create shields.' : 'Paid Fury reduction is unavailable in this mode.'}</Text>
			</Card>
			<Card accent="blue">
				<SectionTitle title="Chronos Conversion" detail="With Chronos, spend 10 Quarks and Plasma to gain a day, up to your best age. The Plasma cost quadruples each day of age." />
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
