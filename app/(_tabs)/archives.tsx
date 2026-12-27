import { SnackboxOdds } from '@/components/pages/archives/SnackboxOdds';
import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ARCHIVE_TABS, type ArchiveTab } from '@/components/pages/archives/archive-tabs';
import { styles } from '@/components/pages/archives/archives.styles';
import { ActionButton, Card, EmptyState, PageIntro, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { DRAGON_PACT_BENEFITS, DRAGON_PACT_PRODUCTS } from '@/data/premium-data/premium-catalog';
import { ACHIEVEMENTS } from '@/data/statistics-data/achievements';
import { bundleRewards, FIXED_MARKET_BUNDLES } from '@/data/world-data/black-market';
import { SecretLogs } from '@/components/pages/archives/SecretLogs';
import { milestoneForEnergy, milestoneLabel } from '@/data/world-data/milestones';
import { SPELL_SNACKBOXES } from '@/data/world-data/spell-snackboxes';
import { usePremiumStore } from '@/store/store-premium/_usePremiumStore';
import { useProductionSpecialStore } from '@/store/store-production-special/_useProductionSpecialStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useStatsStore } from '@/store/useStatsStore';
import { decimal, formatDecimal } from '@/utils/decimal';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

const { colors } = dragonTheme;
const archiveMood = (mood?: string) => mood ? mood.replace(/\b\w/g, character => character.toUpperCase()) : '—';

export default function ArchivesRoute() {
	const params = useLocalSearchParams<{ tab?: ArchiveTab }>();
	const tab = ARCHIVE_TABS.find(item => item.id === params.tab)?.id ?? 'records';
	const setTab = (next: ArchiveTab) => router.setParams({ tab: next });
	const totalEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const milestone = milestoneForEnergy(totalEnergy);
	const requiredMilestone = ARCHIVE_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	const lockedIn = useWorldStore(state => state.optionsStore.gameMode === 'lock-in');
	if (lockedIn) return <Redirect href="/(_tabs)/earth?tab=today" />;
	if (!dragonSpawned || milestone < 1) return <Redirect href="/(_tabs)/lair?tab=nexus" />;
	return (
		<DragonAppScreen title="The Scrolls" simple panel={milestone >= 3 ? 'spells' : 'world'}>
			<TabStrip tabs={ARCHIVE_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="lock" title="Archive sealed" description={`Unlocks at Milestone ${requiredMilestone}.`} />
			: tab === 'pact' ?
				<DragonPact />
			: tab === 'market' ?
				<BlackMarket />
			: tab === 'logs' ?
				<Chronicles />
			: tab === 'records' ?
				<Records />
			:	<SecretLogs milestone={milestone} />}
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

	return (
		<>
			<PageIntro eyebrow="Shards & scrolls" title="Black Market" description="Trade Shards for a fixed bundle or roll for a random spell." />
			<TabStrip
				tabs={[
					{ id: 'magic', label: 'Snackboxes' },
					{ id: 'shards', label: 'Bundles' },
				]}
				value={subtab}
				onChange={setSubtab}
			/>
			<Card accent="gold">
				<SectionTitle title={`${formatDecimal(shards)} Crimson Shards`} />
			</Card>
			{subtab === 'magic' ?
				<>
					<View style={styles.marketGrid}>
						{SPELL_SNACKBOXES.map(box => (
							<Card key={box.id}>
								<SectionTitle title={box.name} detail={`${box.minimumRolls}–${box.maximumRolls} rolls · ${box.shardCost} shards`} />
								<SnackboxOdds box={box} />
								<ActionButton cue="purchase" disabled={shards.lt(box.shardCost)} label={`Open for ${box.shardCost} Shards`} onPress={() => openSnackbox(box.id).length > 0} />
							</Card>
						))}
					</View>
					<Text style={styles.disclosure}>Rewards are random and have no guaranteed monetary value.</Text>
				</>
			:	<>
					<TabStrip tabs={[{ id: 'small', label: 'Small' }, { id: 'medium', label: 'Medium' }, { id: 'large', label: 'Large' }]} value={size} onChange={setSize} />
					{FIXED_MARKET_BUNDLES.filter(bundle => bundle.id.endsWith('-' + size)).map(bundle => {
						const rewards = bundleRewards(bundle, premium ? DRAGON_PACT_BENEFITS.marketRewardMultiplier : 1);
						const name = bundle.spellType === 'dark-energy' ? 'Dark Energy' : bundle.spellType === 'energy' ? 'Energy' : bundle.spellType === 'calm' ? 'Calm' : 'Mega';
						const extra = rewards.shields ? formatDecimal(rewards.shields) + ' Anger Shields'
							: rewards.resource ? formatDecimal(rewards.resource) + ' ' + name : undefined;
						return <Card key={bundle.id}>
							<SectionTitle title={rewards.spells + ' Large ' + name + ' spells'} detail={extra ? 'Includes ' + extra : undefined} />
							<ActionButton cue="purchase" disabled={shards.lt(bundle.shardCost)} label={`Trade ${bundle.shardCost.toLocaleString('en-US')} Shards`} onPress={() => buyBundle(bundle.id)} />
						</Card>;
					})}
					<Text style={uiStyles.muted}>Earn Shards from milestones and achievements. Ads and purchases are unavailable.</Text>
				</>
			}
		</>
	);
}

function Chronicles() {
	const sessions = useProductivityStore(state => state.surveys.archived);
	const [view, setView] = useState<'journal' | 'table'>('journal');
	const [limit, setLimit] = useState(7);
	return (
		<>
			<PageIntro eyebrow="Daily record" title="Your journal" description="Look back at what helped you focus and how your mood changed." />
			<TabStrip tabs={[{ id: "journal", label: "Entries" }, { id: "table", label: "Compare days" }]} value={view} onChange={setView} />
			{sessions.length && view === "journal" ? <>
				{sessions.slice(0, limit).map(session => <Card key={session.id}>
					<SectionTitle title={session.date} detail={[archiveMood(session.checkIn?.mood), archiveMood(session.checkOut?.mood)].join("  →  ")} />
					{session.checkIn?.reflection && <Text style={uiStyles.body}>{session.checkIn.reflection}</Text>}
					{session.checkOut?.reflection && <Text style={uiStyles.body}>{session.checkOut.reflection}</Text>}
					<Text style={uiStyles.muted}>{session.checkIn?.goalsAdded ?? 0} added  ·  {session.checkOut?.goalsHarvested ?? 0} harvested  ·  {formatDecimal(session.checkOut?.rewards?.xp ?? 0)} XP</Text>
				</Card>)}
				{sessions.length > limit && <ActionButton label="Earlier entries" tone="quiet" onPress={() => setLimit(current => current + 7)} />}
			</> : sessions.length ?
				<Card style={styles.tableCard}>
					<ScrollView horizontal showsHorizontalScrollIndicator>
						<View>
							<View style={styles.tableRow}>
								{['Date', 'Mood in', 'Mood out', 'Goals added', 'Harvested', 'XP', 'Dark Energy', 'Shards', 'Quarks', 'Fury reduced', 'Notes'].map(column => (
									<Text key={column} style={[styles.cell, styles.headerCell]}>
										{column}
									</Text>
								))}
							</View>
							{sessions.map(session => (
								<View key={session.id} style={styles.tableRow}>
									<Text style={styles.cell}>{session.date}</Text>
									<Text style={styles.cell}>{archiveMood(session.checkIn?.mood)}</Text>
									<Text style={styles.cell}>{archiveMood(session.checkOut?.mood)}</Text>
									<Text style={styles.cell}>{session.checkIn?.goalsAdded ?? 0}</Text>
									<Text style={styles.cell}>{session.checkOut?.goalsHarvested ?? 0}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.xp ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.darkEnergy ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.shards ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.quarks ?? 0)}</Text>
									<Text style={styles.cell}>{formatDecimal(session.checkOut?.rewards?.furyReduction ?? 0)}</Text>
									<Text numberOfLines={2} style={styles.noteCell}>{session.checkOut?.reflection ?? session.checkIn?.reflection ?? '—'}</Text>
								</View>
							))}
						</View>
					</ScrollView>
				</Card>
			:	<EmptyState icon="scrolls" title="The first page is blank" description="Complete a check-in and check-out to begin the chronicle." />}
		</>
	);
}

function Records() {
	const stats = useStatsStore();
	const refreshAchievements = stats.refreshAchievements;
	const milestone = milestoneForEnergy(useWorldStore(state => state.resourceStore.totalAllTime.energy));
	const surveyStreaks = useProductivityStore(useShallow(state => ({ checkIn: state.surveys.checkInStreak, checkOut: state.surveys.checkOutStreak })));
	const [subtab, setSubtab] = useState<'achievements' | 'statistics' | 'graveyard'>('achievements');
	const [achievementFilter, setAchievementFilter] = useState<'all' | 'earned' | 'locked'>('all');
	useEffect(() => {
		refreshAchievements();
	}, [refreshAchievements]);
	const unlockedIds = new Set(stats.unlockedAchievementIds);
	const unlockedCount = ACHIEVEMENTS.filter(achievement => unlockedIds.has(achievement.id)).length;
	const shownAchievements = ACHIEVEMENTS.filter(achievement => achievementFilter === 'all' || (achievementFilter === 'earned') === unlockedIds.has(achievement.id));
	const focusAverage = stats.pomodoroSessions ? stats.pomodoroSeconds / stats.pomodoroSessions : 0;
	const coreStats = [
		['Current Milestone', milestoneLabel(milestone)],
		['Goals harvested', `${stats.totalGoalsCompleted}`],
		['Focus sessions', `${stats.pomodoroSessions}`],
		['Total focus', formatRecordedDuration(stats.pomodoroSeconds)],
		['Average focus', formatRecordedDuration(focusAverage)],
		['Longest focus', formatRecordedDuration(stats.longestPomodoroSeconds)],
		['Best habit streak', `${stats.longestHabitStreak} days`],
		['Check-in streak', `${surveyStreaks.checkIn} days`],
		['Check-out streak', `${surveyStreaks.checkOut} days`],
		['Lifetime check-ins', `${stats.checkIns}`],
		['Lifetime check-outs', `${stats.checkOuts}`],
		['Armageddons', `${stats.armageddons}`],
		['Transcensions', `${stats.transcensions}`],
		['Dragons memorialized', `${stats.dragonGraveyard.length}`],
	] as const;
	const resourceStats = [
		['Energy', stats.bestResources.energy],
		['Dark Energy', stats.bestResources.darkEnergy],
		['Plasma', stats.bestResources.plasma],
		['Dark Plasma', stats.bestResources.darkPlasma],
		['Anomalies', stats.bestResources.anomaly],
		['Chaos Energy', stats.bestResources.chaosEnergy],
		['Crimson Shards', stats.bestResources.shards],
		['Quarks', stats.bestResources.quarks],
	] as const;
	return (
		<>
			<PageIntro eyebrow="Legacy" title="Records" description="Track your progress and revisit past companions." />
			<TabStrip
				tabs={[
					{ id: 'achievements', label: 'Achievements' },
					{ id: 'statistics', label: 'Statistics' },
					{ id: 'graveyard', label: 'Dragon Graveyard', unlockMilestone: 3 },
				]}
				value={subtab}
				onChange={setSubtab}
				milestone={milestone}
			/>
			{subtab === 'achievements' ?
				<>
					<Card accent="gold">
						<SectionTitle title={`${unlockedCount} / ${ACHIEVEMENTS.length} achievements earned`} detail="Shards are awarded automatically." />
						<ProgressBar value={unlockedCount} max={ACHIEVEMENTS.length} color={colors.gold} label={`${Math.round((unlockedCount / ACHIEVEMENTS.length) * 100)}% complete`} />
					</Card>
					<TabStrip tabs={[{ id: 'all', label: 'All' }, { id: 'earned', label: 'Earned' }, { id: 'locked', label: 'Locked' }]} value={achievementFilter} onChange={setAchievementFilter} />
					<View style={styles.achievementGrid}>
					{shownAchievements.map(achievement => {
						const unlocked = stats.unlockedAchievementIds.includes(achievement.id);
						const metric = stats.metricValue(achievement.metric);
						const hidden = Boolean(achievement.secret && !unlocked);
						const progress = decimal(metric).min(achievement.target);
						const progressPercent = progress.div(achievement.target).times(100).toNumber();
						return (
							<View key={achievement.id} style={[styles.achievement, unlocked && styles.achievementUnlocked]}>
								<ShellIcon name={unlocked ? 'trophy' : hidden ? 'lock' : 'star'} color={unlocked ? colors.gold : colors.muted} size={22} />
								<Text numberOfLines={2} style={styles.achievementTitle}>
									{hidden ? 'Secret achievement' : achievement.title}
								</Text>
								<Text numberOfLines={3} style={uiStyles.muted}>
									{hidden ? 'Revealed when you earn it.' : achievement.description}
								</Text>
								{!hidden ? <><ProgressBar value={progressPercent} color={unlocked ? colors.gold : colors.violet} /><Text style={uiStyles.muted}>{formatDecimal(progress)} / {formatDecimal(achievement.target)} · +{achievement.shards} shards</Text></> : null}
							</View>
						);
					})}
					</View>
					{!shownAchievements.length ? <EmptyState icon="trophy" title="No achievements in this view" description="Choose another filter to review the full archive." /> : null}
				</>
			: subtab === 'statistics' ?
				<>
					<SectionTitle title="Lifetime activity" detail="Completed and harvested records that survive resets." />
					<View style={styles.statsGrid}>{coreStats.map(([label, value]) => <RecordStat key={label} label={label} value={value} />)}</View>
					<SectionTitle title="Best resource balances" detail="Highest observed balance for each tracked resource." />
					<View style={styles.statsGrid}>{resourceStats.map(([label, value]) => <RecordStat key={label} label={label} value={formatDecimal(value)} />)}</View>
					<View style={styles.distributionGrid}>
						<DistributionCard title="Goals by archetype" values={stats.goalsByArchetype} />
						<DistributionCard title="Goals by category" values={stats.goalsByCategory} />
					</View>
				</>
			: stats.dragonGraveyard.length ?
				stats.dragonGraveyard.map(entry => (
					<Card key={`${entry.name}-${entry.diedAt}`} accent="crimson">
						<SectionTitle title={entry.name} detail={`Age ${entry.ageDays.toFixed(1)} days${entry.stage ? ` · ${entry.stage.replaceAll('-', ' ')}` : ''}`} />
						<Text style={uiStyles.muted}>
							Died {new Date(entry.diedAt).toLocaleDateString()}{entry.cause ? ` · ${entry.cause}` : ''} · {entry.respawnAt}
						</Text>
					</Card>
				))
			:	<EmptyState icon="skull" title="No names carved in stone" description="May the graveyard remain quiet." />}
		</>
	);
}

function RecordStat({ label, value }: { label: string; value: string }) {
	return (
		<Card style={styles.statCard}>
			<Text style={styles.metricLabel}>{label}</Text>
			<Text numberOfLines={1} adjustsFontSizeToFit style={styles.statLarge}>{value}</Text>
		</Card>
	);
}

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
