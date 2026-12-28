import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';

export default function Index() {
	const hasEntered = useAppStore(state => state.hasEntered);
	const active = useProductivityStore(state => state.pomodoro.status !== 'idle');
	if (active && hasEntered) return <Redirect href="/focus-session" />;
	return <Redirect href={hasEntered ? '/(_tabs)/earth?tab=command' : '/landing'} />;
}
