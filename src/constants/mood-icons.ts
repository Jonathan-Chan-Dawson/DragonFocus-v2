import type { ShellIconName } from '@/components/app-shell/ShellIcon';

export const moodIcons = ['spark','sun','moon','leaf','cloud','rain','haze','wind','waves','heart','fire','star','energy','anomaly','gem','shield','earth','crown'] as const satisfies readonly ShellIconName[];
export type MoodIcon = typeof moodIcons[number];
const defaults: Record<string, MoodIcon> = {
	great: 'spark', good: 'sun', okay: 'leaf', tired: 'moon', down: 'cloud', sad: 'rain', meh: 'haze', angry: 'fire',
	excited: 'energy', surprised: 'star', shocked: 'energy', enraged: 'fire', disgusted: 'wind',
	fulfilled: 'heart', calm: 'waves', content: 'sun', uneasy: 'cloud', confused: 'wind', anxious: 'anomaly',
	serene: 'leaf', sleepy: 'moon', bored: 'haze', drained: 'cloud', despair: 'rain',
};
export function moodIcon(value: string, choices: Record<string, MoodIcon>): MoodIcon {
	const icon = choices[value] ?? defaults[value.toLowerCase()];
	return moodIcons.includes(icon) ? icon : 'heart';
}
export const quickMoods = (emotions: string[], pins: string[]) => {
	const preferred = ['great','good','okay','tired','meh','down','sad'].flatMap(name => emotions.filter(item => item.toLowerCase() === name));
	return [...new Set([...pins.filter(name => emotions.includes(name)), ...preferred, ...emotions])].slice(0, 5);
};
