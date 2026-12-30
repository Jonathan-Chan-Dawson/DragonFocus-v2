import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { SnackboxOdds } from '@/components/pages/archives/SnackboxOdds';
import { ChapterIndex } from '@/components/pages/tutorial/ChapterIndex';
import { TUTORIAL_CHAPTERS } from '@/components/pages/tutorial/tutorial-chapters';
import { styles } from '@/components/pages/tutorial/tutorial.styles';
import { CuePressable } from '@/components/ui/CuePressable';
import { ActionButton, Card, ProgressBar } from '@/components/ui/DragonUI';
import { DragonSprite, Scenery } from '@/components/ui/Scenery';
import { dragonTheme } from '@/constants/dragon-theme';
import { SPELL_SNACKBOXES } from '@/data/world-data/spell-snackboxes';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { colors } = dragonTheme;

export default function TutorialRoute() {
	const { chapter } = useLocalSearchParams<{ chapter?: string }>();
	const [index, setIndex] = useState(() => Math.max(0, TUTORIAL_CHAPTERS.findIndex(item => item.id === chapter)));
	const [contents, setContents] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const current = TUTORIAL_CHAPTERS[index];
	const last = index === TUTORIAL_CHAPTERS.length - 1;
	const close = () => router.canGoBack() ? router.back() : router.replace('/');
	const select = (position: number) => {
		setExpanded(false);
		setContents(false);
		setIndex(position);
	};
	return <SafeAreaView style={styles.safe}>
		<View style={styles.header}>
			<CuePressable accessibilityRole="button" accessibilityLabel="Close field guide" style={styles.close} onPress={close}>
				<ShellIcon name="close" color={colors.ink} />
			</CuePressable>
			<Text style={styles.headerTitle}>Field guide</Text>
			<CuePressable accessibilityRole="button" accessibilityState={{ expanded: contents }} style={styles.contents} onPress={() => setContents(!contents)}>
				<ShellIcon name={contents ? 'book' : 'grid'} color={colors.gold} size={16} />
				<Text style={styles.link}>{contents ? 'Resume' : 'Topics'}</Text>
			</CuePressable>
		</View>
		<ScrollView key={contents ? 'topics' : current.id} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
			{contents ? <ChapterIndex active={index} select={select} /> : <>
				<View style={styles.hero}>
					<Scenery dim />
					<View style={styles.copy}>
						<Text style={styles.kicker}>{current.label.toUpperCase()} · {index + 1}/{TUTORIAL_CHAPTERS.length}</Text>
						<Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{current.title}</Text>
					</View>
					{index === 0 ? <DragonSprite stage="egg" size={74} /> : <ShellIcon name={current.icon} color={colors.gold} size={36} />}
				</View>
				<ProgressBar value={index + 1} max={TUTORIAL_CHAPTERS.length} color={colors.gold} />
				<View style={styles.steps}>
					{current.steps.map(([label, body], i) => <View key={label} style={styles.step}>
						<View style={styles.badge}><Text style={styles.link}>{i + 1}</Text></View>
						<View style={styles.copy}>
							<Text style={styles.stepTitle}>{label}</Text>
							<Text style={styles.body}>{body}</Text>
						</View>
					</View>)}
				</View>
				{current.detail && <View style={styles.more}>
					<CuePressable accessibilityRole="button" accessibilityState={{ expanded }} style={styles.row} onPress={() => setExpanded(!expanded)}>
						<Text style={styles.label}>{current.detail[0]}</Text>
						<ShellIcon name={expanded ? 'up' : 'down'} size={17} color={colors.gold} />
					</CuePressable>
					{expanded && <Text style={styles.answer}>{current.detail[1]}</Text>}
				</View>}
				{current.id === 'snackboxes' && SPELL_SNACKBOXES.map(box => <Card key={box.id}>
					<Text style={styles.stepTitle}>{box.name} · {box.shardCost} Shards</Text>
					<SnackboxOdds box={box} />
				</Card>)}
				<View style={styles.nav}>
					{index > 0 && <ActionButton tone="quiet" label="Back" onPress={() => select(index - 1)} />}
					<View style={styles.copy}><ActionButton label={last ? 'Finish guide' : 'Next · ' + TUTORIAL_CHAPTERS[index + 1].label} onPress={last ? close : () => select(index + 1)} /></View>
				</View>
			</>}
		</ScrollView>
	</SafeAreaView>;
}
