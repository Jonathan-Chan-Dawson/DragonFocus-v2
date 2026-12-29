import { recordedHistory } from '@/features/earth/history';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useMemo } from 'react';

export function useEarthHistory() {
	const history = useProductivityStore(state => state.pomodoro.earthHistory);
	const records = useProductivityStore(state => state.pomodoro.focusHistory);
	return useMemo(() => history ?? recordedHistory(records), [history, records]);
}
