import { timerChimesEnabled } from '@/audio/preferences';
import { useAppStore } from '@/store/useAppStore';
import { testLockScreenAlert, cancelTestAlert, checkAccess, readAccess, subscribeAccess } from '@/audio/alerts/notifications';
import { ActionButton, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useState, useEffect, useSyncExternalStore } from 'react';
import { AppState, Linking, Platform, Text, View } from 'react-native';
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
	const enabled = useAppStore(timerChimesEnabled);
	const [test, setTest] = useState('');
	const [busy, setBusy] = useState(false);
	const scheduleTest = async () => {
		setBusy(true);
		try {
			const scheduled = await testLockScreenAlert();
			if (!timerChimesEnabled(useAppStore.getState())) await cancelTestAlert();
			setTest(scheduled ? 'Scheduled for 15 seconds. Lock your phone now.' : 'Test not scheduled. Check phone settings.');
		} catch { setTest('Test failed. Check phone settings.'); }
		finally { setBusy(false); }
	};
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
			{enabled && !!test && <Text accessibilityLiveRegion="polite" style={uiStyles.muted}>{test}</Text>}
			<View style={uiStyles.wrap}>
				{access === 'ready' && enabled && <ActionButton compact label="Test in 15s" disabled={busy} onPress={scheduleTest} />}
				{access === 'unknown' ?
					<ActionButton compact label="Allow notifications" onPress={() => checkAccess(true)} /> :
					<ActionButton compact tone="secondary" label="Phone settings" onPress={() => Linking.openSettings()} />}
				{alarms && <ActionButton compact tone="secondary" label="Alarms & reminders" onPress={openAlarms} />}
			</View>
		</>
	);
}
