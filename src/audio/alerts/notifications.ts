import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { createAlertQueue } from './schedule';

const channelId = 'dragon-focus-timers-v1';
const identifier = 'dragon-focus.timer.end';
const sound = 'dragon_timer.wav';

type Access = 'unknown' | 'ready' | 'blocked' | 'quiet' | 'error';
let access: Access = 'unknown';
const listeners = new Set<() => void>();
export const readAccess = () => access;
export function subscribeAccess(listener: () => void) {
	listeners.add(listener);
	return () => { listeners.delete(listener); };
}

function publish(value: Access) {
	access = value;
	listeners.forEach(listener => listener());
}

function failed(error: unknown) {
	publish('error');
	console.warn('Could not update the timer notification.', error);
}

let prompted = false;
async function authorize(ask: boolean) {
	const channel = Platform.OS === 'android' ? await Notifications.setNotificationChannelAsync(channelId, {
		name: 'Focus and break timers',
		importance: Notifications.AndroidImportance.HIGH,
		sound,
		showBadge: false,
	}) : null;
	let permission = await Notifications.getPermissionsAsync();
	// Android 13+ may report "denied" even before its first runtime prompt.
	const canPrompt = !permission.granted && permission.canAskAgain &&
		(permission.status === 'undetermined' || (Platform.OS === 'android' && Number(Platform.Version) >= 33));
	if (ask && canPrompt && !prompted) {
		prompted = true;
		permission = await Notifications.requestPermissionsAsync({
			android: {},
			ios: { allowAlert: true, allowSound: true, allowBadge: false },
		});
	}
	const allowed = permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
	const quiet = permission.ios?.allowsSound === false ||
		permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
		(channel && (!channel.sound || channel.importance < Notifications.AndroidImportance.DEFAULT));
	publish(!allowed ? (canPrompt && !prompted ? 'unknown' : 'blocked') : quiet ? 'quiet' : 'ready');
	return allowed;
}

export function checkAccess(ask = false) {
	void authorize(ask).catch(failed);
}

// Expo suppresses foreground notifications by default. The in-app mixer owns
// that chime and its volume. The OS owns delivery while the app is suspended.
export const updateAlert = createAlertQueue({
	authorize,
	cancel: () => Notifications.cancelScheduledNotificationAsync(identifier),
	async schedule({ at, isBreak }) {
		await Notifications.scheduleNotificationAsync({
			identifier,
			content: {
				title: isBreak ? 'Break complete' : 'Focus complete',
				body: isBreak ? 'Ready for another session?' : 'Time to rest. Your dragon is waiting.',
				sound,
			},
			trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId },
		});
	},
	failed,
});

const testId = 'dragon-focus.timer.test';
export const cancelTestAlert = () => Notifications.cancelScheduledNotificationAsync(testId);

export async function testLockScreenAlert() {
	if (!await authorize(false)) return false;
	await cancelTestAlert();
	await Notifications.scheduleNotificationAsync({
		identifier: testId,
		content: { title: 'Dragon Focus', body: 'Lock screen test complete.', sound },
		trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 15000), channelId },
	});
	return (await Notifications.getAllScheduledNotificationsAsync()).some(item => item.identifier === testId);
}
