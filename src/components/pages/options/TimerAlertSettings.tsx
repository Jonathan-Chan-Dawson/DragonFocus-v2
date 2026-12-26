import { checkAccess, readAccess, subscribeAccess } from '@/audio/alerts/notifications';
import { ActionButton, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import Constants from 'expo-constants';
import { ActivityAction, startActivityAsync } from 'expo-intent-launcher';

const messages = {
	unknown: 'Allow notifications for focus and break endings when your phone is locked.',
	ready: 'Notifications allowed. Your phone controls alert volume, silent mode and Do Not Disturb.',
	quiet: 'Your phone is set to deliver these notifications quietly. Enable notification sounds in system settings.',
	blocked: 'Notifications are off. Allow them in system settings for alerts while your phone is locked.',
	error: 'Timer alerts could not be scheduled. Check your notification settings.',
};

async function openAlarms() {
	try {
		await startActivityAsync(ActivityAction.REQUEST_SCHEDULE_EXACT_ALARM, {
			data: 'package:' + Constants.expoConfig?.android?.package,
		});
	} catch {
		await Linking.openSettings();
	}
}

export function TimerAlertSettings() {
	const access = useSyncExternalStore(subscribeAccess, readAccess, readAccess);
	const alarms = Platform.OS === 'android' && Number(Platform.Version) >= 31;
	useEffect(() => {
		checkAccess();
		const listener = AppState.addEventListener('change', state => {
			if (state === 'active') checkAccess();
		});
		return () => listener.remove();
	}, []);
	return (
		<>
			<SectionTitle title="Lock screen alerts" detail={messages[access] + (alarms ? ' For precise timing, allow Alarms & reminders.' : '')} />
			<View style={uiStyles.wrap}>
				{access === 'unknown' ?
					<ActionButton compact label="Allow notifications" onPress={() => checkAccess(true)} /> :
					<ActionButton compact tone="secondary" label="Phone settings" onPress={() => Linking.openSettings()} />}
				{alarms && <ActionButton compact tone="secondary" label="Alarms & reminders" onPress={openAlarms} />}
			</View>
		</>
	);
}
