import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { StyleSheet, Text, View } from 'react-native';
import type { OPTIONS_TABS, OptionsTab } from './options-tabs';

const { colors } = dragonTheme;
export function SettingsMenu({ sections, select }: { sections: readonly (typeof OPTIONS_TABS)[number][]; select: (id: OptionsTab) => void }) {
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	return <>
		<View style={s.hero}>
			<Scenery dim />
			<View style={s.copy}>
				<Text style={s.caption}>YOUR DRAGON</Text>
				<Text style={s.title}>Make it yours</Text>
			</View>
			<DragonSprite stage={stage} size={90} />
		</View>
		{([['Preferences', sections.slice(0, 4)], ['Game & help', sections.slice(4)]] as const).map(([title, rows]) =>
			<View key={title} style={{ gap: 8 }}>
				<Text style={s.caption}>{title.toUpperCase()}</Text>
				<View style={s.list}>{rows.map(({ id, icon, label, hint }, i) =>
					<CuePressable key={id} accessibilityRole="button" onPress={() => select(id)} style={({ pressed }) => [s.row, i > 0 && s.line, pressed && s.active]}>
						<View style={s.icon}><ShellIcon name={icon} color={colors.gold} size={19} /></View>
						<View style={s.copy}><Text style={s.name}>{label}</Text><Text style={s.hint}>{hint}</Text></View>
						<ShellIcon name="right" size={15} color={colors.muted} />
					</CuePressable>)}</View>
			</View>)}
	</>;
}
const s = StyleSheet.create({
	hero: { backgroundColor: colors.surface, overflow: 'hidden', borderRadius: 20, minHeight: 112, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
	title: { color: colors.ink, fontFamily: appFonts.bold, fontSize: 24 },
	caption: { fontSize: 11, letterSpacing: 1.4, color: colors.gold, fontFamily: appFonts.semibold, marginLeft: 2 },
	list: { backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
	row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
	icon: { width: 38, height: 38, backgroundColor: colors.goldSoft, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
	copy: { flex: 1, gap: 3 },
	name: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 15 },
	hint: { color: colors.muted, fontFamily: appFonts.regular, fontSize: 12, lineHeight: 17 },
	line: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
	active: { backgroundColor: colors.surfaceRaised },
});
