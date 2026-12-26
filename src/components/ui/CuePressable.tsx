import { playCue, type Cue } from '@/audio/cues';
import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native';

export type CuePressableProps = Omit<PressableProps, 'onPress'> & {
	cue?: Cue | false;
	/** Synchronous actions may return false to suppress feedback when rejected. */
	onPress?: ((event: GestureResponderEvent) => unknown) | null;
};

export function CuePressable({ cue = 'tap', onPress, ...props }: CuePressableProps) {
	return (
		<Pressable
			android_disableSound
			{...props}
			onPress={onPress && (event => {
				const result = onPress(event);
				if (cue && result !== false) playCue(cue);
			})}
		/>
	);
}
