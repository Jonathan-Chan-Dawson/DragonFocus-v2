import type { PomodoroStatus } from '@/store/store-productivity/createPomodoroSlice';
import { localDay, type FocusRecord } from '@/store/store-productivity/focus-history';
import type { DragonStage } from '@/types/world.types';

const greeting: Record<DragonStage, string> = {
	egg: 'Three knocks. Was that you, on the other side?',
	hatchling: 'The river sounds different outside the shell.',
	dragonet: 'I know which window is yours now.',
	juvenile: 'I can land on the roof without waking Mara.',
	'young-adult': 'I found a warm ledge big enough for two.',
	'grown-adult': 'I’ll guard the door while you work.',
	'apex-adult': 'From up here the river looks like a loose thread.',
	'elder-dragon': 'I still remember how the key turned in that door.',
	'sovereign-dragon': 'The throne can wait. I want to see the lights.',
	'great-wyrm': 'A whole year, and that kitchen lamp still burns.',
	'heart-of-chaos': 'Can you hear me under all that thunder?',
	'absolute-chaos-overlord': 'I can hear a smaller sky inside this one.',
};

type Context = {
	stage: DragonStage;
	status: PomodoroStatus;
	focused: number;
	lastDay?: string;
	session?: { record: FocusRecord; count: number };
	mood?: string;
	checkIns: number;
	recovering: boolean;
};

export function nexusLine({ stage, status, focused, lastDay, session, mood, checkIns, recovering }: Context, now: Date) {
	if (status === 'countdown-break') return 'My turn to keep watch. Rest a little.';
	if (status !== 'idle') return 'I’ll keep the cave quiet.';
	if (session && session.record.date === localDay(now)) return savedLine(session.record, session.count);
	if (focused >= 3600) return 'An hour together today. Time to stretch?';
	if (focused >= 60) {
		const minutes = Math.floor(focused / 60);
		return minutes === 1 ? 'One minute together. A spark already.' : `${minutes} minutes today. I counted every one.`;
	}
	if (focused > 0) return 'A little spark! Let’s keep it warm.';
	if (lastDay && lastDay < localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) {
		return 'Welcome back. I kept your spot warm.';
	}
	if (['tired', 'sleepy', 'drained', 'down', 'sad', 'despair', 'anxious', 'uneasy'].includes(mood ?? '')) {
		return 'We can take it slowly. I’m right here.';
	}
	if (recovering) return 'We can pick up one habit at a time.';
	if (checkIns >= 3) return `${checkIns} check-ins in a row. I know your footsteps.`;
	if (mood === 'excited') return 'I feel it too. Look at all these sparks!';
	return greeting[stage];
}

export function savedLine(record: FocusRecord, count: number) {
	const steps = record.completedSteps ?? 0;
	if (steps > 0) return steps === 1 ? 'I heard that checkmark all the way down here.' : `${steps} steps! I tapped along with each one.`;
	if (record.mode === 'wall') return 'A quiet room. One wall. Two of us listening.';
	if (count === 1) return 'Our first session. I’m keeping this spark.';
	if (record.seconds < 60) return 'Even a tiny spark glows in here.';
	const minutes = Math.floor(record.seconds / 60);
	const time = minutes + (minutes === 1 ? ' minute' : ' minutes');
	return [
		'The river held your reflection for ' + time + '.',
		time + ' on the meter. They missed the light under the door.',
		'I counted ' + time + ' between the bells.',
		'For ' + time + ' I could hear the city breathe.',
	][count % 4];
}

export function heartLine(stage: DragonStage, charge: number, maximum: number, taps: number) {
	if (taps % 3 === 2) return greeting[stage];
	if (taps % 3 === 0) return 'That second beat? That’s me tapping back.';
	if (charge <= 0) return 'Quiet in here. Sit with me a while.';
	if (charge >= maximum) return 'Feel that rumble? The whole cave can hear it.';
	return 'Put a hand here. Can you feel the beat?';
}
