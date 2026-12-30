import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { CuePressable } from './CuePressable';

const { colors } = dragonTheme;

type InfoTipProps = {
	title: string;
	summary: string;
	/** Defer expensive previews until the player asks for them. */
	effect?: string | (() => string);
	details?: string;
	color?: string;
	children?: ReactNode;
	plain?: boolean;
};

export function InfoTip({ title, summary, effect, details, color = colors.gold, children, plain }: InfoTipProps) {
	const [open, setOpen] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const close = () => {
		setOpen(false);
		setExpanded(false);
	};
	return <>
		<CuePressable accessibilityRole="button" accessibilityLabel={`About ${title}`} accessibilityState={{ expanded: open }}
			hitSlop={6} onPress={event => { event.stopPropagation(); setOpen(true); }}
			style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}>
			{plain && children ? children : children ? <>
				{children}
				<View style={styles.badge}><ShellIcon name="info" color={color} size={16} /></View>
			</> : <ShellIcon name="info" color={color} size={20} />}
		</CuePressable>
		{open && <Modal transparent animationType="fade" onRequestClose={close}>
			<ScrollView contentContainerStyle={styles.scrim} keyboardShouldPersistTaps="handled">
				<Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
				<View accessibilityViewIsModal onAccessibilityEscape={close} style={styles.panel}>
					<View style={styles.row}>
						<Text accessibilityRole="header" style={[styles.title, { color }]}>{title}</Text>
						<CuePressable accessibilityRole="button" accessibilityLabel="Close" onPress={close}
							style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
							<ShellIcon name="close" size={20} color={colors.ink} />
						</CuePressable>
					</View>
					<Text style={styles.summary}>{summary}</Text>
					{!!effect && <Text style={styles.effect}>{typeof effect === 'function' ? effect() : effect}</Text>}
					{!!details && <View>
						<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
							style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
							<Text style={[styles.link, { color }]}>{expanded ? 'Less detail' : 'More detail'}</Text>
							<ShellIcon name={expanded ? 'up' : 'down'} color={color} size={16} />
						</CuePressable>
						{expanded && <Text style={styles.details}>{details}</Text>}
					</View>}
				</View>
			</ScrollView>
		</Modal>}
	</>;
}

const styles = StyleSheet.create({
	trigger: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
	badge: { position: 'absolute', top: -4, right: -4, padding: 2, borderRadius: 10, backgroundColor: colors.canvas },
	pressed: { opacity: 0.65 },
	scrim: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#080510C9' },
	panel: { width: '100%', maxWidth: 390, padding: 18, gap: 10, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineStrong },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 },
	title: { flex: 1, fontFamily: appFonts.bold, fontSize: 19 },
	close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderRadius: 22 },
	summary: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 23 },
	effect: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14, lineHeight: 22, backgroundColor: colors.canvasRaised, borderRadius: 12, padding: 12 },
	link: { fontFamily: appFonts.semibold, fontSize: 14 },
	details: { fontFamily: appFonts.regular, fontSize: 14, lineHeight: 22, color: colors.muted },
});
