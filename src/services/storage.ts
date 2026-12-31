import { recoveryKeys } from '@/store/save-journal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeStorageReset, TIMER_KEY } from '@/store/persistence';

export const APP_STORAGE_KEYS = [
	'dragonfocus:app',
	'dragonfocus:resources',
	'dragonfocus:production',
	'dragonfocus:production-special',
	'dragonfocus:productivity',
	TIMER_KEY,
	'dragonfocus:monuments',
	'dragonfocus:goal-multipliers',
	'dragonfocus:goals',
	'dragonfocus:surveys',
	'dragonfocus:pomodoro',
	'dragonfocus:offline',
	'dragonfocus:online-progress',
	'dragonfocus:world',
	'dragonfocus:world-options',
	'dragonfocus:world-state',
	'dragonfocus:dragon',
	'dragonfocus:prestige',
	'dragonfocus:crimson-heart',
	'dragonfocus:convertor',
	'dragonfocus:spells',
	'dragonfocus:black-market',
	'dragonfocus:population',
	'dragonfocus:stats',
	'dragonfocus:premium',
] as const;

export async function clearAppStorage() {
	await beforeStorageReset();
	await AsyncStorage.multiRemove([...APP_STORAGE_KEYS, ...recoveryKeys]);
}
