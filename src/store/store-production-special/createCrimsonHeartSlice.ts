import { localTestingEnabled } from '@/store/store-development/local-testing';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import type { AppActivity } from '@/types/world.types';
import { scopeNestedSlice } from '../nested-slice';
import type { ProductionSpecialSlice, ProductionSpecialStoreState } from './_useProductionSpecialStore';
import { useProductionStore } from '../store-production/_useProductionStore';
import { DRAGON_PACT_BENEFITS } from '@/data/premium-data/premium-catalog';
import { usePremiumStore } from '../store-premium/_usePremiumStore';
import { useWorldStore } from '../store-world/_useWorldStore';
import { useDevelopmentStore } from '../store-development/_useDevelopmentStore';

export interface CrimsonHeartStoreState {
	charge: number;
	getMaximumCharge: () => number;
	getTargetCharge: (activity: AppActivity, frozen?: boolean) => number;
	getChargeRate: (frozen?: boolean) => number;
	getDischargeRate: (activity: AppActivity) => number;
	setCharge: (charge: number) => void;
	tick: (activity: AppActivity, seconds: number, frozen?: boolean) => number;
	reset: () => void;
}

const initialState = () => ({ charge: 0 });

const heartScale = () => {
	const mode = useWorldStore.getState().optionsStore.gameMode;
	const difficulty = WORLD_CONSTANTS.gameModes.energyMultiplier[mode];
	const premium = usePremiumStore.getState().isPremium ? DRAGON_PACT_BENEFITS.crimsonHeartMultiplier : 1;
	return difficulty * premium;
};

const rawHeartTargets = () => {
	const levels = useProductionStore.getState().levels;
	const activation = (levels['crimson-activation'] ?? 0) * 0.1;
	const heartBoost = levels['crimson-heart-boost'] ?? 0;
	const onApp = activation + heartBoost;
	const offline = onApp + (levels['crimson-offline-awakening'] ?? 0);
	const offPhone = offline * (levels['crimson-off-phone-tempo'] ? 2 : 1);
	const pomodoroBase = 100 + (levels['crimson-pomodoro-awakening'] ?? 0) * 10;
	const pomodoro = pomodoroBase * (levels['crimson-pomodoro-tempo'] ? 10 : 1);
	return { onApp, offline, offPhone, pomodoro, pomodoroBreak: pomodoro / 2 };
};

const maximumCharge = () => {
	const targets = rawHeartTargets();
	return Math.max(targets.onApp, targets.offline, targets.offPhone, targets.pomodoro, targets.pomodoroBreak) * heartScale();
};

const crimsonHeartTarget = (activity: AppActivity, frozen = false) => {
	if (frozen && activity !== 'pomodoro' && activity !== 'pomodoro-break') return 0;
	const cheats = useDevelopmentStore.getState().temporaryCheats;
	if (localTestingEnabled() && activity === 'idle' && cheats.enabled && cheats.crimsonHeartOnAppPercent !== undefined) return Math.min(maximumCharge(), Math.max(0, cheats.crimsonHeartOnAppPercent));
	const targets = rawHeartTargets();

	const target =
		activity === 'blocked-app' ? 0
		: activity === 'pomodoro' ? targets.pomodoro
		: activity === 'pomodoro-break' ? targets.pomodoroBreak
		: activity === 'off-app' ? targets.offPhone
		: activity === 'allowed-app' ? targets.offline
		: targets.onApp;
	return target * heartScale();
};

const dischargeRate = (activity: AppActivity) =>
	activity === 'pomodoro' || activity === 'pomodoro-break'
		? WORLD_CONSTANTS.crimsonHeartSessionDischargeRatePerSecond
		: WORLD_CONSTANTS.crimsonHeartDischargeRatePerSecond;

/** Moves charge without overshooting, including sub-one-percent activation targets. */
export const moveCrimsonHeartCharge = (currentValue: number, targetValue: number, maximumValue: number, seconds: number, activity: AppActivity = 'idle', chargeRate: number = WORLD_CONSTANTS.crimsonHeartRatePerSecond) => {
	const maximum = Number.isFinite(maximumValue) ? Math.max(0, maximumValue) : 0;
	const current = Number.isFinite(currentValue) ? Math.min(maximum, Math.max(0, currentValue)) : 0;
	const target = Number.isFinite(targetValue) ? Math.min(maximum, Math.max(0, targetValue)) : 0;
	if (!Number.isFinite(seconds) || seconds <= 0 || current === target) return current;
	const rate = target < current ? dischargeRate(activity) : chargeRate;
	const distance = Math.abs(target - current);
	if (distance <= seconds * rate) return target;
	return Math.min(maximum, Math.max(0, current + Math.sign(target - current) * seconds * rate));
};

/** The Crimson Heart has one responsibility: move its charge toward the activity target. */
export const createCrimsonHeartSlice: ProductionSpecialSlice<'crimsonHeart'> = (set, get) => {
	const { setSlice, getSlice } = scopeNestedSlice<ProductionSpecialStoreState, 'crimsonHeart', CrimsonHeartStoreState>('crimsonHeart', set, get);

	return {
		crimsonHeart: {
			...initialState(),
			getMaximumCharge: maximumCharge,
			getTargetCharge: crimsonHeartTarget,
			getChargeRate: frozen => WORLD_CONSTANTS.crimsonHeartRatePerSecond * (frozen ? 0.5 : 1),
			getDischargeRate: dischargeRate,
			setCharge: charge => setSlice({ charge: Number.isFinite(charge) ? Math.max(0, Math.min(maximumCharge(), charge)) : 0 }),
			tick: (activity, seconds, frozen) => {
				if (!Number.isFinite(seconds) || seconds <= 0) return getSlice().charge;
				const charge = moveCrimsonHeartCharge(getSlice().charge, crimsonHeartTarget(activity, frozen), maximumCharge(), seconds, activity, getSlice().getChargeRate(frozen));
				if (charge !== getSlice().charge) setSlice({ charge });
				return charge;
			},
			reset: () => setSlice(initialState()),
		},
	};
};
