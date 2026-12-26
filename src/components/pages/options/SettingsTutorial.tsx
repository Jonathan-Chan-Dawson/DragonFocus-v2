import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { dragonTheme } from '@/constants/dragon-theme';
import { styles } from './options.styles';
import { ActionButton, Card, PageIntro, SectionTitle } from '@/components/ui/DragonUI';
import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

const lessons = [
	{ title: 'Goals & editing', body: 'Use Habits for repeating behavior and To-Dos for finite work. Give each goal a clear next action, then edit its importance, difficulty, due date, and archetype before completion. Finished goals wait together for Harvest.' },
	{ title: 'Pomodoro timers', body: 'Pomodoro and timers use full containment; stopwatch and quiet focus use the half target. Pin goals, select up to three owned boosts before starting, and hide or adjust the timer inside the session.' },
	{ title: 'Energy', body: 'Energy is the main production currency. Producers create it, amplifiers strengthen it, Goal Multipliers compound it, and the Crimson Heart controls the effective tick rate.' },
	{ title: 'Dark Energy', body: 'Dark Energy comes primarily from harvesting completed goals. Game mode and Titanomachy multiply Goal Power XP first; additional Dark Energy effects then convert that final XP into Dark Energy.' },
	{ title: 'Plasma', body: 'Plasma unlocks through Armageddon. It is earned by sacrificing a developed Energy run and powers prestige upgrades and deities.' },
	{ title: 'Transcension currencies', body: 'Transcension awards Dark Plasma from Dark Energy earned in that run and new Anomalies from all-time Plasma and Quarks. Both survive the reset and serve different late-game systems.' },
	{ title: 'Milestones', body: 'Milestones track all-time Energy, grant Shards automatically, and unlock pages, upgrades, modes, and logs. Every milestone through 15 has a declassified report; later major eras add more.' },
	{ title: 'Dragon Fury', body: 'Fury rises or falls with activity and goals. Higher bands can weaken or stop production; reaching Supernova can kill the dragon, so surveys, focus, and defensive systems matter.' },
	{ title: 'Achievements & Statistics', body: 'The Scrolls track focus, goals, surveys, prestige, resource peaks, streak records, and dragon memorials. Achievements award Shards automatically; locked secrets keep their rule and progress hidden.' },
] as const;

export function SettingsTutorial() {
	const [open, setOpen] = useState<string>();
	return (
		<>
			<PageIntro centered title="Field guide" description="Choose a topic for a quick refresher." />
			<Card style={styles.guide}>
				{lessons.map(({ title, body }, index) => {
					const expanded = open === title;
					return (
						<View key={title} style={index > 0 && styles.lesson}>
							<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} style={styles.lessonHeader}
								onPress={() => setOpen(expanded ? undefined : title)}>
								<Text style={styles.lessonTitle}>{title}</Text>
								<ShellIcon name={expanded ? 'up' : 'down'} color={dragonTheme.colors.gold} size={17} />
							</CuePressable>
							{expanded && <Text style={styles.lessonBody}>{body}</Text>}
						</View>
					);
				})}
			</Card>
			<Card accent="gold">
				<SectionTitle centered title="Full field guide" detail="Open the complete chapter-based tutorial for prestige, spells, Snackboxes, and special systems." />
				<ActionButton label="Open full tutorial" onPress={() => router.push('/tutorial')} />
			</Card>
		</>
	);
}
