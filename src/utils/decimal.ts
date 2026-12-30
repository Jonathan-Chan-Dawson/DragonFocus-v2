import Decimal from 'break_infinity.js';

export { Decimal };

export type DecimalSource = Decimal | number | string;

export const decimal = (value: DecimalSource = 0): Decimal => (value instanceof Decimal ? value : new Decimal(value));

export const decimalZero = () => new Decimal(0);

export const decimalMax = (left: DecimalSource, right: DecimalSource) => Decimal.max(decimal(left), decimal(right));

export const decimalMin = (left: DecimalSource, right: DecimalSource) => Decimal.min(decimal(left), decimal(right));

export const serializeDecimal = (value: DecimalSource) => decimal(value).toString();

export const deserializeDecimal = (value: unknown, fallback: DecimalSource = 0) => {
	if (value instanceof Decimal || typeof value === 'number' || typeof value === 'string') {
		return decimal(value);
	}

	return decimal(fallback);
};

export type DecimalFormatStyle = 'short' | 'expanded-short' | 'long' | 'scientific';
let defaultDecimalFormat: DecimalFormatStyle = 'short';
export const setDefaultDecimalFormat = (style: DecimalFormatStyle) => {
	defaultDecimalFormat = style;
};

const shortUnits = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
const longUnits = ['', 'Thousand', 'Million', 'Billion', 'Trillion', 'Quadrillion', 'Quintillion', 'Sextillion', 'Septillion', 'Octillion', 'Nonillion', 'Decillion'];

// At most 21 precisions. Reuse the locale formatter across live labels and rows.
const formatters: Intl.NumberFormat[] = [];
export const formatDecimal = (value: DecimalSource, digits = 2, style: DecimalFormatStyle = defaultDecimalFormat, threshold = 1_000) => {
	const amount = decimal(value);
	if (amount.eq(0)) return '0';
	const places = Math.min(20, Math.max(0, Math.floor(digits)));
	const absolute = amount.abs();
	const scientific = () => {
		const coefficient = Number(amount.mantissa.toFixed(places));
		return Math.abs(coefficient) === 10 ? `${Math.sign(coefficient)}e${amount.exponent + 1}` : `${coefficient}e${amount.exponent}`;
	};
	// A small remaining cost must never be presented as zero.
	if (style === 'scientific' || absolute.exponent < -places) return scientific();
	const naturalIndex = Math.floor(absolute.exponent / 3);
	let index = absolute.lt(threshold) ? 0 : style === 'expanded-short' ? Math.max(1, naturalIndex - 1) : naturalIndex;
	if (index >= shortUnits.length) return scientific();
	const formatter = formatters[places] ??= new Intl.NumberFormat('en-US', { maximumFractionDigits: places });
	const render = (unit: number) => formatter.format(amount.div(decimal(10).pow(unit * 3)).toNumber());
	let label = render(index);
	// Promote rounded boundaries (999.999K → 1M) using the same rounding as the label.
	const boundary = style === 'expanded-short' && index > 0 ? '1,000,000' : '1,000';
	if (label.replace('-', '') === boundary && (index > 0 || threshold <= 1_000)) {
		if (++index >= shortUnits.length) return scientific();
		label = render(index);
	}
	if (!index) return label;
	return style === 'long' ? `${label} ${longUnits[index]}` : `${label}${style === 'expanded-short' ? ' ' : ''}${shortUnits[index]}`;
};
