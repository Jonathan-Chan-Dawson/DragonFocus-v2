import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useMinimalArtwork } from '@/components/ui/Scenery';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { useCompanionName } from '@/components/pages/lair/companion/useCompanion';
import { savedLine } from '@/components/pages/lair/companion/voice';
import { Text, View } from 'react-native';
import { LivingEarth } from './LivingEarth';
import { lights, nextStep } from './week';

export function SavedFocus() {
	const timer = useProductivityStore(state => state.pomodoro);
	const goals = useProductivityStore(state => state.goals);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const minimal = useMinimalArtwork();
	const visible = useAppStore(state => state.showScenery) && !minimal && !lockIn;
	const name = useCompanionName();
	const record = timer.focusHistory[0];
	if (!record) return null;
	const linked = record.goalIds.map(id => goals.getGoal(id)).filter(goal => !!goal);
	const unfinished = linked.find(goal => goal.status === 'incomplete');
	const remaining = unfinished && nextStep(unfinished);
	const landmark = lights.find(item => item.at === timer.completedSessionCount);
	return <View style={{ gap: 4 }}>
		{!lockIn && name && <Text style={uiStyles.body}>{name} · “{savedLine(record, timer.completedSessionCount)}”</Text>}
		{!!linked.length && <Text style={uiStyles.body}>{linked.map(item => item.title).join(' · ')}</Text>}
		{!!record.completedSteps && <Text style={uiStyles.muted}>{record.completedSteps} checklist {record.completedSteps === 1 ? 'step' : 'steps'} completed</Text>}
		{remaining && <Text style={uiStyles.body}>{remaining}</Text>}
		{unfinished && !unfinished.subgoals.some(step => !step.completedAt) &&
			<ActionButton compact tone="quiet" label={'Complete ' + unfinished.title} onPress={() => goals.completeGoal(unfinished.id)} />}
		{visible && landmark && <Text style={uiStyles.muted}>{landmark.name} lit up on Earth.</Text>}
		<LivingEarth />
	</View>;
}
