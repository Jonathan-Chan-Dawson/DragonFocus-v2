import type { SpellConversionMode } from '@/store/store-production-special/createConvertorSlice';
import type { Spell } from '@/types/world.types';

/** Preview eligibility without consuming spells or creating a random output ID. */
export function validSpellTrade(mode: SpellConversionMode, selected: readonly Spell[]) {
	const [first] = selected;
	if (!first || !selected.every(spell => spell.size === first.size)) return false;
	switch (mode) {
		case 'split':
			return selected.length === 1 && first.size > 1;
		case 'divine-upgrade':
			return selected.length === 1 && !first.mega && (first.size === 5 || first.size === 6);
		case 'mega':
			return selected.length === 6 && selected.every(spell => !spell.mega && spell.spellType !== 'mega')
				&& new Set(selected.map(spell => spell.spellType)).size === 6;
		case 'next-mega-size':
		case 'next-size': {
			const mega = mode === 'next-mega-size';
			return selected.length === 3 && first.size < (mega ? 8 : 4)
				&& selected.every(spell => spell.spellType === first.spellType && Boolean(spell.mega) === mega);
		}
	}
}
