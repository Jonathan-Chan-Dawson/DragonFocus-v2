import type { ProductionItem } from '@/types/production.types';

// Producers have independent unlocks. A missed survey must not hide the next discovery.
export function producerDiscovery<T extends Pick<ProductionItem, 'id'>>(
	items: readonly T[], available: (id: string) => boolean, known: (id: string) => boolean,
) {
	let lastSeen = -1;
	for (let index = items.length - 1; index >= 0; index--) {
		const id = items[index].id;
		if (available(id) || known(id)) {
			lastSeen = index;
			break;
		}
	}
	return { visible: items.slice(0, lastSeen + 1), next: items[lastSeen + 1] };
}
