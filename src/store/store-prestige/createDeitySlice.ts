import { DEITIES, PRODUCTION_BY_ID, TITANS } from '@/data/production-data';
import { decimal } from '@/utils/decimal';
import { useProductionStore } from '../store-production/_useProductionStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import type { PrestigeSlice } from './prestige.types';

export const createDeitySlice: PrestigeSlice<'unlockDeity' | 'unlockTitan' | 'rerollPantheon' | 'resetPantheonRerolls' | 'setTitanomachyActive' | 'setTartarusActive'> = (set, get) => ({
	unlockDeity: itemId => {
		if (PRODUCTION_BY_ID[itemId]?.kind !== 'deity') return false;
		const wasUnsummoned = (useProductionStore.getState().levels[itemId] ?? 0) === 0;
		const purchased = useProductionStore.getState().purchase(itemId);
		if (purchased && wasUnsummoned) get().resetPantheonRerolls('deity');
		return purchased;
	},
	unlockTitan: itemId => {
		if (PRODUCTION_BY_ID[itemId]?.kind !== 'titan') return false;
		const wasUnsummoned = (useProductionStore.getState().levels[itemId] ?? 0) === 0;
		const purchased = useProductionStore.getState().purchase(itemId);
		if (purchased && wasUnsummoned) get().resetPantheonRerolls('titan');
		return purchased;
	},
	rerollPantheon: kind => {
		const production = useProductionStore.getState();
		const catalogue = kind === 'deity' ? DEITIES.filter(item => item.id !== 'zeus') : TITANS.filter(item => item.id !== 'kronos');
		const unsummoned = catalogue.filter(item => (production.levels[item.id] ?? 0) === 0);
		if (unsummoned.length <= 3) return false;
		const rerolls = kind === 'deity' ? get().deityRerolls : get().titanRerolls;
		const cost = decimal(4).pow(rerolls);
		if (!useWorldStore.getState().resourceStore.spendResource('darkPlasma', cost)) return false;
		const offsetKey = kind === 'deity' ? 'deityChoiceOffset' : 'titanChoiceOffset';
		const rerollKey = kind === 'deity' ? 'deityRerolls' : 'titanRerolls';
		const nextOffset = (get()[offsetKey] + 1 + Math.floor(Math.random() * Math.max(1, unsummoned.length - 1))) % unsummoned.length;
		set({ [offsetKey]: nextOffset, [rerollKey]: rerolls + 1 });
		return true;
	},
	resetPantheonRerolls: kind => set(kind === 'deity' ? { deityRerolls: 0, deityChoiceOffset: 0 } : { titanRerolls: 0, titanChoiceOffset: 0 }),
	setTitanomachyActive: active => {
		const production = useProductionStore.getState();
		const permitted = production.isEffectActive('chaos-awakened') && !get().tartarusActive && (production.levels.zeus ?? 0) > 0 && (production.levels.kronos ?? 0) > 0;
		if (active && !permitted) return false;
		set({ titanomachyActive: active });
		return true;
	},
	setTartarusActive: active => {
		const production = useProductionStore.getState();
		if (active && ((production.levels.kronos ?? 0) <= 0 || !production.isEffectActive('tartarus-unlocked'))) return false;
		set({ tartarusActive: active, titanomachyActive: active ? false : get().titanomachyActive });
		return true;
	},
});
