import { useState, type ReactNode } from 'react';
import { CenteredDialog } from './CenteredDialog';
import { StyleSheet, Text, View } from 'react-native';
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
		{open && <CenteredDialog title={title} icon="info" maxWidth={390} onClose={close}>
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
		</CenteredDialog>}
	</>;
}

const styles = StyleSheet.create({
	trigger: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
	badge: { position: 'absolute', top: -4, right: -4, padding: 2, borderRadius: 10, backgroundColor: colors.canvas },
	pressed: { opacity: 0.65 },
	row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 8 },
	summary: { color: colors.ink, fontFamily: appFonts.regular, fontSize: 15, lineHeight: 23 },
	effect: { color: colors.ink, fontFamily: appFonts.semibold, fontSize: 14, lineHeight: 22, backgroundColor: colors.canvasRaised, borderRadius: 12, padding: 12 },
	link: { fontFamily: appFonts.semibold, fontSize: 14 },
	details: { fontFamily: appFonts.regular, fontSize: 14, lineHeight: 22, color: colors.muted },
});
