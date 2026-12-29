const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices } = require('@/store/useAppStore');
const { validSpellTrade } = require('@/components/pages/lair/spell-trade');
const { createSpell } = require('@/data/world-data/spells');

test('Convertor spell choices match the store at every size', () => {
	const { production, productionSpecial, world } = appStoreSlices;
	production.getState().setEffect('primordial-converter', true);
	world.getState().resourceStore.setResource('quarks', 1000);
	const types = ['energy', 'dark-energy', 'calm', 'armageddon', 'plasma', 'chaos'];
	for (let size = 1; size <= 8; size++) {
		const base = types.map(type => createSpell(type, size));
		const trio = Array.from({ length: 3 }, () => createSpell('energy', size));
		const mega = Array.from({ length: 3 }, () => createSpell('mega', size));
		const mixedSize = [trio[0], trio[1], createSpell('energy', size === 1 ? 2 : 1)];
		for (const selected of [[], [trio[0]], [mega[0]], trio, mega, mixedSize, base, base.slice(0, 3), [...trio, ...trio.map(spell => createSpell(spell.spellType, size))]]) {
			for (const mode of ['next-size', 'next-mega-size', 'mega', 'split', 'divine-upgrade']) {
				productionSpecial.setState(state => ({ spells: { ...state.spells, spellInventory: selected } }));
				const result = productionSpecial.getState().convertor.convertSpells(mode, selected.map(spell => spell.id));
				assert.equal(validSpellTrade(mode, selected), result, mode + ' / ' + selected.map(spell => spell.name).join(', '));
			}
		}
	}
});
