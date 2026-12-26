import { ActionButton, Card, PageIntro, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

const lessons = [
	{ icon: '✓', title: 'Goals & editing', body: 'Use Habits for repeating behavior and To-Dos for finite work. Give each goal a clear next action, then edit its importance, difficulty, due date, and archetype before completion. Finished goals wait together for Harvest.' },
	{ icon: '⏱', title: 'Pomodoro timers', body: 'Pomodoro and timers use full containment; stopwatch and quiet focus use the half target. Pin goals, select up to three owned boosts before starting, and hide or adjust the timer inside the session.' },
	{ icon: '⚡', title: 'Energy', body: 'Energy is the main production currency. Producers create it, amplifiers strengthen it, Goal Multipliers compound it, and the Crimson Heart controls the effective tick rate.' },
	{ icon: '◈', title: 'Dark Energy', body: 'Dark Energy comes primarily from harvesting completed goals. Game mode and Titanomachy multiply Goal Power XP first; additional Dark Energy effects then convert that final XP into Dark Energy.' },
	{ icon: '◉', title: 'Plasma', body: 'Plasma unlocks through Armageddon. It is earned by sacrificing a developed Energy run and powers prestige upgrades and deities.' },
	{ icon: '◌', title: 'Transcension currencies', body: 'Transcension awards Dark Plasma from Dark Energy earned in that run and new Anomalies from all-time Plasma and Quarks. Both survive the reset and serve different late-game systems.' },
	{ icon: '◆', title: 'Milestones', body: 'Milestones track all-time Energy, grant Shards automatically, and unlock pages, upgrades, modes, and logs. Every milestone through 15 has a declassified report; later major eras add more.' },
	{ icon: '🔥', title: 'Dragon Fury', body: 'Fury rises or falls with activity and goals. Higher bands can weaken or stop production; reaching Supernova can kill the dragon, so surveys, focus, and defensive systems matter.' },
	{ icon: '✦', title: 'Achievements & Statistics', body: 'The Scrolls track focus, goals, surveys, prestige, resource peaks, streak records, and dragon memorials. Achievements award Shards automatically; locked secrets keep their rule and progress hidden.' },
] as const;

export function SettingsTutorial() {
	const [open, setOpen] = useState<string>();
	return (
		<>
			<PageIntro eyebrow="Field guide" title="Tutorial" description="A compact guide to the systems you will use most often." />
			{lessons.map(lesson => (
				<Card key={lesson.title}>
					<ActionButton tone="quiet" label={lesson.title + (open === lesson.title ? "  −" : "  +")} onPress={() => setOpen(open === lesson.title ? undefined : lesson.title)} />
					{open === lesson.title && <Text style={uiStyles.body}>{lesson.body}</Text>}
				</Card>
			))}
			<Card accent="gold">
				<SectionTitle title="Full field guide" detail="Open the complete chapter-based tutorial for prestige, spells, Snackboxes, and special systems." />
				<View><ActionButton label="Open full tutorial" onPress={() => router.push('/tutorial')} /></View>
			</Card>
		</>
	);
}
