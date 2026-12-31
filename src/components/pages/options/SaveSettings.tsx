import { useEffect, useState, useSyncExternalStore } from 'react';
import { Text, View } from 'react-native';
import { ActionButton, Card, SectionTitle, uiStyles } from '@/components/ui/DragonUI';
import { encodeBackup, readBackup, restoreBackup, undoPreview } from '@/services/backup';
import { chooseFile, exportFile, restart } from '@/services/backup-file';
import { hasSaveError, watchSaveErrors } from '@/store/persistence';
import { formatDecimal } from '@/utils/decimal';

export function SaveSettings() {
	const [pending, setPending] = useState<ReturnType<typeof readBackup>>();
	const [undo, setUndo] = useState(false);
	const [busy, setBusy] = useState(false);
	const [note, setNote] = useState('');
	const failed = useSyncExternalStore(watchSaveErrors, hasSaveError, () => false);
	useEffect(() => { void undoPreview().then(value => setUndo(!!value)).catch(() => setNote('Recovery copy unavailable.')); }, []);
	async function run(action: () => Promise<void>) {
		if (busy) return;
		setBusy(true);
		setNote('');
		try { await action(); }
		catch (error) { setNote(error instanceof Error ? error.message : 'Try again with more free space.'); }
		finally { setBusy(false); }
	}
	return <Card>
		<SectionTitle title={pending ? 'Replace this save?' : 'Save backup'} detail={pending
			? 'Close other Dragon Focus tabs first. Your current save becomes the undo copy.'
			: 'Includes goals and private journal entries. Keep the file somewhere safe.'} />
		{failed && <Text accessibilityRole="alert" style={uiStyles.body}>Saving failed. Free up space or export now.</Text>}
		{pending ? <>
			<Text style={uiStyles.body}>{new Date(pending.stamp).toLocaleString()} · {formatDecimal(pending.energy)} lifetime Energy · {pending.sessions} sessions</Text>
			<ActionButton tone="danger" disabled={busy} label="Replace & restart" onPress={() => run(async () => {
				await restoreBackup(pending);
				setNote('Restored. Reopen Dragon Focus now.');
				await restart();
			})} />
			<ActionButton tone="quiet" disabled={busy} label="Cancel" onPress={() => { setPending(undefined); setNote(''); }} />
		</> : <>
			<View style={uiStyles.wrap}>
				<ActionButton disabled={busy} label="Export save" onPress={() => run(async () => {
					const text = encodeBackup();
					readBackup(text);
					await exportFile(text, 'dragon-focus-' + Date.now() + '.json');
					setNote('Check that the file was saved before leaving.');
				})} />
				<ActionButton disabled={busy} tone="secondary" label="Import save" onPress={() => run(async () => {
					const text = await chooseFile();
					if (text !== undefined) setPending(readBackup(text));
				})} />
			</View>
			{undo && <ActionButton tone="quiet" disabled={busy} label="Review previous save" onPress={() => run(async () => setPending(await undoPreview()))} />}
		</>}
		{!!note && <Text accessibilityLiveRegion="polite" style={uiStyles.muted}>{note}</Text>}
	</Card>;
}
