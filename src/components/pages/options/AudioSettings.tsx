import { playCue } from '@/audio/cues';
import { clampVolume } from '@/audio/preferences';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useAppStore } from '@/store/useAppStore';
import { Slider } from '@expo/ui/community/slider';
import { Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { ToggleRow } from './SettingsControls';
import { TimerAlertSettings } from './TimerAlertSettings';

const { colors, space } = dragonTheme;

function AudioSwitch({ title, detail, value, onChange }: {
	title: string;
	detail: string;
	value: boolean;
	onChange: (enabled: boolean) => void;
}) {
	return (
		<SectionTitle title={title} detail={detail} action={
			<Switch accessibilityLabel={title} accessibilityHint={detail} value={value} onValueChange={onChange}
				trackColor={{ true: colors.crimson, false: colors.lineStrong }} />
		} />
	);
}

function VolumeSlider({ label, value, onChange }: { label: string; value: number; onChange: (volume: number) => void }) {
	const percent = Math.round(clampVolume(value) * 100);
	const adjust = (next: number) => onChange(Math.round(next) / 100);
	return (
		<View style={styles.volume}>
			{Platform.OS === 'web' ? (
				<input aria-label={label} type="range" min={0} max={100} value={percent}
					onChange={event => adjust(event.target.valueAsNumber)}
					style={{ flex: 1, minWidth: 0, height: 44, margin: 0, accentColor: colors.gold, cursor: 'pointer' }} />
			) : (
				<View accessible accessibilityRole="adjustable" accessibilityLabel={label}
					accessibilityValue={{ min: 0, max: 100, now: percent }}
					accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
					onAccessibilityAction={event => adjust(percent + (event.nativeEvent.actionName === 'increment' ? 5 : -5))}
					style={styles.slider}>
					<View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
						<Slider value={percent} minimumValue={0} maximumValue={100} step={1}
							minimumTrackTintColor={colors.gold} maximumTrackTintColor={colors.lineStrong}
							thumbTintColor={colors.gold} onValueChange={adjust} />
					</View>
				</View>
			)}
			<Text accessible={false} style={styles.value}>{percent}%</Text>
		</View>
	);
}

export function AudioSettings() {
	const app = useAppStore();
	return (
		<>
			<Card accent={app.audioMuted ? 'gold' : undefined}>
				<AudioSwitch title="Mute all" value={app.audioMuted} onChange={app.setAudioMuted}
					detail={app.audioMuted ? 'All audio is muted. Your levels are saved.' : 'Silence music, effects and timer chimes together.'} />
			</Card>
			<Card>
				<AudioSwitch title="Music" value={app.musicEnabled} onChange={app.setMusicEnabled}
					detail="Play background music as you explore and take breaks." />
				<VolumeSlider label="Music volume" value={app.musicVolume} onChange={app.setMusicVolume} />
				<ToggleRow label="Music during focus" value={app.focusMusicEnabled} onChange={app.setFocusMusicEnabled}
					detail="When music is on, switch to a quieter track during work sessions." />
			</Card>
			<Card>
				<AudioSwitch title="Sound effects" value={app.effectsEnabled} onChange={app.setEffectsEnabled}
					detail="Hear taps, harvests and rewards." />
				<View style={uiStyles.wrap}>
					<VolumeSlider label="Sound effects volume" value={app.soundEffectsVolume} onChange={app.setSoundEffectsVolume} />
					<ActionButton compact tone="secondary" label="Preview" accessibilityLabel="Preview sound effects" cue={false}
						disabled={app.audioMuted || !app.effectsEnabled || !app.soundEffectsVolume} onPress={() => playCue('reward')} />
				</View>
			</Card>
			<Card>
				<AudioSwitch title="Timer chimes" value={app.chimesEnabled} onChange={app.setChimesEnabled}
					detail={app.timerMuted ? 'Timers are muted. Use the speaker in a focus session to hear chimes again.' : 'Hear timer changes even when sound effects are off.'} />
				<View style={uiStyles.wrap}>
					<VolumeSlider label="Timer chime volume" value={app.chimeVolume} onChange={app.setChimeVolume} />
					<ActionButton compact tone="secondary" label="Preview" accessibilityLabel="Preview timer chime" cue={false}
						disabled={app.audioMuted || !app.chimesEnabled || !app.chimeVolume} onPress={() => playCue('bell')} />
				</View>
				<TimerAlertSettings />
			</Card>
		</>
	);
}

const styles = StyleSheet.create({
	volume: { flexGrow: 1, minWidth: 160, flexDirection: 'row', alignItems: 'center', gap: space.sm },
	slider: { flex: 1, minHeight: 44, justifyContent: 'center' },
	value: { color: colors.gold, fontFamily: appFonts.mono, fontSize: 13, minWidth: 38, textAlign: 'right' },
});
