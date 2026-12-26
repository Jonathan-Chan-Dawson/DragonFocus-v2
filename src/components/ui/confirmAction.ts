import { Alert, Platform, type AlertButton } from 'react-native';

/** React Native Web does not implement Alert.alert. Keep the same explicit cancel path. */
export function confirmAction(title: string, message: string, buttons: AlertButton[]) {
	if (Platform.OS !== 'web') return Alert.alert(title, message, buttons);
	const accept = window.confirm([title, message].join('\n\n'));
	buttons.find(button => (button.style !== 'cancel') === accept)?.onPress?.();
}
