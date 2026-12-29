import { formatDecimal } from '@/utils/decimal';

export function formatFury(value: number) {
	if (value > 0 && value < 0.001) return '<0.001';
	return formatDecimal(value, value < 1 ? 3 : 1);
}
