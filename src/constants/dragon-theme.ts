import { Platform } from 'react-native';

export const dragonTheme = {
	colors: {
		ink: '#F8F3E8',
		muted: '#C9C1CE',
		canvas: '#15121D',
		canvasRaised: '#191622',
		surface: '#221F2C',
		surfaceRaised: '#312C3B',
		line: '#423A4A',
		lineStrong: '#625264',
		apricot: '#FFBF89',
		onApricot: '#321C24',
		paper: '#F5EFDE',
		paperInk: '#243C34',
		paperMuted: '#54685D',
		paperLine: '#D5D4C3',
		crimson: '#AE354B',
		crimsonBright: '#F06A62',
		crimsonSoft: '#3A171F',
		gold: '#FFD296',
		goldSoft: '#3E3027',
		violet: '#A985E8',
		green: '#61C69D',
		blue: '#66A7E8',
		danger: '#E45C66',
	},
	radius: { small: 10, medium: 14, large: 19, pill: 999 },
	space: { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, xxl: 32 },
} as const;

export const appFonts = {
	display: Platform.select({ ios: 'Georgia', web: 'Georgia, serif', default: 'serif' }),
	regular: 'Poppins-Regular',
	medium: 'Poppins-Medium',
	semibold: 'Poppins-SemiBold',
	bold: 'Poppins-Bold',
	black: 'Poppins-Black',
	mono: 'SpaceMono',
} as const;
