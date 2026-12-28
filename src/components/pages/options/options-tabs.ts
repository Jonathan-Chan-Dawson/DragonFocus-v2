import type { ShellIconName } from '@/components/app-shell/ShellIcon';

/** Navigation metadata for the Options route. */
export type OptionsTab = 'general' | 'modes' | 'surveys' | 'tutorial';

export const OPTIONS_TABS: readonly { id: OptionsTab; label: string; icon: ShellIconName }[] = [
	{ id: 'general', icon: 'sliders', label: 'General' },
	{ id: 'modes', icon: 'shield', label: 'Modes' },
	{ id: 'surveys', icon: 'check', label: 'Surveys' },
	{ id: 'tutorial', icon: 'book', label: 'Guide' },
];
