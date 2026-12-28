import type { SurveyStoreState } from '@/store/store-productivity/createSurveySlice';

/** Check-out already archives the session. Keep a completed check-in visible until then. */
export function journalEntries({ activeSession, archived, checkInCompleted, checkOutCompleted }: Pick<SurveyStoreState, 'activeSession' | 'archived' | 'checkInCompleted' | 'checkOutCompleted'>) {
	if (!checkInCompleted || checkOutCompleted || !activeSession.checkIn || archived[0]?.id === activeSession.id) return archived;
	// Harvest can stage counters before the user completes check-out.
	return [{ ...activeSession, checkOut: undefined }, ...archived];
}
