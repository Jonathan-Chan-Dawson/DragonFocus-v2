import { Scenery, DragonSprite } from '@/components/ui/Scenery';
import { CuePressable } from '@/components/ui/CuePressable';
import { localTestingEnabled } from '@/store/store-development/local-testing';
import { TemporaryCheats } from '@/components/features/development/TemporaryCheats';
import { SettingSlider, ToggleRow } from '@/components/pages/options/SettingsControls';
import { ActionButton, Card, Chip, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { confirmAction } from '@/components/ui/confirmAction';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { styles } from './options.styles';
import { AudioSettings } from './AudioSettings';
import { PROGRESS_UPDATE_FREQUENCIES } from '@/constants/update-frequency.constants';

const GROUPS = [
	{ id: 'appearance', label: 'Appearance' },
	{ id: 'audio', label: 'Audio' },
	{ id: 'device', label: 'Device' },
	{ id: 'cheats', label: 'Cheats' },
] as const;

export function GeneralSettings() {
	const app = useAppStore();
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const [group, setGroup] = useState<(typeof GROUPS)[number]['id']>('appearance');
	return (
		<>
			<View style={styles.groups} accessibilityRole="tablist">
				{GROUPS.filter(item => item.id !== 'cheats' || localTestingEnabled()).map(({ id, label }) => (
					<CuePressable key={id} cue="select" accessibilityRole="tab" accessibilityState={{ selected: group === id }}
						onPress={() => setGroup(id)}
						style={[styles.group, group === id && styles.activeGroup]}>
						<Text style={[styles.groupLabel, group === id && styles.activeLabel]}>{label}</Text>
					</CuePressable>
				))}
			</View>
			{group === 'audio' && <AudioSettings />}
			{group === "appearance" && <>
			<Card>
				<SectionTitle centered title="Scenery & dragon" />
				<View style={styles.preview}>
					<Scenery />
					<DragonSprite stage={stage} size={132} />
				</View>
				<SettingSlider label="Brightness" value={(app.brightness - 0.5) / 0.7} onChange={value => app.setBrightness(0.5 + value * 0.7)} />
				<ToggleRow label="Painted scenery" detail="Show landscapes on Earth, in the Lair and behind the timer." value={app.showScenery} onChange={app.setShowScenery} />
				{app.showScenery && <ToggleRow label="Follow local time on Earth" detail="See sunrise in the morning and the Observatory at night." value={app.followDaylight} onChange={app.setFollowDaylight} />}
				<Text style={styles.fieldLabel}>Landscape</Text>
				<View style={styles.choices}>{(['nexus', 'ember', 'void'] as const).map(background => <Chip key={background} label={background === "nexus" ? "Cavern" : background === "ember" ? "Ember" : "Moonrise"} selected={app.backgroundStyle === background} onPress={() => app.setBackgroundStyle(background)} />)}</View>
				<Text style={styles.fieldLabel}>Dragon cosmetic</Text>
				<View style={styles.choices}>{(['classic', 'ember', 'astral'] as const).map(cosmetic => <Chip key={cosmetic} label={cosmetic[0].toUpperCase() + cosmetic.slice(1)} selected={app.dragonCosmetic === cosmetic} onPress={() => app.setDragonCosmetic(cosmetic)} />)}</View>
			</Card>
			<Card>
				<SectionTitle centered title="Weather & interface" />
				<ToggleRow label="Rain" value={app.weatherEffects.rain} onChange={value => app.setWeatherEffect('rain', value)} />
				<ToggleRow label="Tremors" value={app.weatherEffects.tremors} onChange={value => app.setWeatherEffect('tremors', value)} />
				<ToggleRow label="Brightness changes" value={app.weatherEffects.brightness} onChange={value => app.setWeatherEffect('brightness', value)} />
				<ToggleRow label="Reverse icon order" detail="Move item icons to the opposite side." value={app.reverseItemLayout} onChange={app.setReverseItemLayout} />
				<ToggleRow label="Hide sprites" detail="Lock-In has its own display setting under Game modes." value={app.noSpritesMode} onChange={app.setNoSpritesMode} />
				<ToggleRow label="News bar" detail="Show short tips and reports as you progress." value={app.showNewsBar} onChange={app.setShowNewsBar} />
			</Card>
			</>}
			{group === "device" && <Card>
				<SectionTitle centered title="Game updates per second" detail="10 is recommended. This setting doesn’t change rewards." />
				<View style={styles.groups} accessibilityRole="radiogroup">
					{PROGRESS_UPDATE_FREQUENCIES.map(frequency => {
						const selected = app.progressUpdateFrequencyHz === frequency;
						return <CuePressable key={frequency} cue="select" accessibilityRole="radio"
							accessibilityState={{ checked: selected }} accessibilityLabel={`${frequency} updates per second`}
							style={[styles.frequency, selected && styles.activeGroup]} onPress={() => app.setProgressUpdateFrequency(frequency)}>
							<Text style={[styles.groupLabel, selected && styles.activeLabel]}>{frequency.toLocaleString()}</Text>
						</CuePressable>;
					})}
				</View>
				{app.progressUpdateFrequencyHz >= 100 && <Text style={[uiStyles.muted, styles.centerText]}>At high rates, the display updates once per frame.</Text>}
			</Card>}
			{group === "appearance" && <Card>
				<SectionTitle centered title="Resource panel" detail="Switch stats with the sliders beside your Energy balance." />
				<View style={styles.choices}>
					<Chip label="Across" selected={app.secondaryPanelLayout === 'horizontal'} onPress={() => app.setSecondaryPanelLayout('horizontal')} />
					<Chip label="Columns" selected={app.secondaryPanelLayout === 'vertical'} onPress={() => app.setSecondaryPanelLayout('vertical')} />
				</View>
			</Card>}
			{localTestingEnabled() && group === 'cheats' && <TemporaryCheats />}
			{group === "device" && <Card accent="crimson">
				<SectionTitle centered title="Reset all data" detail="Permanently erase your goals, game progress, records, saved account details and settings on this device." />
				<ActionButton tone="danger" label="Reset everything" onPress={() => confirmFullReset(app.resetEverything)} />
			</Card>}
		</>
	);
}

const RESET_WARNINGS = [
	['Reset all Dragon Focus data?', 'This removes progression, settings, goals, surveys, and statistics.'],
	['Second warning', 'There is no undo and no local recovery after this reset.'],
	['Third warning', 'Any unverified local Premium state and unharvested rewards will be erased.'],
	['Final warning', 'Permanently erase everything on this device now?'],
] as const;

const confirmFullReset = (reset: () => Promise<void>, step = 0) => {
	const warning = RESET_WARNINGS[step];
	confirmAction(warning[0], warning[1], [
		{ text: 'Cancel', style: 'cancel' },
		step === RESET_WARNINGS.length - 1 ? { text: 'Erase everything', style: 'destructive', onPress: () => void reset() } : { text: 'Continue', style: 'destructive', onPress: () => confirmFullReset(reset, step + 1) },
	]);
};
