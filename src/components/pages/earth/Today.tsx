import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';
import { ActionButton, Card, Chip, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { appFonts, dragonTheme } from '@/constants/dragon-theme';
import { QuickTask } from './QuickTask';
import type { EarthTab } from './earth-tabs';

export function Today({ open }: { open: (tab: EarthTab) => void }) {
	const [minutes, setMinutes] = useState(25);
	const goals = useProductivityStore(state => state.goals);
	const survey = useProductivityStore(state => state.surveys);
	const timer = useProductivityStore(state => state.pomodoro);
	const stage = useWorldStore(state => state.resourceStore.dragon.stage);
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const active = [...goals.incompleteTasks, ...goals.incompleteHabits];
	const pinned = active.filter(goal => timer.pinnedGoalIds.includes(goal.id));
	const pending = goals.pendingHarvestIds.length;
	const running = timer.status !== 'idle';
	const seconds = timer.dailyFocusDate === new Date().toISOString().slice(0, 10) ? timer.dailyFocusedSeconds : 0;
	return <>
		<View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: dragonTheme.colors.surface }}>
			<Scenery />
			<View style={{ paddingTop: 12 }}><DragonSprite stage={stage} size={156} /></View>
			<View style={{ padding: 16, backgroundColor: '#180F24EB' }}>
				<Text style={{ color: dragonTheme.colors.gold, fontFamily: appFonts.semibold, fontSize: 11, letterSpacing: 2 }}>TODAY</Text>
				<Text style={{ color: dragonTheme.colors.ink, fontSize: 24, fontFamily: appFonts.bold }}>{Math.floor(seconds / 60)} min focused</Text>
				<Text style={uiStyles.body}>{active.length} active  ·  {pending} ready to harvest</Text>
			</View>
		</View>
		{pending > 0 && <ActionButton tone="secondary" label={`Review rewards (${pending})`} onPress={() => open('finished')} />}
		<Card>
			<SectionTitle title={running ? 'Session in progress' : pinned[0]?.title || 'What needs your attention?'}
				detail={pinned.length > 1 ? `Plus ${pinned.length - 1} more pinned` : 'Focus time counts toward daily Dragon Rituals.'} />
			{!running && <>
				<View style={uiStyles.wrap}>{[5, 15, 25, 45].map(value => <Chip key={value} label={value + ' min'} selected={minutes === value} onPress={() => setMinutes(value)} />)}</View>
				{active.length > 0 && <View style={uiStyles.wrap}>{active.slice(0, 4).map(goal => <Chip key={goal.id} label={goal.title} selected={pinned.includes(goal)} onPress={() => pinned.includes(goal) ? timer.unpinGoal(goal.id) : timer.pinGoal(goal.id)} />)}</View>}
			</>}
			<ActionButton label={running ? 'Return to session' : `Focus for ${minutes} minutes`} onPress={() => {
				if (running || timer.startCountdown(minutes)) router.push('/focus-session');
			}} />
			<ActionButton tone="quiet" label="Timer modes and boosts" onPress={() => open('focus')} />
		</Card>
		<Card>
			<SectionTitle title="Daily rituals" detail={survey.checkOutCompleted ? 'Day complete. Check in to start another cycle.' : survey.checkInCompleted ? 'Check in complete. Check out when you finish.' : 'Set your intentions, then come back to reflect.'} />
			<ActionButton tone="secondary" label={survey.checkInCompleted ? 'Check in again' : 'Check in'} onPress={() => router.push('/check-in-survey')} />
			<ActionButton tone="quiet" disabled={survey.checkOutCompleted || (requireCheckIn && !survey.checkOutAvailable)} label="Check out" onPress={() => router.push('/check-out-survey')} />
		</Card>
		<Card>
			<SectionTitle title="Quick task" detail="Pin a task to see it inside your timer." />
			<QuickTask />
			<ActionButton tone="quiet" label="Manage tasks and habits" onPress={() => open('active')} />
		</Card>
		<ActionButton tone="secondary" label="Visit the Lair" onPress={() => router.navigate('/(_tabs)/lair?tab=nexus')} />
	</>;
}
