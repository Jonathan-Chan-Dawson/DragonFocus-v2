type Destination = { id: string; unlockMilestone?: number };

/** Tease one reachable discovery. A tie uses the designer's navigation order. */
export function visibleDestinations<T extends Destination>(destinations: readonly T[], milestone: number) {
	const unlocked: T[] = [];
	let next: T | undefined;
	for (const entry of destinations) {
		const required = entry.unlockMilestone ?? 0;
		if (required <= milestone) unlocked.push(entry);
		else if (!next || required < (next.unlockMilestone ?? Infinity)) next = entry;
	}
	return next ? [...unlocked, next] : unlocked;
}
