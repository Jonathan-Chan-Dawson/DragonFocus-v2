import { DragonAppScreen } from '@/components/app-shell/DragonAppScreen';
import { ARCHIVE_TABS, type ArchiveTab } from '@/components/pages/archives/archive-tabs';
import { styles } from '@/components/pages/archives/archives.styles';
import { ActionButton, Card, EmptyState, PageIntro, ProgressBar, SectionTitle, TabStrip, uiStyles } from '@/components/ui/DragonUI';
import { dragonTheme } from '@/constants/dragon-theme';
import { DRAGON_PACT_BENEFITS, DRAGON_PACT_PRODUCTS } from '@/data/premium-data/premium-catalog';
import { ACHIEVEMENTS } from '@/data/statistics-data/achievements';
import { FIXED_MARKET_BUNDLES, REWARDED_SHARD_AD, SHARD_PACKS } from '@/data/world-data/black-market';
import { GOVERNMENT_LOGS } from '@/data/world-data/government-logs';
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
const ARCHIVE_MOOD_EMOJIS: Record<string, string> = { excited: '🤩', surprised: '😲', shocked: '😳', enraged: '😡', disgusted: '🤢', fulfilled: '😊', calm: '😌', content: '🙂', uneasy: '😟', confused: '😕', anxious: '😰', serene: '😌', sleepy: '😴', bored: '😐', drained: '🥱', despair: '😞', great: '🤩', good: '🙂', okay: '😐', meh: '😕', down: '🙁', sad: '😢', angry: '😠' };
const archiveMood = (mood?: string) => mood ? `${ARCHIVE_MOOD_EMOJIS[mood] ?? '💭'} ${mood.replace(/\b\w/g, character => character.toUpperCase())}` : '—';
export default function ArchivesRoute() {
	const params = useLocalSearchParams<{ tab?: ArchiveTab }>();
	const tab = ARCHIVE_TABS.find(item => item.id === params.tab)?.id ?? 'records';
	const setTab = (next: ArchiveTab) => router.setParams({ tab: next });
	const totalEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const dragonSpawned = useWorldStore(state => state.dragonStore.dragonSpawned);
	const milestone = milestoneForEnergy(totalEnergy);
	const requiredMilestone = ARCHIVE_TABS.find(candidate => candidate.id === tab)?.unlockMilestone ?? 0;
	if (!dragonSpawned || milestone < 1) return <Redirect href="/(_tabs)/lair?tab=nexus" />;
	return (
		<DragonAppScreen title="The Scrolls" simple panel={milestone >= 3 ? 'spells' : 'world'}>
			<TabStrip tabs={ARCHIVE_TABS} value={tab} onChange={setTab} milestone={milestone} />
			{milestone < requiredMilestone ?
				<EmptyState icon="🔒" title="Archive sealed" description={`Unlocks at Milestone ${requiredMilestone}.`} />
			: tab === 'pact' ?
				<DragonPact />
			: tab === 'market' ?
				<BlackMarket />
			: tab === 'logs' ?
				<Chronicles />
			: tab === 'records' ?
				<Records />
			:	<SecretLogs />}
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
			<PageIntro eyebrow="Account & premium" title="The Dragon Pact" description="Progress is stored on this device. Cloud sync and new purchases are unavailable in this build." />
			<Card accent={premium.isPremium ? 'gold' : 'crimson'}>
				<SectionTitle title="Account" detail={premium.account ? `Signed in as ${premium.account.displayName ?? premium.account.email ?? premium.account.userId}` : 'Playing locally'} />
				{premium.account ?
					<ActionButton tone="quiet" label="Sign out" onPress={premium.signOut} />
				: null}
			</Card>
			<Card>
				<SectionTitle title="Benefits" />
				{['Unlimited Habit and To-Do goals', `Up to ${DRAGON_PACT_BENEFITS.challengeGoalLimit} active Harvest or Quantum challenge goals`, 'Double Crimson Heart charge and maximum', 'Double Dark Energy from every Harvest', 'Double base XP and Fury reduction from every Harvest', 'Five-times goal shard cap', '10% bonus value throughout the Black Market, including shard packs'].map(benefit => (
					<View key={benefit} style={styles.benefit}>
						<Text style={styles.check}>✦</Text>
						<Text style={uiStyles.body}>{benefit}</Text>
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
								<ActionButton compact disabled label="Connect store" />
							</View>
						))}
					</View>
				:	null}
				<Text style={uiStyles.muted}>Pricing B: $1.99 monthly · $4.99 yearly · $14.99 permanent.</Text>
			</Card>
		</>
	);
}

function BlackMarket() {
	const [subtab, setSubtab] = useState<'magic' | 'shards'>('magic');
	const shards = useWorldStore(state => state.resourceStore.resources.shards);
	const buyBundle = useProductionSpecialStore(state => state.blackMarket.purchaseFixedBundle);
	const openSnackbox = useProductionSpecialStore(state => state.spells.openSnackbox);
	const remainingAds = useProductionSpecialStore(state => state.blackMarket.rewardedShardAdStacks);

	return (
		<>
			<PageIntro eyebrow="Shards & scrolls" title="Black Market" description="Choose a guaranteed resource bundle or check the odds before opening a Snackbox." />
			<TabStrip
				tabs={[
					{ id: 'magic', label: 'Magic Spells' },
					{ id: 'shards', label: 'Shard Conversions' },
				]}
				value={subtab}
				onChange={setSubtab}
			/>
			<Card accent="gold">
				<SectionTitle title={`${formatDecimal(shards)} Crimson Shards`} detail={subtab === 'magic' ? 'Snackbox odds are shown before every purchase.' : `${remainingAds}/${REWARDED_SHARD_AD.maxStacks} ad charges · one returns every three real-time hours.`} />
			</Card>
			{subtab === 'magic' ?
				<>
					<View style={styles.marketGrid}>
						{SPELL_SNACKBOXES.map(box => (
							<Card key={box.id}>
								<SectionTitle title={box.name} detail={`${box.minimumRolls}–${box.maximumRolls} rolls · ${box.shardCost} shards`} />
								<Text style={uiStyles.muted}>
									Standard odds:{' '}
									{Object.entries(box.standardWeights)
										.map(([size, weight]) => `S${size} ${weight}%`)
										.join(' · ')}
								</Text>
								<ActionButton cue="purchase" label={`Open Snackbox for ${box.shardCost} ◆`} onPress={() => openSnackbox(box.id).length > 0} />
							</Card>
						))}
					</View>
					<Text style={styles.disclosure}>Randomized rewards • Exact probabilities displayed • No guaranteed monetary value</Text>
				</>
			:	<>
					<Card accent="gold">
						<SectionTitle title="Watch an ad" detail={`${remainingAds}/${REWARDED_SHARD_AD.maxStacks} charges available · refills online or offline`} />
						<Text style={styles.planPrice}>+{REWARDED_SHARD_AD.shards} ◆</Text>
						<ActionButton disabled label={remainingAds > 0 ? 'Ad provider required' : 'Next charge in under 3 hours'} />
					</Card>
					<View style={styles.marketGrid}>
						{FIXED_MARKET_BUNDLES.map(bundle => (
							<Card key={bundle.id}>
								<SectionTitle title={bundle.id.replaceAll('-', ' ')} detail={`${bundle.spellCount} Large ${bundle.spellType.replaceAll('-', ' ')} spells`} />
								<Text style={styles.planPrice}>{bundle.shardCost} ◆</Text>
								<ActionButton cue="purchase" label="Trade shards" onPress={() => buyBundle(bundle.id)} />
							</Card>
						))}
					</View>
					<SectionTitle title="Buy Crimson Shards" detail="Checkout activates only after storefront and backend verification are configured." />
					<View style={styles.planGrid}>
						{SHARD_PACKS.map(pack => (
							<View key={pack.id} style={styles.plan}>
								<Text style={styles.planPeriod}>{pack.shards.toLocaleString()} shards</Text>
								<Text style={styles.planPrice}>{pack.displayPriceUsd}</Text>
								{'badge' in pack ? <Text style={uiStyles.muted}>{pack.badge}</Text> : null}
								<ActionButton compact disabled label="Store required" />
							</View>
						))}
					</View>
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
			:	<EmptyState icon="☷" title="The first page is blank" description="Complete a check-in and check-out to begin the chronicle." />}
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
						<SectionTitle title={`${unlockedCount} / ${ACHIEVEMENTS.length} achievements earned`} detail="Rewards are granted automatically when a tracked value reaches its target." />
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
								<Text style={styles.achievementIcon}>{unlocked ? '✦' : hidden ? '⌾' : '◇'}</Text>
								<Text numberOfLines={2} style={styles.achievementTitle}>
									{hidden ? 'Secret achievement' : achievement.title}
								</Text>
								<Text numberOfLines={3} style={uiStyles.muted}>
									{hidden ? 'Requirement and progress remain encrypted.' : achievement.description}
								</Text>
								{!hidden ? <><ProgressBar value={progressPercent} color={unlocked ? colors.gold : colors.violet} /><Text style={uiStyles.muted}>{formatDecimal(progress)} / {formatDecimal(achievement.target)} · +{achievement.shards} ◆</Text></> : <Text style={uiStyles.muted}>Reward encrypted</Text>}
							</View>
						);
					})}
					</View>
					{!shownAchievements.length ? <EmptyState icon="◇" title="No achievements in this view" description="Choose another filter to review the full archive." /> : null}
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
			:	<EmptyState icon="♢" title="No names carved in stone" description="May the graveyard remain quiet." />}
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

function SecretLogs() {
	const unlockedIds = useStatsStore(state => state.unlockedAchievementIds);
	const totalEnergy = useWorldStore(state => state.resourceStore.totalAllTime.energy);
	const milestone = milestoneForEnergy(totalEnergy);
	const logs = GOVERNMENT_LOGS.filter(log => milestone >= log.milestone);
	const recognizedAchievements = ACHIEVEMENTS.filter(achievement => unlockedIds.includes(achievement.id)).length;
	const nextLog = GOVERNMENT_LOGS.find(log => milestone < log.milestone);
	return (
		<>
			<PageIntro eyebrow="Government archive" title="Secret Logs" description="Each milestone reveals another part of the story." />
			<Card accent="violet">
				<SectionTitle title={`${logs.length} / ${GOVERNMENT_LOGS.length} files declassified`} detail={`${recognizedAchievements} / ${ACHIEVEMENTS.length} achievements recognized${nextLog ? ` · next file at Milestone ${milestoneLabel(nextLog.milestone)}` : ''}`} />
				<ProgressBar value={logs.length} max={GOVERNMENT_LOGS.length} color={colors.violet} label={`Archive clearance through Milestone ${milestoneLabel(milestone)}`} />
			</Card>
			{logs.map(log => (
				<Card key={log.id} accent="violet">
					<SectionTitle title={`⌾ ${log.title}`} detail={`Declassified at Milestone ${milestoneLabel(log.milestone)}`} />
					<Text style={uiStyles.body}>{log.body}</Text>
				</Card>
			))}
			{!logs.length ?
				<EmptyState icon="⌾" title="Encrypted" description="Reach milestones and secret achievements to decrypt the archive." />
			:	null}
		</>
	);
}
