import { calculateGeometricCost } from '@/data/calculations/formula-production';
import { producerBase } from '@/data/calculations/producer-bonuses';
import { calculateAverageCrimsonHeartCharge } from '@/data/calculations/formula-resources';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { PRODUCERS, PRODUCTION_BY_ID } from '@/data/production-data';
import { decimal } from '@/utils/decimal';

const fuser = PRODUCERS.find(item => item.id === 'deity-powered-fuser')!;
const price = PRODUCTION_BY_ID[fuser.id + '-special-upgrade'].costs[0];
export const liveGrowth = Number(price.growthFactor);

export function projectBalance(days: number, sessions: number, minutes: number, members: number, growth: number, income: number) {
	const duration = minutes * 60;
	const active = duration - 5;
	const rate = WORLD_CONSTANTS.crimsonHeartRatePerSecond;
	const charge = Math.min(100, active * rate);
	const pulses = active * calculateAverageCrimsonHeartCharge(0, charge, active, rate);
	const power = decimal(2).pow(members);
	const cost = { ...price, growthFactor: growth };
	let energy = decimal(0), wallet = decimal(0), level = 0;
	for (let i = 0; i < days; i++) {
		wallet = wallet.plus(income);
		while (wallet.gte(calculateGeometricCost(cost, level, 1))) {
			wallet = wallet.minus(calculateGeometricCost(cost, level++, 1));
		}
		energy = energy.plus(producerBase(fuser, power, level).times(pulses * sessions / fuser.tickInterval));
	}
	const focused = days * duration * sessions;
	return { level, energy, focused, played: focused + days * (sessions - 1) * 300, perHour: energy.times(3600).div(focused) };
}
