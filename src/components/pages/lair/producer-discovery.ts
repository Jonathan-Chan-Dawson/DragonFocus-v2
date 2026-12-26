import type { ProductionItem } from '@/types/production.types';

// Producers have independent unlocks. A missed survey must not hide the next discovery.
export function producerDiscovery<T extends Pick<ProductionItem, 'id'>>(
	items: readonly T[], available: (id: string) => boolean, known: (id: string) => boolean,
) {
	const active: T[] = [];
	const locked: T[] = [];
	let lastSeen = -1;
	items.forEach((item, index) => {
		const open = available(item.id);
		if (open || known(item.id)) lastSeen = index;
		(open ? active : locked).push(item);
	});
	const next = items[lastSeen + 1];
	const earlier = locked.slice(0, lastSeen + 1 - active.length);
	return { active, earlier, next };
}
