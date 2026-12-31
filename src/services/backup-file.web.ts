import { maxBytes } from './backup';

export async function exportFile(text: string, name: string) {
	const file = new Blob([text], { type: 'application/json' });
	if (file.size > maxBytes) throw Error('Backup exceeds 12 MB.');
	const a = document.createElement('a');
	a.href = URL.createObjectURL(file);
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

export function chooseFile() {
	return new Promise<string | undefined>((resolve, reject) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = '.json,application/json';
		input.oncancel = () => resolve(undefined);
		input.onchange = async () => {
			const file = input.files?.[0];
			if (!file) return resolve(undefined);
			if (file.size > maxBytes) return reject(Error('Choose a backup under 12 MB.'));
			try { resolve(await file.text()); } catch (error) { reject(error); }
		};
		input.click();
	});
}

export async function restart() { window.location.replace('/'); }
