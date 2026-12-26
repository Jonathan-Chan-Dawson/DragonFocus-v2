import { Image } from 'expo-image';
import { memo } from 'react';
import { Text } from 'react-native';

const icons = {
	heart: ['♡', 'M12 21 3.5 12.5C-1 7.5 5 0 10 5l2 2 2-2c5-5 11 2.5 6.5 7.5Z'],
	pause: ['Ⅱ', 'M6 4h4v16H6zM14 4h4v16h-4z'],
	play: ['▶', 'M6 3l14 9-14 9z'],
	timer: ['◷', 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 9v4l3 2M10 2h4'],
	minimal: ['⛶', 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6'],
	menu: ['☰', 'M3 5h18M3 12h11m4 0h3M3 19h18'],
	earth: ['◎', 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0ZM12 2Q3 12 12 22Q21 12 12 2ZM2 12h20M5 5q7 4 14 0M5 19q7-4 14 0'],
	lair: ['♜', 'M2 21h20M4 21V10L2 8V3h4v3h4V3h4v3h4V3h4v5l-2 2v11M4 10h16M9 21v-4a3 3 0 0 1 6 0v4'],
	scrolls: ['▤', 'M5 3h14a3 3 0 0 1 3 3v2h-5M5 3a3 3 0 0 1 3 3v12a3 3 0 0 1-6 0v-2h6M5 21h10a3 3 0 0 0 3-3V6q0-3 2-3M11 8h4m-4 4h4m-4 4h2'],
	settings: ['⚙', 'M10 2h4l.6 2.6 2.4 1.3 2.5-.8 2 3.5-2 2v2.8l2 2-2 3.5-2.5-.8-2.4 1.3L14 22h-4l-.6-2.6L7 18.1l-2.5.8-2-3.5 2-2v-2.8l-2-2 2-3.5 2.5.8 2.4-1.3ZM8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0'],
	lock: ['▣', 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3'],
	right: ['›', 'M9 5l7 7-7 7'],
	left: ['‹', 'M15 5l-7 7 7 7'],
	down: ['⌄', 'M5 9l7 7 7-7'],
	up: ['⌃', 'M5 15l7-7 7 7'],
	close: ['×', 'M5 5l14 14M19 5 5 19'],
	speaker: ['🔊', 'M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14'],
	muted: ['🔇', 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6'],
	shard: ['◆', 'M12 2l8 8-8 12-8-12ZM4 10h16M12 2l-3 8 3 12 3-12Z'],
	energy: ['ϟ', 'M14 2 4 14h7l-1 8 10-13h-7Z'],
	sliders: ['☷', 'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Z'],
} as const;

export type ShellIconName = keyof typeof icons;

export const ShellIcon = memo(function ShellIcon({ name, color, size = 20 }: { name: ShellIconName; color: string; size?: number }) {
	const [symbol, path] = icons[name];
	if (typeof btoa !== 'function') {
		return <Text accessible={false} style={{ fontSize: size, color }}>{symbol}</Text>;
	}
	const fill = name === 'energy' || name === 'play' || name === 'pause' ? color : 'none';
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path fill="${fill}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>`;
	return <Image accessible={false} source={{ uri: 'data:image/svg+xml;base64,' + btoa(svg) }} style={{ width: size, height: size }} />;
});
