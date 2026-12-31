import { File, Paths } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { reloadAppAsync } from 'expo';
import { maxBytes } from './backup';

export async function exportFile(text: string, name: string) {
	if (!await isAvailableAsync()) throw Error('Sharing is unavailable on this device.');
	const file = new File(Paths.cache, name);
	try {
		file.create({ overwrite: true });
		file.write(text);
		if (file.size > maxBytes || await file.text() !== text) throw Error('Could not verify this file.');
		await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save Dragon Focus backup' });
	} finally {
		if (file.exists) file.delete();
	}
}

export async function chooseFile() {
	const result = await getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
	if (result.canceled) return;
	const file = new File(result.assets[0].uri);
	if (file.size > maxBytes) throw Error('Choose a backup under 12 MB.');
	return file.text();
}

export const restart = () => reloadAppAsync('Restore Dragon Focus save');
