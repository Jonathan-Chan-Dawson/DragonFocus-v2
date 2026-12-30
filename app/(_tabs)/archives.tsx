import { Achievements } from '@/components/pages/archives/Achievements';
import { SnackboxOdds } from '@/components/pages/archives/SnackboxOdds';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ARCHIVE_TABS, RECORD_TABS, archiveRoute, type RecordTab } from '@/components/pages/archives/archive-tabs';
import { Journal } from '@/components/pages/archives/Journal';
import { styles } from '@/components/pages/archives/archives.styles';
import { ActionButton, Card, EmptyState, PageIntro, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { DRAGON_PACT_BENEFITS, DRAGON_PACT_PRODUCTS } from '@/data/premium-data/premium-catalog';
import { bundleRewards, FIXED_MARKET_BUNDLES } from '@/data/world-data/black-market';
import { SecretLogs } from '@/components/pages/archives/SecretLogs';
import { worldMilestone, milestoneLabel } from '@/data/world-data/milestones';
import { SPELL_SNACKBOXES } from '@/data/world-data/spell-snackboxes';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useStatsStore } from '@/store/useStatsStore';
import type { ResourceId } from '@/types/resources.types';
import { formatDecimal } from '@/utils/decimal';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;
const setTab = (tab: string) => router.setParams({ tab });

export default function ArchivesRoute() {
	const params = useLocalSearchParams<{ tab?: string }>();
	const { tab, record, unlockMilestone } = archiveRoute(params.tab);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const milestone = useWorldStore(worldMilestone);
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	if (lockedIn) return <Redirect href="/(_tabs)/earth?tab=command" />;
	if (!dragonSpawned || milestone < 1) return <Redirect href="/(_tabs)/lair?tab=nexus" />;
	return (
		<DragonAppScreen title="Archives" panel={milestone >= 3 ? 'spells' : 'world'}
			navigation={<TabStrip tabs={ARCHIVE_TABS} value={tab} onChange={setTab} milestone={milestone} />}>
			{milestone < unlockMilestone ?
				<EmptyState icon="lock" title="Archive sealed" description={`Unlocks at Milestone ${unlockMilestone}.`} />
			: tab === 'market' ?
				<BlackMarket />
			: tab === 'journal' ?
				<Journal />
			: tab === 'records' ?
				<>
					<TabStrip tabs={RECORD_TABS} value={record.id} onChange={setTab} milestone={milestone} />
					{milestone < record.unlockMilestone ?
						<EmptyState icon="lock" title={record.label} description={`Unlocks at Milestone ${record.unlockMilestone}.`} />
					: record.id === 'pact' ? <DragonPact /> : <Records subtab={record.id} />}
				</>
			:	<SecretLogs milestone={milestone} dragonSpawned={dragonSpawned} />}
		</DragonAppScreen>
	);
}

function DragonPact() {
	const premium = usePremiumStore(
		useShallow(state => ({
			isPremium: state.isPremium,
			plan: state.plan,
			expiresAt: state.expiresAt,
			account: state.account,
			signOut: state.signOut,
		})),
	);
	return (
		<>
			<PageIntro eyebrow="Account & premium" title="The Dragon Pact" description="Progress saves on this device. Cloud sync and purchases are unavailable." />
			<Card accent={premium.isPremium ? 'gold' : 'crimson'}>
				<SectionTitle title="Account" detail={premium.account ? `Signed in as ${premium.account.displayName ?? premium.account.email ?? premium.account.userId}` : 'Playing locally'} />
				{premium.account ?
					<ActionButton tone="quiet" label="Sign out" onPress={premium.signOut} />
				: null}
			</Card>
			<Card>
				<SectionTitle title="Benefits" />
				{['Unlimited tasks and habits', `Up to ${DRAGON_PACT_BENEFITS.challengeGoalLimit} active Harvest or Quantum challenge goals`, 'Double Crimson Heart charge and maximum', 'Double Dark Energy from every Harvest', 'Double base XP and Fury reduction from every Harvest', '×5 Shard limit for goals', '10% bonus value throughout the Black Market, including shard packs'].map(benefit => (
					<View key={benefit} style={styles.benefit}>
						<ShellIcon name="check" color={colors.gold} size={16} />
						<Text style={[uiStyles.body, { flex: 1 }]}>{benefit}</Text>
					</View>
				))}
			</Card>
			<Card>
				<SectionTitle title={premium.isPremium ? 'Pact active' : 'Pact preview'} detail={premium.isPremium ? `${premium.plan ?? 'verified'} access${premium.expiresAt ? ` · renews ${new Date(premium.expiresAt).toLocaleDateString()}` : ''}` : 'Estimated prices only. No charges can be made here.'} />
				{!premium.isPremium ?
					<View style={styles.planGrid}>
						{DRAGON_PACT_PRODUCTS.map(product => (
							<View key={product.id} style={styles.plan}>
								<Text style={styles.planPeriod}>{product.period}</Text>
								<Text style={styles.planPrice}>{product.displayPriceUsd}</Text>
							</View>
						))}
					</View>
				:	null}
			</Card>
		</>
	);
}

function BlackMarket() {
	const [subtab, setSubtab] = useState<'magic' | 'shards'>('magic');
	const shards = useWorldStore(state => state.resourceStore.resources.shards);
	const buyBundle = useProductionSpecialStore(state => state.blackMarket.purchaseFixedBundle);
	const openSnackbox = useProductionSpecialStore(state => state.spells.openSnackbox);
	const premium = usePremiumStore(state => state.isPremium);
	const [size, setSize] = useState<'small' | 'medium' | 'large'>('small');
	const [receipt, setReceipt] = useState<{ id: string; message: string }>();

	return (
		<>
			<PageIntro eyebrow="Shards & scrolls" title="Black Market" description="Trade Shards for a fixed bundle or roll for a random spell." />
			<TabStrip
				tabs={[
					{ id: 'magic', label: 'Snackboxes' },
					{ id: 'shards', label: 'Bundles' },
				]}
				value={subtab}
				onChange={id => { setSubtab(id); setReceipt(undefined); }}
			/>
			{subtab === 'magic' ?
				<>
					<View style={styles.marketGrid}>
						{SPELL_SNACKBOXES.map(box => (
							<Card key={box.id}>
								<SectionTitle title={box.name} detail={`${box.minimumRolls}–${box.maximumRolls} rolls per box`} />
								<SnackboxOdds box={box} />
								<ActionButton cue="purchase" disabled={shards.lt(box.shardCost)} label={`Open for ${box.shardCost} Shards`}
									accessibilityLabel={`Open ${box.name} for ${box.shardCost} Shards`}
									onPress={() => {
										const spells = openSnackbox(box.id);
										if (!spells.length) return false;
										setReceipt({ id: box.id, message: `You received ${spells.map(spell => spell.name).join(' and ')}.` });
									}} />
								{receipt?.id === box.id && <Text accessibilityLiveRegion="polite" style={styles.reward}>{receipt.message}</Text>}
							</Card>
						))}
					</View>
					<Text style={styles.disclosure}>Rewards are random and have no guaranteed monetary value.</Text>
				</>
			:	<>
					<SectionTitle title="Bundle size" detail="Larger bundles contain more spells. Every spell is Large." />
					<TabStrip tabs={[{ id: 'small', label: 'Small' }, { id: 'medium', label: 'Medium' }, { id: 'large', label: 'Large' }]}
						value={size} onChange={id => { setSize(id); setReceipt(undefined); }} />
					{FIXED_MARKET_BUNDLES.filter(bundle => bundle.id.endsWith('-' + size)).map(bundle => {
						const rewards = bundleRewards(bundle, premium ? DRAGON_PACT_BENEFITS.marketRewardMultiplier : 1);
						const name = bundle.spellType === 'dark-energy' ? 'Dark Energy' : bundle.spellType === 'energy' ? 'Energy' : bundle.spellType === 'calm' ? 'Calm' : 'Mega';
						const extra = rewards.shields ? formatDecimal(rewards.shields) + ' Anger Shields'
							: rewards.resource ? formatDecimal(rewards.resource) + ' ' + name : undefined;
						const contents = `${rewards.spells} Large ${name} spells${extra ? ' and ' + extra : ''}`;
						const cost = `${bundle.shardCost.toLocaleString('en-US')} Shards`;
						return <Card key={bundle.id}>
							<SectionTitle title={`${name} bundle`} detail={contents} />
							<ActionButton cue="purchase" disabled={shards.lt(bundle.shardCost)} label={`Trade ${cost}`}
								accessibilityLabel={`Trade ${cost} for the ${size} ${name} bundle`}
								onPress={() => {
									if (!buyBundle(bundle.id)) return false;
									setReceipt({ id: bundle.id, message: `You received ${contents}.` });
								}} />
							{receipt?.id === bundle.id && <Text accessibilityLiveRegion="polite" style={styles.reward}>{receipt.message}</Text>}
						</Card>;
					})}
					<Text style={uiStyles.muted}>Earn Shards from milestones and achievements. Ads and purchases are unavailable.</Text>
				</>
			}
		</>
	);
}

function Records({ subtab }: { subtab: Exclude<RecordTab, 'pact'> }) {
	const refreshAchievements = useStatsStore(state => state.refreshAchievements);
	useEffect(() => {
		refreshAchievements();
	}, [refreshAchievements]);
	if (subtab === 'achievements') return <Achievements />;
	if (subtab === 'statistics') return <Statistics />;
	return <Graveyard />;
}

function Statistics() {
	const stats = useStatsStore(useShallow(state => ({
		totalGoalsCompleted: state.totalGoalsCompleted,
		pomodoroSessions: state.pomodoroSessions,
		pomodoroSeconds: state.pomodoroSeconds,
		longestPomodoroSeconds: state.longestPomodoroSeconds,
		longestHabitStreak: state.longestHabitStreak,
		checkIns: state.checkIns,
		checkOuts: state.checkOuts,
		armageddons: state.armageddons,
		transcensions: state.transcensions,
		memorials: state.dragonGraveyard.length,
		goalsByArchetype: state.goalsByArchetype,
		goalsByCategory: state.goalsByCategory,
	})));
	const milestone = useWorldStore(worldMilestone);
	const surveyStreaks = useProductivityStore(useShallow(state => ({ checkIn: state.surveys.checkInStreak, checkOut: state.surveys.checkOutStreak })));
	const focusAverage = stats.pomodoroSessions ? stats.pomodoroSeconds / stats.pomodoroSessions : 0;
	const coreStats = [
		['Current Milestone', milestoneLabel(milestone)],
		['Goals harvested', `${stats.totalGoalsCompleted}`],
		['Focus sessions', `${stats.pomodoroSessions}`],
		['Total focus', formatRecordedDuration(stats.pomodoroSeconds)],
		['Average focus', formatRecordedDuration(focusAverage)],
		['Longest focus', formatRecordedDuration(stats.longestPomodoroSeconds)],
		['Best habit streak', formatStreak(stats.longestHabitStreak)],
		['Check-in streak', formatStreak(surveyStreaks.checkIn)],
		['Check-out streak', formatStreak(surveyStreaks.checkOut)],
		['Lifetime check-ins', `${stats.checkIns}`],
		['Lifetime check-outs', `${stats.checkOuts}`],
		['Armageddons', `${stats.armageddons}`],
		['Transcensions', `${stats.transcensions}`],
		['Dragons memorialized', `${stats.memorials}`],
	] as const;
	const resourceStats = [
		['Energy', 'energy'],
		['Dark Energy', 'darkEnergy'],
		['Plasma', 'plasma'],
		['Dark Plasma', 'darkPlasma'],
		['Anomalies', 'anomaly'],
		['Chaos Energy', 'chaosEnergy'],
		['Crimson Shards', 'shards'],
		['Quarks', 'quarks'],
	] as const;
	return (
		<>
			<SectionTitle title="Lifetime activity" detail="Completed and harvested records that survive resets." />
			<View style={styles.statsGrid}>{coreStats.map(([label, value]) => <RecordStat key={label} label={label} value={value} />)}</View>
			<SectionTitle title="Best resource balances" detail="Highest observed balance for each tracked resource." />
			<View style={styles.statsGrid}>{resourceStats.map(([label, id]) => <ResourceStat key={id} label={label} id={id} />)}</View>
			<View style={styles.distributionGrid}>
				<DistributionCard title="Goals by archetype" values={stats.goalsByArchetype} />
				<DistributionCard title="Goals by category" values={stats.goalsByCategory} />
			</View>
		</>
	);
}

const formatStreak = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`;

function ResourceStat({ label, id }: { label: string; id: ResourceId }) {
	const peak = useStatsStore(state => state.bestResources[id]);
	return <RecordStat label={label} value={formatDecimal(peak)} />;
}

function Graveyard() {
	const entries = useStatsStore(state => state.dragonGraveyard);
	const [limit, setLimit] = useState(20);
	if (!entries.length) return <EmptyState icon="skull" title="No names carved in stone" description="May the graveyard remain quiet." />;
	return <>
		{entries.slice(0, limit).map(entry => <Memorial key={`${entry.name}-${entry.diedAt}`} entry={entry} />)}
		{entries.length > limit && <ActionButton label="Earlier memorials" tone="quiet" onPress={() => setLimit(count => count + 20)} />}
	</>;
}

const Memorial = memo(function Memorial({ entry }: { entry: ReturnType<typeof useStatsStore.getState>['dragonGraveyard'][number] }) {
	return <Card accent="crimson">
		<SectionTitle title={entry.name} detail={`Age ${entry.ageDays.toFixed(1)} days${entry.stage ? ` · ${entry.stage.replaceAll('-', ' ')}` : ''}`} />
		<Text style={uiStyles.muted}>
			Died {new Date(entry.diedAt).toLocaleDateString()}{entry.cause ? ` · ${entry.cause}` : ''} · {entry.respawnAt}
		</Text>
	</Card>;
});

const RecordStat = memo(function RecordStat({ label, value }: { label: string; value: string }) {
	return (
		<Card style={styles.statCard}>
			<Text style={styles.metricLabel}>{label}</Text>
			<Text numberOfLines={1} adjustsFontSizeToFit style={styles.statLarge}>{value}</Text>
		</Card>
	);
});

function DistributionCard({ title, values }: { title: string; values: Record<string, number> }) {
	const entries = Object.entries(values).sort(([, left], [, right]) => right - left);
	return (
		<Card style={styles.distributionCard}>
			<SectionTitle title={title} detail={`${entries.reduce((sum, [, value]) => sum + value, 0)} recorded`} />
			{entries.length ? entries.map(([label, value]) => (
				<View key={label} style={styles.distributionRow}>
					<Text style={uiStyles.body}>{label.replaceAll('-', ' ')}</Text>
					<Text style={styles.distributionValue}>{value}</Text>
				</View>
			)) : <Text style={uiStyles.muted}>Harvest a goal to begin this distribution.</Text>}
		</Card>
	);
}

const formatRecordedDuration = (seconds: number) => {
	const safeSeconds = Math.max(0, Math.floor(seconds));
	const days = Math.floor(safeSeconds / 86_400);
	const hours = Math.floor((safeSeconds % 86_400) / 3_600);
	const minutes = Math.floor((safeSeconds % 3_600) / 60);
	if (days) return `${days}d ${hours}h`;
	if (hours) return `${hours}h ${minutes}m`;
	if (minutes) return `${minutes}m`;
	return `${safeSeconds}s`;
};
