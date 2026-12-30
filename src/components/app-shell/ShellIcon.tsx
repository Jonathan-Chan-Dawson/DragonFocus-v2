import { fromByteArray } from 'base64-js';
import { Image } from 'expo-image';
import { memo } from 'react';

const icons = {
	grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
	trident: 'M12 22V2l-2 3m2-3 2 3M4 7l1 7q7 4 14 0l1-7M2 10l2-3 3 2m10 0 3-2 2 3',
	temple: 'M2 9 12 3l10 6ZM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
	hourglass: 'M5 3h14M5 21h14M7 3v4l10 10v4M17 3v4L7 17v4M9 7h6',
	forge: 'M2 9h20l-6 5h-2v3l4 3H6l4-3v-3H7ZM8 6h12',
	scales: 'M12 3v18M8 21h8M4 7l16-2M5 7l-3 7h6Zm14-1-3 7h6Z',
	book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
	shield: 'M12 2q4 3 9 3c0 9-3 14-9 17C6 19 3 14 3 5q5 0 9-3ZM12 7v9M8 11h8',
	bow: 'M3 5Q19 5 19 21ZM4 20 21 3M15 4l6-1-1 6',
	gem: 'M2 9l5-6h10l5 6-10 12ZM2 9h20M12 21 8 9l4-6 4 6Z',
	tap: 'M8 10V6a2 2 0 0 1 4 0v6l4-1 5 3-2 8H9l-6-7q-1-3 2-2l3 2ZM4 8a6 6 0 1 1 12 0',

	heart: 'M12 21 3.5 12.5C-1 7.5 5 0 10 5l2 2 2-2c5-5 11 2.5 6.5 7.5Z',
	pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
	play: 'M6 3l14 9-14 9z',
	timer: 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 9v4l3 2M10 2h4',
	minimal: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
	menu: 'M3 5h18M3 12h11m4 0h3M3 19h18',
	earth: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0ZM12 2Q3 12 12 22Q21 12 12 2ZM2 12h20M5 5q7 4 14 0M5 19q7-4 14 0',
	lair: 'M2 21h20M4 21V10L2 8V3h4v3h4V3h4v3h4V3h4v5l-2 2v11M4 10h16M9 21v-4a3 3 0 0 1 6 0v4',
	scrolls: 'M5 3h14a3 3 0 0 1 3 3v2h-5M5 3a3 3 0 0 1 3 3v12a3 3 0 0 1-6 0v-2h6M5 21h10a3 3 0 0 0 3-3V6q0-3 2-3M11 8h4m-4 4h4m-4 4h2',
	settings: 'M10 2h4l.6 2.6 2.4 1.3 2.5-.8 2 3.5-2 2v2.8l2 2-2 3.5-2.5-.8-2.4 1.3L14 22h-4l-.6-2.6L7 18.1l-2.5.8-2-3.5 2-2v-2.8l-2-2 2-3.5 2.5.8 2.4-1.3ZM8.5 12a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
	lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
	right: 'M9 5l7 7-7 7',
	left: 'M15 5l-7 7 7 7',
	down: 'M5 9l7 7 7-7',
	up: 'M5 15l7-7 7 7',
	close: 'M5 5l14 14M19 5 5 19',
	speaker: 'M3 9h4l5-5v16l-5-5H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
	muted: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
	shard: 'M12 2l8 8-8 12-8-12ZM4 10h16M12 2l-3 8 3 12 3-12Z',
	energy: 'M14 2 4 14h7l-1 8 10-13h-7Z',
	sliders: 'M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Z',
	fire: 'M11 2c1 6-6 7-6 13a7 7 0 0 0 14 0q0-4-3-7v4c-1-5-2-8-5-10Zm1 12c-1 2-3 3-3 5a3 3 0 1 0 6 0c0-2-2-3-3-5Z',
	backpack: 'M9 5a3 3 0 0 1 6 0M4 19v-7a8 7 0 0 1 16 0v7q0 3-3 3H7q-3 0-3-3Zm4 3v-6q0-2 2-2h4q2 0 2 2v6M10 9h4',
	warning: 'M10.5 4a1.7 1.7 0 0 1 3 0l8 14a1.7 1.7 0 0 1-1.5 2.5H4A1.7 1.7 0 0 1 2.5 18ZM12 9v4m0 3v.25',
	check: 'M4 12l5 5L20 6',
	pin: 'M14 3l7 7-3 1-4 4v4l-9-9h4l4-4ZM9.5 14.5 3 21',
	add: 'M4 12h16M12 4v16',
	more: 'M5 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 1 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 1 1 0-2',
	trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
	edit: 'M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1ZM14 5l5 5',
	tasks: 'M9 5H5v16h14V5h-4M9 3h6v4H9ZM8.5 14l2.5 2.5 5-5',
	spark: 'M12 2q1 9 10 10-9 1-10 10-1-9-10-10Q11 11 12 2Z',
	people: 'M9 4a4 4 0 1 0 0 8 4 4 0 1 0 0-8ZM2 20v-1a7 5 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3q4 1 4 5',
	growth: 'M2 18l7-7 4 4 9-9m-7 0h7v7',
	skull: 'M7 17a8 8 0 1 1 10 0v4H7Zm3 1v3m4-3v3M8 11a1 1 0 1 0 2 0 1 1 0 1 0-2 0Zm6 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z',
	info: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0ZM12 7v.3m-1 4h1v5h1',
	loop: 'M4 5v5h5M4 10a8.5 8.5 0 1 1 1 7',
	trophy: 'M6 3h12v6a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v4m-4 2h8',
	darkEnergy: 'M12 2 3 12l9 10 9-10ZM13 8l-4 5h6l-4 4',
	plasma: 'M12 2Q5 10 5 15a7 7 0 0 0 14 0q0-5-7-13Zm0 10a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z',
	darkPlasma: 'M11 2Q4 10 4 15a7 7 0 0 0 14 0q0-5-7-13ZM8 15q0 3 3 3M19 3v5M16.5 5.5h5',
	anomaly: 'M2 13h5l3-9 4 16 3-10 2 3h3',
	chaosEnergy: 'M12 2l2 6 6-4-4 6 6 2-6 2 4 6-6-4-2 6-2-6-6 4 4-6-6-2 6-2-4-6 6 4Z',
	quarks: 'M5 5a10 4 45 1 0 14 14A10 4 45 1 0 5 5Zm0 14A10 4-45 1 0 19 5 10 4-45 1 0 5 19Zm7-7v.1',
	comet: 'M21 8l-6 10a6.5 6.5 0 1 1-9-9l10-6M12 12l9-9M6.5 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
	infinity: 'M12 12C8 5 2 6 2 12s6 7 10 0 10-6 10 0-6 7-10 0Z',
	crown: 'M5 17 2 6l6 4 4-7 4 7 6-4-3 11ZM6 21h12',
	star: 'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
	sun: 'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
	moon: 'M10 3A9 9 0 1 0 21 14 9 9 0 0 1 10 3ZM18 3v5m-2.5-2.5h5',
	leaf: 'M6 18C0 10 8 5 20 3c0 12-4 20-14 15Zm-3 3 11-11',
	waves: 'M2 7q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 17q2-3 5 0t5 0 5 0 5 0',
	cloud: 'M7 18a5 5 0 1 1 .5-10A6 6 0 0 1 19 10a4 4 0 0 1-1 8Z',
	rain: 'M6 15a4 4 0 1 1 1-8 6 6 0 0 1 11 0 4 4 0 0 1 0 8M10 14l-2 5m7-3-2 5',
	wind: 'M3 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a2.5 2.5 0 1 1-2.5 2.5',
	haze: 'M4 7h11M2 12h8m4 0h8M8 17h11',
} as const;

export type ShellIconName = keyof typeof icons;

export const ShellIcon = memo(function ShellIcon({ name, color, size = 20 }: { name: ShellIconName; color: string; size?: number }) {
	const path = icons[name];
	const fill = name === 'energy' || name === 'play' || name === 'pause' ? color : 'none';
	const dimension = Math.max(96, Math.ceil(size * 3));
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dimension}" height="${dimension}" viewBox="0 0 24 24"><path fill="${fill}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="${path}"/></svg>`;
	// The icon markup is ASCII, so native and web can share the same encoder without btoa.
	const uri = 'data:image/svg+xml;base64,' + fromByteArray(Uint8Array.from(svg, char => char.charCodeAt(0)));
	return <Image accessible={false} source={{ uri }} style={{ width: size, height: size }} />;
});
