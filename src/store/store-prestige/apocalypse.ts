import { decimal, decimalMin, type Decimal } from '@/utils/decimal';
import type { ApocalypseType } from './prestige.types';

export const apocalypseNames: Record<ApocalypseType, string> = {
	sacrifice: 'Great Sacrifice', shadow: 'Great Shadow', freeze: 'Freeze', wrath: 'Wrath',
	reincarnation: 'Reincarnation', invasion: 'Invasion', roulette: 'Roulette',
};

export type OutcomeType = Exclude<ApocalypseType, 'roulette' | 'shadow'>;

// Shadow must always require explicit consent. Roulette cannot draw itself.
export function possibleOutcomes(selected: ApocalypseType, unlocked: readonly ApocalypseType[]): OutcomeType[] {
	if (selected === 'shadow') return ['sacrifice'];
	if (selected !== 'roulette') return [selected];
	const pool: OutcomeType[] = ['sacrifice'];
	for (const type of ['freeze', 'wrath', 'reincarnation', 'invasion'] as const) {
		if (unlocked.includes(type)) pool.push(type);
	}
	return pool;
}

export function apocalypseOutcome(type: OutcomeType, doubled: boolean, level: number, population: Decimal, payout: Decimal) {
	const strength = doubled ? 2 : 1;
	const damage = type === 'sacrifice' ? level * strength : level;
	const exponent = type === 'freeze' ? level * level : type === 'wrath' ? 2 * level : damage;
	const conversion = type === 'reincarnation' ? payout.sqrt() : type === 'invasion' ? payout.pow(1 / 3).times(1 + 1e-12) : null;
	const loss = conversion ? conversion.floor().times(strength) : population.times(1 - Math.pow(0.5, exponent));
	// Prevent a rounded percentage or a small colony from triggering instant extinction.
	const casualties = decimalMin(loss, population.minus(1).max(0)).floor();
	return { type, damage, casualties, converted: conversion ? casualties : decimal(0), doubled };
}
