import { useState } from 'react';
import { Text, View } from 'react-native';
import { ActionButton, uiStyles } from '@/components/ui/DragonUI';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useCompanionName } from './useCompanion';

const endpoint = process.env.EXPO_PUBLIC_DRAGON_API_URL;

function context() {
	const { dragonStore, resourceStore } = useWorldStore.getState();
	const band = dragonStore.getFuryBand();
	const { status, focusHistory } = useProductivityStore.getState().pomodoro;
	return {
		stage: resourceStore.dragon.stage,
		mood: band === 'angry' ? 'restless' : band === 'critical' || band === 'supernova' ? 'furious' : 'calm',
		event: status === 'countdown-break' ? 'rest' : focusHistory.length ? 'focus' : 'greeting',
	};
}

export function DragonInsight() {
	const name = useCompanionName();
	const [open, setOpen] = useState(false);
	const [pending, setPending] = useState(false);
	const [reply, setReply] = useState('');
	if (!name || !endpoint || !/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(endpoint)) return null;

	async function ask(url: string) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 8000);
		setPending(true);
		try {
			const response = await fetch(url, {
				method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(context()),
				credentials: 'omit', signal: controller.signal,
			});
			if (!response.ok) throw new Error();
			const data = await response.json();
			if (typeof data.message !== 'string' || !data.message.trim() || data.message.length > 160) throw new Error();
			setReply((data.source === 'openai' ? 'AI' : 'Local') + ' · ' + data.message);
		} catch {
			setReply('Offline · I’m still here. Let’s take one small step together.');
		} finally {
			clearTimeout(timer);
			setPending(false);
		}
	}

	if (!open) return <ActionButton compact tone="quiet" label={'Ask ' + name} onPress={() => setOpen(true)} />;
	return <View style={{ gap: 8 }}>
		<Text accessibilityLiveRegion="polite" style={reply ? uiStyles.body : uiStyles.muted}>
			{reply || 'Send your dragon’s stage, fury mood and focus or rest status to the dialogue server. It may use AI. Your notes and task names stay private.'}
		</Text>
		<View style={uiStyles.wrap}>
			{!reply && <ActionButton compact disabled={pending} label={pending ? 'Listening…' : 'Request a reply'} onPress={() => ask(endpoint)} />}
			<ActionButton compact tone="quiet" disabled={pending} label="Close" onPress={() => { setOpen(false); setReply(''); }} />
		</View>
	</View>;
}
