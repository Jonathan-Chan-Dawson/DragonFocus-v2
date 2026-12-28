import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { LAIR_TABS, PRESTIGE_TABS, PRODUCTION_TABS, UPGRADE_TABS, lairDestination, type LairTab } from '@/components/pages/lair/lair-tabs';
import { Nexus } from '@/components/pages/lair/Nexus';
import { Prestige } from '@/components/pages/lair/Prestige';
import { Production } from '@/components/pages/lair/Production';
import { Upgrades } from '@/components/pages/lair/Upgrades';
import { ActionButton, Card, EmptyState, SectionTitle, TabStrip } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { worldMilestone, milestoneLabel } from '@/data/world-data/milestones';
import { usePrestigeStore } from '@/store/store-prestige/_usePrestigeStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useAppStore } from '@/store/useAppStore';

const { colors } = dragonTheme;
export default function LairRoute() {
	const params = useLocalSearchParams<{ tab?: string; view?: string }>();
	const { tab, view } = lairDestination(params.tab, params.view);
	const milestone = useWorldStore(worldMilestone);
	const veteran = usePrestigeStore(state => state.transcensionCount > 0);
	const setTab = (next: LairTab) => router.setParams({ tab: next, view: undefined });
	const setView = (next: string) => router.setParams({ tab, view: next });
	const checkInRequired = useAppStore(state => state.requireDailyCheckIn);
	const checkOutRequired = useAppStore(state => state.requireDailyCheckOut);
	const checkedIn = useProductivityStore(state => state.surveys.checkInCompleted);
	const checkedOut = useProductivityStore(state => state.surveys.checkOutCompleted);
	const mode = useWorldStore(state => state.optionsStore.gameMode);
	const panel = tab === 'nexus' ? 'world' : 'resources';
	if (mode === 'lock-in') return <Redirect href="/(_tabs)/earth?tab=command" />;
	const strict = mode === 'hard' || mode === 'hard-plus';
	const needsCheckIn = (checkInRequired || strict) && !checkedIn;
	if (needsCheckIn || (checkOutRequired || strict) && !checkedOut) {
		return <DragonAppScreen title="Dragon's Lair" simple panel="world">
			<Card accent="gold">
				<ShellIcon name={needsCheckIn ? 'sun' : 'moon'} size={34} color={colors.gold} />
				<SectionTitle title={needsCheckIn ? 'Plan your day' : 'Review your day'}
					detail={strict ? 'Both daily surveys open the Lair in ' + (mode === 'hard' ? 'Hard' : 'Hard+') + '. Your planner and timer are always available.' : 'Complete today’s ' + (needsCheckIn ? 'check-in' : 'check-out') + ' to open the Lair. You can change this in Settings.'} />
				<ActionButton label={needsCheckIn ? 'Begin check-in' : 'Begin check-out'} onPress={() => router.push(needsCheckIn ? '/check-in-survey' : '/check-out-survey')} />
				<ActionButton tone="quiet" label="Go to Focus" onPress={() => router.navigate('/(_tabs)/earth?tab=focus')} />
			</Card>
		</DragonAppScreen>;
	}
	const required = LAIR_TABS.find(item => item.id === tab)?.unlockMilestone ?? 0;
	const access = tab === 'prestige' && veteran ? Infinity : milestone;
	const locked = (level: number) => <EmptyState icon="lock" title="Lair chamber sealed" description={`Unlocks at Milestone ${milestoneLabel(level)}.`} />;
	return (
		<DragonAppScreen title="Dragon's Lair" simple panel={panel}>
			<TabStrip tabs={LAIR_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < required ? locked(required) : tab === 'nexus' ? <Nexus /> : <>
				<TabStrip tabs={tab === 'production' ? PRODUCTION_TABS : tab === 'upgrades' ? UPGRADE_TABS : PRESTIGE_TABS}
					value={view.id} onChange={setView} milestone={access} />
				{access < view.unlockMilestone ? locked(view.unlockMilestone)
					: tab === 'production' ? <Production tab={view.id} />
					: tab === 'upgrades' ? <Upgrades tab={view.id} />
					: <Prestige tab={view.id} />}
			</>}
		</DragonAppScreen>
	);
}
