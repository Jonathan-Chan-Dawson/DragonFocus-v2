import { InfoTip } from '@/components/ui/InfoTip';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { districtLevel, districts } from '@/features/earth/history';
import { GlobeArt } from '../EarthGlobe';
import { pillars } from './pillars';
import { useEarthHistory } from './useEarthHistory';
import { focusTime } from './week';

const { colors } = dragonTheme;

export function WorldHistory() {
	const history = useEarthHistory();
	const minimal = useMinimalArtwork();
	const [open, setOpen] = useState(false);
	const [hours, setHours] = useState<number>();
	const index = history.moments.findIndex(moment => moment.hours === hours);
	const moment = history.moments[index];
	const epoch = moment ?? history;
	const older = history.moments[(moment ? index : history.moments.length) - 1];
	const latest = history.moments.at(-1);
	const date = moment && new Date(moment.date + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
	return <View style={styles.wrap}>
		<CuePressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.row}>
			<ShellIcon name="earth" color={colors.gold} />
			<View style={styles.copy}>
				<Text style={styles.title}>Earth through time</Text>
				<Text style={styles.meta}>{latest ? 'Latest view saved at ' + latest.hours + (latest.hours === 1 ? ' hour' : ' hours') : 'First view saved at one hour of focus'}</Text>
			</View>
			<ShellIcon name={open ? 'up' : 'down'} color={colors.gold} size={16} />
		</CuePressable>
		{open && <>
			<View style={styles.row}>
				<CuePressable accessibilityLabel="Earlier Earth" accessibilityRole="button" disabled={!older} style={styles.nav} onPress={() => setHours(older.hours)}>
					<ShellIcon name="left" color={older ? colors.gold : colors.lineStrong} />
				</CuePressable>
				<View style={styles.center} accessibilityLiveRegion="polite">
					<Text style={styles.title}>{moment ? moment.hours + (moment.hours === 1 ? ' hour' : ' hours') : 'Present day'}</Text>
					<Text style={styles.meta}>{date || focusTime(history.seconds) + ' recorded'}</Text>
				</View>
				<CuePressable accessibilityLabel="Later Earth" accessibilityRole="button" disabled={!moment} style={styles.nav}
					onPress={() => setHours(history.moments[index + 1]?.hours)}>
					<ShellIcon name="right" color={moment ? colors.gold : colors.lineStrong} />
				</CuePressable>
			</View>
			{!minimal && <View style={styles.center}><GlobeArt size={180} epoch={epoch} count={epoch.sessions} /></View>}
			{pillars.map(({ id, name, icon, tint }) => {
				const seconds = epoch.byPillar[id];
				const level = districtLevel(seconds);
				return <View key={id} style={styles.row}>
					<InfoTip plain title={districts[id].name} summary={name + " focus time lights this district. Its level changes the map only."} effect={focusTime(seconds) + (level ? " · Level " + level : " · Unlit")} color={tint}><ShellIcon name={icon} size={18} color={level ? tint : colors.muted} /></InfoTip>
					<View style={styles.copy}>
						<Text style={styles.name}>{districts[id].name}</Text>
						<Text style={styles.meta}>{name}{level ? ' · ' + focusTime(seconds) : ''}</Text>
					</View>
					<Text style={[styles.meta, !!level && { color: tint }]}>{level ? 'Level ' + level : 'Unlit'}</Text>
				</View>;
			})}
			<Text style={styles.meta}>Each pillar lights a district. Views show the end of the session that passed each milestone. Only recorded time is included.</Text>
		</>}
	</View>;
}

const styles = StyleSheet.create({
	wrap: { backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, gap: 6 },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 },
	nav: { minHeight: 44, width: 44, alignItems: 'center', justifyContent: 'center' },
	copy: { flex: 1 },
	center: { alignItems: 'center', flexGrow: 1 },
	title: { fontFamily: appFonts.semibold, color: colors.ink, fontSize: 15 },
	name: { fontFamily: appFonts.medium, color: colors.ink, fontSize: 14 },
	meta: { fontFamily: appFonts.regular, color: colors.muted, fontSize: 12 },
});
