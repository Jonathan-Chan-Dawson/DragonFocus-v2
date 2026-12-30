import { decimal, decimalMin, type Decimal } from '@/utils/decimal';
import type { ApocalypseType } from './prestige.types';

export const apocalypseNames: Record<ApocalypseType, string> = {
	sacrifice: 'Great Sacrifice', shadow: 'Great Shadow', freeze: 'Freeze', wrath: 'Wrath',
	reincarnation: 'Reincarnation', invasion: 'Invasion', roulette: 'Roulette',
};

export type OutcomeType = Exclude<ApocalypseType, 'roulette'>;

// Shadow must always require explicit consent. Roulette cannot draw itself.
export function possibleOutcomes(selected: ApocalypseType, unlocked: readonly ApocalypseType[]): OutcomeType[] {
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
	const conversion = type === 'reincarnation' ? payout.sqrt() : type === 'invasion' ? payout.pow(1 / 3).plus(1e-10) : null;
	const loss = conversion ? conversion.floor().times(strength) : population.times(1 - Math.pow(0.5, exponent));
	// Prevent a rounded percentage or a small colony from triggering instant extinction.
	const casualties = decimalMin(loss, population.minus(1).max(0)).floor();
	return { type, damage, casualties, converted: conversion ? casualties : decimal(0), doubled };
}

export const effectSeconds = 300;

export const consequence: Record<ApocalypseType, string> = {
	sacrifice: 'Higher Sacrifice levels increase Plasma and destruction.',
	shadow: 'Trade all unspent Dark Energy for double Plasma. Requires at least 1K in hand.',
	freeze: 'For 5 min the Heart charges only in focus and breaks, at half speed.',
	wrath: 'Fury rises five times faster for 5 min. Focus still calms your dragon.',
	reincarnation: 'The square root of Plasma becomes Zombies.',
	invasion: 'The cube root of Plasma becomes Cyborgs. Nanobots take 10% of Energy production for 5 min.',
	roulette: '×2 potential Plasma. Double destruction level, conversions or effect duration.',
};
