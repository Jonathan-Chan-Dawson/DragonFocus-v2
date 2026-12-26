import type { SpellSize, SpellType } from '@/types/world.types';
import type { ShellIconName } from './ShellIcon';

const SPELL_TYPE_ICONS: Record<SpellType, ShellIconName> = {
	energy: 'energy',
	'dark-energy': 'darkEnergy',
	plasma: 'plasma',
	calm: 'leaf',
	armageddon: 'comet',
	chaos: 'chaosEnergy',
	mega: 'crown',
	'snack-energy': 'energy',
	'snack-dark-energy': 'darkEnergy',
	'snack-plasma': 'plasma',
	'snack-chaos': 'chaosEnergy',
};

const SPELL_SIZE_ICONS: Record<SpellSize, ShellIconName> = {
	1: 'spark',
	2: 'star',
	3: 'sun',
	4: 'chaosEnergy',
	5: 'shard',
	6: 'crown',
	7: 'comet',
	8: 'infinity',
};

export const spellTypeIcon = (type: SpellType) => SPELL_TYPE_ICONS[type];
export const spellSizeIcon = (size: SpellSize) => SPELL_SIZE_ICONS[size];
