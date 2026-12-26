import { formatDecimal, type DecimalFormatStyle, type DecimalSource } from '@/utils/decimal';

export type NumberFormatStyle = DecimalFormatStyle;

export interface NumberFormatOptions {
	style: NumberFormatStyle;
	maximumFractionDigits?: number;
	abbreviateBelow?: number;
}

export const NUMBER_FORMAT_OPTIONS: { id: NumberFormatStyle; label: string; description: string }[] = [
	{ id: 'short', label: 'K, M, B, T', description: 'Compact suffixes for large values.' },
	{ id: 'expanded-short', label: '1,000 K', description: 'Keeps the previous suffix until the next thousand.' },
	{ id: 'long', label: 'Million, Billion, Trillion', description: 'Spelled-out large-number units.' },
	{ id: 'scientific', label: 'Scientific', description: 'Exponent notation for very large values.' },
];

export const formatGameNumber = (value: DecimalSource, options: NumberFormatOptions = { style: 'short' }) =>
	formatDecimal(value, options.maximumFractionDigits ?? 2, options.style, Math.max(1_000, options.abbreviateBelow ?? 1_000));

export const roundToDecimalPlaces = (value: number, places = 3) => {
	if (!Number.isFinite(value)) return 0;
	const factor = Math.pow(10, places);
	return Math.round(value * factor) / factor;
};

export const formatDecimalNumber = (value: number, maximumFractionDigits = 3) => {
	if (!Number.isFinite(value)) return '0';
	return new Intl.NumberFormat('en-US', {
		minimumFractionDigits: 0,
		maximumFractionDigits,
	}).format(value);
};

export const formatCoinNumber = (value: number, fixedCentsBelowThreshold = false) => {
	if (!Number.isFinite(value)) return '0';
	const absoluteValue = Math.abs(value);
	if (absoluteValue < 100_000) {
		return new Intl.NumberFormat('en-US', {
			minimumFractionDigits: fixedCentsBelowThreshold ? 2 : 0,
			maximumFractionDigits: 2,
		}).format(value);
	}
	return formatAbbreviatedNumber(value);
};

export const formatAbbreviatedNumber = (value: number, minimumThreshold = 100_000) =>
	Number.isFinite(value) ? formatDecimal(value, Math.abs(value) < minimumThreshold ? 0 : 2, 'short', minimumThreshold) : '0';

export const formatPopulationNumber = (value: number) => {
	if (!Number.isFinite(value)) return '0';
	if (Math.abs(value) >= 1_000_000_000_000) {
		return value.toExponential(2).replace('+', '');
	}
	return formatAbbreviatedNumber(value, 100_000_000_000_000);
};
