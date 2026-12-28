import { ShellIcon } from '@/components/app-shell/ShellIcon';
import { CuePressable } from '@/components/ui/CuePressable';
import { dragonTheme } from '@/constants/dragon-theme';
import { isHardMode } from '@/data/calculations/formula-resources';
import { ToggleRow } from '@/components/pages/options/SettingsControls';
import { ActionButton, Card, Chip, PageIntro, SectionTitle } from '@/components/ui/DragonUI';
import { DEFAULT_GOAL_CATEGORIES, type SurveyQuestionId } from '@/store/store-productivity/createSurveyPreferencesSlice';
import { useProductivityStore } from '@/store/store-productivity/_useProductivityStore';
import { useAppStore } from '@/store/useAppStore';
import { useWorldStore } from '@/store/store-world/_useWorldStore';
import { useState } from 'react';
import { Switch, Text, TextInput, View } from 'react-native';
import { styles } from './options.styles';

const QUESTION_LABELS: Record<SurveyQuestionId, string> = {
	mood: 'Mood',
	'create-habit': 'Create a habit',
	'create-task': 'Create a task',
	'review-goals': 'Edit / review goals',
	advice: 'Advice',
	journal: 'Journal',
};

export function SurveySettings() {
	const required = useWorldStore(state => isHardMode(state.optionsStore.gameMode));
	const requireCheckIn = useAppStore(state => state.requireDailyCheckIn);
	const setRequireCheckIn = useAppStore(state => state.setRequireDailyCheckIn);
	const requireCheckOut = useAppStore(state => state.requireDailyCheckOut);
	const setRequireCheckOut = useAppStore(state => state.setRequireDailyCheckOut);
	const preferences = useProductivityStore(state => state.surveyPreferences);
	return (
		<>
			<PageIntro centered title="Your surveys" description="Choose which prompts appear and in what order." />
			<Card accent="gold">
				<SectionTitle centered title="Daily requirements" detail={required ? 'Hard and Hard+ require both surveys. Your choices for other modes are saved.' : undefined} />
				<ToggleRow label="Require daily check-in" detail="Complete today’s check-in to unlock Lair features." value={required || requireCheckIn} disabled={required} onChange={setRequireCheckIn} />
				<ToggleRow label="Require daily check-out" detail="Complete today’s check-out to open the Lair." value={required || requireCheckOut} disabled={required} onChange={setRequireCheckOut} />
			</Card>
			<Card>
				<SectionTitle centered title="Survey style" />
				<ToggleRow label="Open guided surveys" detail="Take time for each prompt, advice and quotes. Switch to Quick for a single page." value={preferences.guidedByDefault} onChange={preferences.setGuidedByDefault} />
				<SectionTitle centered title="Questions" detail="Quick uses your task, goal review, mood and journal choices. Guided also follows this order." />
				{preferences.questionOrder.map((question, index) => (
					<View key={question} style={styles.orderRow}>
						<Text style={styles.orderIndex}>{index + 1}</Text>
						<Text style={styles.orderLabel}>{QUESTION_LABELS[question]}</Text>
						<Switch accessibilityLabel={QUESTION_LABELS[question]} value={preferences.enabledQuestions[question]}
							trackColor={{ true: dragonTheme.colors.crimson, false: dragonTheme.colors.lineStrong }}
							onValueChange={enabled => preferences.setQuestionEnabled(question, enabled)} />
						{([-1, 1] as const).map(direction => {
							const up = direction === -1;
							const disabled = up ? index === 0 : index === preferences.questionOrder.length - 1;
							return (
								<CuePressable key={direction} accessibilityRole="button" disabled={disabled} style={styles.move}
									accessibilityLabel={`Move ${QUESTION_LABELS[question]} ${up ? 'up' : 'down'}`}
									onPress={() => preferences.moveQuestion(question, direction)}>
									<ShellIcon name={up ? 'up' : 'down'} size={18} color={disabled ? dragonTheme.colors.lineStrong : dragonTheme.colors.gold} />
								</CuePressable>
							);
						})}
					</View>
				))}
			</Card>
			<EditableOptions
				title="Goal categories"
				detail="Pillars of Archetypes remain fixed; custom categories can be added or removed."
				fixed={[...DEFAULT_GOAL_CATEGORIES]}
				items={preferences.customGoalCategories}
				placeholder="New category"
				onAdd={preferences.addGoalCategory}
				onRemove={preferences.removeGoalCategory}
			/>
			<EditableOptions title="Survey emotions" detail="These choices appear in mood questions." items={preferences.emotions} placeholder="New emotion" onAdd={preferences.addEmotion} onRemove={preferences.removeEmotion} />
			<EditableOptions title="Advice & quote categories" detail="Choose the themes available to check-in and check-out advice." items={preferences.adviceCategories} placeholder="New advice category" onAdd={preferences.addAdviceCategory} onRemove={preferences.removeAdviceCategory} />
			<Card>
				<SectionTitle centered title="Quotes" detail="Choose one to three quotes and whether they appear at the start or end of a survey." />
				<View style={styles.choices}>{([1, 2, 3] as const).map(count => <Chip key={count} label={`${count} quote${count === 1 ? '' : 's'}`} selected={preferences.quoteCount === count} onPress={() => preferences.setQuoteCount(count)} />)}</View>
				<View style={styles.choices}>{(['start', 'end'] as const).map(position => <Chip key={position} label={`At ${position}`} selected={preferences.quotePosition === position} onPress={() => preferences.setQuotePosition(position)} />)}</View>
			</Card>
		</>
	);
}

function EditableOptions({ title, detail, fixed = [], items, placeholder, onAdd, onRemove }: { title: string; detail: string; fixed?: string[]; items: string[]; placeholder: string; onAdd: (value: string) => boolean; onRemove: (value: string) => void }) {
	const [draft, setDraft] = useState('');
	const add = () => {
		if (onAdd(draft)) setDraft('');
	};
	return (
		<Card>
			<SectionTitle centered title={title} detail={detail} />
			<View style={styles.choices}>
				{fixed.map(item => <Chip key={item} label={item} locked />)}
				{items.map(item => <Chip key={item} label={`${item} ×`} onPress={() => onRemove(item)} />)}
			</View>
			<View style={styles.inputRow}>
				<TextInput accessibilityLabel={placeholder} placeholderTextColor={dragonTheme.colors.muted} value={draft} onChangeText={setDraft} onSubmitEditing={add} returnKeyType="done" placeholder={placeholder} style={styles.input} />
				<ActionButton compact label="Add" disabled={!draft.trim()} onPress={add} />
			</View>
		</Card>
	);
}
