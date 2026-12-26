import { SurveyPage } from '@/components/features/surveys/SurveyPage';
import { useAppStore } from '@/store/useAppStore';
import { Redirect } from 'expo-router';

export default function CheckOutSurveyRoute() {
	if (!useAppStore(state => state.hasEntered)) return <Redirect href="/" />;
	return <SurveyPage kind="check-out" />;
}
