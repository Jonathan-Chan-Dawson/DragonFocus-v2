import { decimal, type Decimal } from '@/utils/decimal';

export const FOCUS_RANK_SECONDS = 50 * 60;

export function fleetCapacity(savedSeconds: number) {
	const rank = Math.floor(Math.max(0, savedSeconds) / FOCUS_RANK_SECONDS);
	return decimal(2).pow(rank - 1);
}

// Apply to one raw fleet tick, before the Heart, goal rewards and temporary boosts.
// Every purchase still helps. A tenfold increase above capacity adds one capacity.
export function fleetOutput(raw: Decimal, savedSeconds: number) {
	const capacity = fleetCapacity(savedSeconds);
	if (raw.lte(capacity)) return raw;
	return capacity.times(1 + raw.div(capacity).log10());
}

// Count whole saved minutes across sessions. Extra Energy rewards uninterrupted
// work, but the permanent rank and Dark Energy never depend on session count.
export function focusPayout(savedSeconds: number, seconds: number, lifetimeEnergy: Decimal | number) {
	const minutes = Math.floor((savedSeconds + seconds) / 60) - Math.floor(savedSeconds / 60);
	const first = Math.min(minutes, Math.max(0, 5 - Math.floor(savedSeconds / 60)));
	const opening = decimal(50).minus(lifetimeEnergy).max(0).min(first * 10);
	// The dragon learns to help after 25 saved minutes. Only minutes beyond
	// ten in the current session can earn its extra delivery.
	const trained = Math.max(0, Math.floor((savedSeconds + seconds) / 60) - 25);
	const sustained = Math.min(trained, Math.max(0, Math.floor(seconds / 60) - 10));
	return { energy: opening.plus(1_000 * (minutes - first) + 25_000 * sustained), darkEnergy: minutes };
}
