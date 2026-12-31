import { ShellIcon, type ShellIconName } from '@/components/app-shell/ShellIcon';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CuePressable } from './CuePressable';

const { colors, radius, space } = dragonTheme;

type DialogProps = PropsWithChildren<{
	title: string;
	icon: ShellIconName;
	detail?: string;
	visible?: boolean;
	onClose: () => void;
	dismissOnBackdrop?: boolean;
	maxWidth?: number;
	footer?: ReactNode;
}>;

export function CenteredDialog({ title, icon, detail, visible = true, onClose, dismissOnBackdrop = true, maxWidth = 500, footer, children }: DialogProps) {
	const reduced = useReducedMotion();
	const insets = useSafeAreaInsets();
	if (!visible) return null;

	return <Modal transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={onClose}>
		<KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.scrim, {
			paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.md,
			paddingLeft: insets.left + space.md, paddingRight: insets.right + space.md,
		}]}>
			{dismissOnBackdrop && <Pressable accessible={false} testID="dialog-backdrop" style={StyleSheet.absoluteFill} onPress={onClose} />}
			<Animated.View accessibilityViewIsModal onAccessibilityEscape={onClose}
				entering={reduced ? undefined : FadeInDown.duration(220)} style={[styles.dialog, { maxWidth }]}>
				<View style={styles.header}>
					<View style={styles.icon}><ShellIcon name={icon} color={colors.gold} size={23} /></View>
					<View style={styles.heading}>
						<Text accessibilityRole="header" style={styles.title}>{title}</Text>
						{detail && <Text style={styles.detail}>{detail}</Text>}
					</View>
					<CuePressable accessibilityRole="button" accessibilityLabel={'Close ' + title} onPress={onClose}
						style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
						<ShellIcon name="close" color={colors.ink} size={20} />
					</CuePressable>
				</View>
				<ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
					{children}
				</ScrollView>
				{footer && <View style={styles.footer}>{footer}</View>}
			</Animated.View>
		</KeyboardAvoidingView>
	</Modal>;
}

const styles = StyleSheet.create({
	scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#07040CD6' },
	dialog: { width: '100%', maxHeight: '84%', flexShrink: 1, overflow: 'hidden', borderRadius: 24, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
	header: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, backgroundColor: colors.surfaceRaised, borderBottomWidth: 1, borderBottomColor: colors.lineStrong },
	heading: { flex: 1, minWidth: 0, gap: 3 },
	title: { fontFamily: appFonts.display, color: colors.ink, fontSize: 20 },
	detail: { fontFamily: appFonts.regular, color: colors.muted, fontSize: 12, lineHeight: 18 },
	icon: { width: 44, height: 44, borderRadius: radius.medium, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center' },
	close: { width: 44, height: 44, borderRadius: radius.medium, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
	pressed: { backgroundColor: colors.canvasRaised },
	scroll: { flexGrow: 0, flexShrink: 1 },
	body: { padding: space.md, gap: space.sm },
	footer: { padding: space.md, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.line },
});
