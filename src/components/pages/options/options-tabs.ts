/** Navigation metadata for the Options route. */
export type OptionsTab = 'general' | 'modes' | 'surveys' | 'tutorial';

export const OPTIONS_TABS: readonly { id: OptionsTab; label: string }[] = [
	{ id: 'general', label: 'General' },
	{ id: 'modes', label: 'Game modes' },
	{ id: 'surveys', label: 'Surveys' },
	{ id: 'tutorial', label: 'Guide' },
];
