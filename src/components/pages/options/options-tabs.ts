import type { ShellIconName } from '@/components/app-shell/ShellIcon';

export const OPTIONS_TABS = [
	{ id: 'appearance', icon: 'sun', label: 'Appearance', hint: 'Scenery, dragon, weather and resource panel' },
	{ id: 'audio', icon: 'speaker', label: 'Sound & alerts', hint: 'Music, effects and timer chimes' },
	{ id: 'surveys', icon: 'check', label: 'Daily surveys', hint: 'Questions, categories and quotes' },
	{ id: 'moods', icon: 'heart', label: 'Mood palette', hint: 'Choose icons and pin five quick feelings' },
	{ id: 'modes', icon: 'shield', label: 'Game modes', hint: 'Difficulty, commitments and Lock-In' },
	{ id: 'device', icon: 'settings', label: 'Device & data', hint: 'Update frequency and reset options' },
	{ id: 'tutorial', icon: 'book', label: 'Field guide', hint: 'Find a lesson or look up an item' },
	{ id: 'developer', icon: 'forge', label: 'Developer tools', hint: 'Time controls and balance experiments' },
] as const satisfies readonly { id: string; icon: ShellIconName; label: string; hint: string }[];
export type OptionsTab = typeof OPTIONS_TABS[number]['id'];
