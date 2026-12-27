import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { confirmAction } from '@/components/ui/confirmAction';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { WORLD_CONSTANTS } from '@/constants/world.constants';
import { milestoneForEnergy } from '@/data/world-data/milestones';
import { useProductionStore } from '@/store/store-production/_useProductionStore';
import type { WorldOptionsStoreState } from '@/store/store-world/createWorldOptionsSlice';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import type { GameMode } from '@/types/world.types';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { hardPlusRule, losses, modeLabels, modeTimerOptions, nuclearRule, requestDragonDeath, requestModeChange } from './mode-actions';
import { styles as optionsStyles } from './options.styles';
import { ToggleRow } from './SettingsControls';

const { colors, space, radius } = dragonTheme;
const rules = WORLD_CONSTANTS.gameModes;
const modes = {
	easy: { icon: 'leaf', color: colors.green, detail: 'Base Heart, harvest XP and Fury.' },
	medium: { icon: 'scales', color: colors.gold, detail: 'Double Heart, harvest XP and Fury.' },
	invincible: { icon: 'shield', color: colors.blue, detail: 'Half Heart and harvest XP. Fury pauses.' },
	hard: { icon: 'fire', color: colors.crimsonBright, detail: 'Both daily surveys required. Shards can’t reduce Fury.' },
	'hard-plus': { icon: 'crown', color: colors.crimsonBright, detail: 'Hard rules for this dragon’s life. Only Lock-In is available as a break.' },
	'lock-in': { icon: 'hourglass', color: colors.violet, detail: 'Production, population and Fury pause. Harvest completed goals after you leave.' },
} satisfies Record<GameMode, { icon: ShellIconName; color: string; detail: string }>;

export function GameModeSettings() {
	const { width, fontScale } = useWindowDimensions();
	const compact = width < 370 * fontScale;
	const world = useWorldStore(state => state.optionsStore);
	const alive = useWorldStore(state => state.resourceStore.dragon.isAlive);
	const unlocked = useProductionStore(state => state.unlockState.milestone);
	const earned = useWorldStore(state => milestoneForEnergy(state.resourceStore.totalAllTime.energy));
	const milestone = Math.max(unlocked, earned);
	const committed = alive && world.lastNonLockInMode === 'hard-plus';
	const nuclear = world.gameModeTimerNuclear;
	const lockIn = world.gameMode === 'lock-in';
	const current = lockIn && nuclear ? 'Lock-In+' : modeLabels[world.gameMode];

	return (
		<>
			<Card>
				<SectionTitle title={`${current} is active`} detail="Multipliers apply to the Crimson Heart and harvest XP. They also affect Fury gain and cap unless Fury is paused." />
				{committed && <Text style={styles.notice}>{hardPlusRule}</Text>}
				{!alive && <Text style={styles.notice}>Revive your dragon to change modes or start a timer.</Text>}
				{world.gameModeEndsAt && (
					<View style={styles.timer}>
						<View style={uiStyles.row}>
							<ShellIcon name={nuclear ? 'lock' : 'timer'} size={18} color={colors.gold} />
							<Text style={styles.timerTitle}>{nuclear ? 'Nuclear' : 'Standard'} timer</Text>
						</View>
						<Text style={uiStyles.body}>Ends {new Date(world.gameModeEndsAt).toLocaleString()}. You’ll {world.gameMode === world.gameModeReturnMode ? 'stay in' : 'return to'} {modeLabels[world.gameModeReturnMode]}.</Text>
						<Text style={uiStyles.muted}>{nuclear ? nuclearRule : 'Changing modes cancels this timer. Stopping it keeps your current mode.'}</Text>
						{!nuclear && <ActionButton compact tone="quiet" label="Stop timer" onPress={world.stopGameModeTimer} />}
					</View>
				)}
				<View accessibilityRole="radiogroup" accessibilityLabel="Game modes">
					{(Object.keys(modes) as GameMode[]).map(id => {
						const mode = modes[id];
						const selected = id === world.gameMode;
						const unlock = rules.milestone[id];
						const locked = !alive || nuclear || milestone < unlock || (committed && id !== 'hard-plus' && id !== 'lock-in');
						const label = selected ? current : modeLabels[id];
						const multiplier = rules.harvestMultiplier[id];
						const detail = id === 'lock-in' && !selected ? `${mode.detail} Add a Nuclear timer for Lock-In+.` : mode.detail;
						return (
							<CuePressable key={id} cue="select" accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: locked && !selected }}
								accessibilityLabel={`${label}, ${multiplier} times. ${detail}${milestone < unlock ? ` Unlocks at milestone ${unlock}.` : ''}`}
								disabled={locked || selected} onPress={() => requestModeChange(world, id, confirmAction)}
								style={({ pressed }) => [styles.row, selected && styles.active, pressed && styles.pressed]}>
								<View style={uiStyles.row}>
									<ShellIcon name={mode.icon} color={locked && !selected ? colors.muted : mode.color} size={22} />
									<View style={[uiStyles.wrap, styles.copy]}>
										<Text style={[styles.label, locked && !selected && styles.muted, selected && styles.gold]}>{label}</Text>
										<Text style={[styles.multiplier, { color: locked && !selected ? colors.muted : mode.color }]}>×{multiplier}</Text>
									</View>
									{selected ? <ShellIcon name="check" color={colors.gold} /> : locked ? (
										<View style={styles.lock}>
											<ShellIcon name="lock" size={15} color={colors.muted} />
											{milestone < unlock && <Text style={styles.unlock}>M{unlock}</Text>}
										</View>
									) : <ShellIcon name="right" color={colors.muted} size={16} />}
								</View>
								<Text style={[uiStyles.muted, !compact && styles.indent]}>{detail}</Text>
							</CuePressable>
						);
					})}
				</View>
				{lockIn && <>
					<Text style={uiStyles.muted}>Rewards stay hidden. The Lair and harvesting are unavailable until you leave Lock-In.</Text>
					<ToggleRow label="Minimal Lock-In" detail="Hide character art during Lock-In. Turn this off to see sprites." value={world.lockInMinimalist} onChange={world.setLockInMinimalist} />
				</>}
			</Card>
			{alive && !world.gameModeEndsAt && (milestone >= rules.milestone.medium
				? <ModeTimer key={world.gameMode} world={world} />
				: <Text style={uiStyles.muted}>Mode timers unlock at milestone {rules.milestone.medium}.</Text>)}
			{alive && (committed || nuclear) && (
				<Card accent="crimson">
					<SectionTitle title="End the dragon’s life" detail={losses} />
					<ActionButton tone="danger" label="Kill dragon" onPress={() => requestDragonDeath(world, confirmAction)} />
				</Card>
			)}
		</>
	);
}

function ModeTimer({ world }: { world: WorldOptionsStoreState }) {
	const [duration, setDuration] = useState('1');
	const [nuclear, setNuclear] = useState(false);
	const { valid, limit, expiry, button, start } = modeTimerOptions(world, duration, nuclear);
	return (
		<Card>
			<SectionTitle title="Optional timer" detail={expiry} />
			<View style={styles.duration}>
				<Text style={styles.copyLabel}>Duration in days</Text>
				<TextInput accessibilityLabel="Duration in days" keyboardType="decimal-pad" returnKeyType="done" selectTextOnFocus
					value={duration} onChangeText={setDuration} style={[optionsStyles.input, styles.days]} />
			</View>
			{!valid && <Text accessibilityRole="alert" style={styles.notice}>Enter more than 0 and up to {limit} days. Use 0.5 for half a day.</Text>}
			<ToggleRow label={world.gameMode === 'lock-in' ? 'Lock-In+ · Nuclear timer' : 'Nuclear timer'} detail={nuclear ? `Up to 7 days. ${nuclearRule}` : 'Lock the current mode for up to 7 days.'} value={nuclear} onChange={setNuclear} />
			<ActionButton label={button} tone={nuclear ? 'danger' : 'primary'} disabled={!valid} onPress={() => start(confirmAction)} />
		</Card>
	);
}

const styles = StyleSheet.create({
	row: { minHeight: 60, gap: space.xs, paddingHorizontal: space.sm, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: colors.line },
	active: { backgroundColor: colors.goldSoft, borderRadius: radius.small, borderTopColor: colors.goldSoft },
	pressed: { backgroundColor: colors.surfaceRaised },
	copy: { flex: 1, rowGap: 0 },
	indent: { paddingLeft: 22 + space.sm },
	label: { flexShrink: 1, color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14 },
	gold: { color: colors.gold },
	muted: { color: colors.muted },
	multiplier: { flexShrink: 1, fontFamily: appFonts.mono, fontSize: 14 },
	lock: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
	unlock: { fontFamily: appFonts.medium, color: colors.muted, fontSize: 11 },
	notice: { color: colors.gold, fontFamily: appFonts.medium, fontSize: 12, lineHeight: 18 },
	timer: { gap: space.sm, padding: space.md, borderRadius: radius.small, backgroundColor: colors.canvas },
	timerTitle: { flex: 1, fontFamily: appFonts.semibold, color: colors.gold, fontSize: 14 },
	duration: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
	copyLabel: { flexGrow: 1, maxWidth: '100%', color: colors.ink, fontFamily: appFonts.medium, fontSize: 13 },
	days: { flex: 0, width: 96, textAlign: 'center' },
});
