import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { CommandCenter } from '@/components/pages/earth/CommandCenter';
import { EARTH_TABS, earthAccess, earthSection, type EarthDestination } from '@/components/pages/earth/earth-tabs';
import { FocusCave } from '@/components/pages/earth/FocusCave';
import { useFocusPlan } from '@/components/pages/earth/FocusPlan';
import { GoalBoard } from '@/components/pages/earth/GoalBoard';
import { pillars } from '@/components/pages/earth/living/pillars';
import { TabStrip } from '@/components/ui/DragonUI';
import { worldMilestone } from '@/data/world-data/milestones';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { router, useLocalSearchParams } from 'expo-router';

export default function EarthRoute() {
	const { tab, pillar, filter } = useLocalSearchParams<{ tab?: EarthDestination; pillar?: string; filter?: string }>();
	const selected = pillars.find(item => item.id === pillar)?.id;
	return <EarthContent key={selected} surveys={filter === 'surveys'} tab={tab} pillar={selected} />;
}

function EarthContent({ tab, pillar, surveys }: { surveys: boolean; tab?: EarthDestination; pillar?: (typeof pillars)[number]['id'] }) {
	const plan = useFocusPlan(pillar);
	const lockIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	const milestone = useWorldStore(state => state.dragonStore.dragonSpawned && !lockIn ? worldMilestone(state) : 0);
	const pending = useProductivityStore(state => state.goals.pendingHarvestIds.length);
	const dismiss = useAppStore(state => state.dismissPageUnlockNotice);
	const section = earthSection(tab);
	const open = (next: EarthDestination) => {
		if (next === 'finished') dismiss('finished-goals');
		router.setParams({ tab: next, pillar: undefined, filter: undefined });
	};
	const tabs = EARTH_TABS.map(item => ({
		...item,
		noticeId: lockIn || (item.id === 'command' && !earthAccess(milestone).world) ? undefined : item.noticeId,
		actionWarning: item.id === 'active' && !lockIn && pending > 0,
	}));
	return <DragonAppScreen title={lockIn ? 'Focus' : 'Earth'} panel={section === 'active' ? 'goals' : section === 'command' ? 'population' : 'focus'}
		sceneMilestone={section === 'command'} navigation={<TabStrip tabs={tabs} value={section} onChange={open} milestone={milestone} />}
		scrollProps={{ automaticallyAdjustKeyboardInsets: true }}>
		{section === 'command' && <CommandCenter plan={plan} open={open} milestone={milestone} showReview={tab === 'surveys'} />}
		{section === 'active' && <GoalBoard key={String(lockIn) + surveys} surveys={surveys} completed={tab === 'finished'} onReview={() => open(tab === 'finished' ? 'active' : 'finished')} />}
		{section === 'focus' && <FocusCave open={open} key={tab} plan={plan} milestone={milestone} showHoard={tab === 'hoard'} />}
	</DragonAppScreen>;
}
