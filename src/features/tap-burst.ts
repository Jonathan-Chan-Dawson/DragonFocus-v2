import { decimal, type Decimal } from '@/utils/decimal';

export type TapTotal = { gain: Decimal; fury: Decimal };
const lifetime = 1100;

/** A single rolling readout regardless of input rate. Never discard a reward. */
export function createTapBurst(report: (value?: TapTotal) => void, pulse: () => void) {
	let total: TapTotal | undefined;
	let lastTap = -Infinity;
	let lastPulse = -Infinity;
	let dirty = false;
	let timer: ReturnType<typeof setTimeout> | undefined;
	function update() {
		timer = undefined;
		const now = Date.now();
		if (now - lastTap >= lifetime || now < lastTap) {
			total = undefined;
			dirty = false;
			report();
			return;
		}
		if (dirty) {
			dirty = false;
			report(total);
			if (now - lastPulse >= 300 || now < lastPulse) {
				lastPulse = now;
				pulse();
			}
		}
		timer = setTimeout(update, Math.min(100, lifetime - (now - lastTap)));
	}
	return {
		add(amount: string, fury = '0') {
			const now = Date.now();
			if (now - lastTap >= lifetime || now < lastTap) total = undefined;
			lastTap = now;
			total = { gain: decimal(total?.gain).plus(amount), fury: decimal(total?.fury).plus(fury) };
			dirty = true;
			if (timer === undefined) update();
		},
		dispose() {
			if (timer !== undefined) clearTimeout(timer);
			timer = undefined;
			total = undefined;
			lastPulse = -Infinity;
		},
	};
}
