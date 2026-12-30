import { ActionButton, Card, Chip, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { useDevelopmentStore } from '@/store/store-development/_useDevelopmentStore';
import { clearTestClock, setTestSpeed, speeds, useTestClock } from '@/store/store-development/test-clock';
import { liveGrowth, projectBalance } from '@/store/store-development/balance-preview';
import { settleProgress } from '@/store/progress-clock';
import { formatDecimal } from '@/utils/decimal';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { TemporaryCheats } from './TemporaryCheats';

const duration = (s: number) => Math.floor(s / 3600) + 'h ' + Math.floor(s / 60 % 60) + 'm ' + Math.floor(s % 60) + 's';
function LiveClock() {
	const { real, played, focused, speed } = useTestClock();
	return <Card accent="crimson">
		<SectionTitle title="Live clock" detail="Advances this save, including the timer, production and dragon age. Calendar dates and device alerts stay on real time. Backgrounding restores ×1." />
		<Choices name="Foreground speed" values={[...speeds]} current={speed} set={value => { settleProgress(); setTestSpeed(value); }} label={n => '×' + n} />
		<Text style={uiStyles.body}>Accelerated play · {duration(played)}{'\n'}Active focus · {duration(focused)}{'\n'}Real elapsed · {duration(real)}</Text>
		<Text style={uiStyles.muted}>Only accelerated intervals are counted here. Save a session to add it to your records.</Text>
		<ActionButton tone="quiet" label="Stop and clear counters" onPress={() => { settleProgress(); clearTestClock(); }} />
	</Card>;
}

function Choices({ name, values, current, set, label = String }: { name: string; values: number[]; current: number; set: (n: number) => void; label?: (n: number) => string }) {
	return <View style={{ gap: 6 }}>
		<Text style={uiStyles.muted}>{name}</Text>
		<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{values.map(n => <Chip key={n} label={label(n)} selected={n === current} onPress={() => set(n)} />)}</View>
	</View>;
}

export function DeveloperSettings() {
	const enabled = useDevelopmentStore(state => state.temporaryCheats.enabled);
	const [live, showLive] = useState(enabled);
	return <>
		<View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
			<Chip label="Balance lab" selected={!live} onPress={() => { settleProgress(); setTestSpeed(1); showLive(false); }} />
			<Chip label="Current save" selected={live} onPress={() => showLive(true)} />
		</View>
		{live ? <>{enabled && <LiveClock />}<TemporaryCheats /></> : <BalanceLab />}
	</>;
}

function BalanceLab() {
	const [days, horizon] = useState(365);
	const [minutes, length] = useState(25);
	const [sessions, count] = useState(4);
	const [members, size] = useState(15);
	const [growth, price] = useState(3);
	const [income, budget] = useState<number>(1e8);
	const [base, test] = useMemo(() => [liveGrowth, growth].map(g => projectBalance(days, sessions, minutes, members, g, income)), [days, sessions, minutes, members, growth, income]);
	return <>
		<Card accent="gold">
			<SectionTitle title="Resonance lab" detail="Instant projection for one Fuser. This calculator never changes your save." />
			<Choices name="Days" values={[1, 30, 365, 1825]} current={days} set={horizon} />
			<Choices name="Sessions per day" values={[1, 2, 4, 8]} current={sessions} set={count} />
			<Choices name="Minutes per session" values={[5, 25, 50, 90]} current={minutes} set={length} />
			<Choices name="Pantheon members" values={[0, 5, 15, 27]} current={members} set={size} />
			<Choices name="Daily Dark Energy" values={[1e5, 1e7, 1e8, 1e12]} current={income} set={n => budget(n)} label={n => formatDecimal(n)} />
			<Choices name="Test price growth" values={[1.2, 2, 3, 5, 7, 10]} current={growth} set={price} label={n => '×' + n} />
			<Text style={uiStyles.body}>Play · {duration(test.played)}{'\n'}Focus · {duration(test.focused)}{'\n'}Breaks · {duration(test.played - test.focused)}</Text>
			{[base, test].map((row, i) => <View key={i}>
				<Text style={uiStyles.body}>{i ? 'Test ×' + growth : 'Live ×' + liveGrowth} · Level {row.level}</Text>
				<Text style={uiStyles.muted}>{formatDecimal(row.energy)} Energy · {formatDecimal(row.perHour)} per focus hour</Text>
			</View>)}
			<Text style={uiStyles.muted}>Buys Resonance before each day. Each session starts cold and charges toward 100. Counts five-minute breaks between sessions. Excludes break income, other upgrades, resets and offline time.</Text>
		</Card>
	</>;
}
