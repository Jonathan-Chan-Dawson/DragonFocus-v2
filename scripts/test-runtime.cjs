const { registerHooks } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const ts = require('typescript');
const src = path.resolve('src');
// Match the Expo production runtime when exercising stores in Node.
globalThis.__DEV__ = false;
registerHooks({
	resolve(id, context, next) {
		if (id === 'expo-audio') return { shortCircuit: true, url: 'mock:audio' };
		if (id.startsWith('@/assets/audio/') && id.endsWith('.mp3')) {
			const file = path.resolve(id.slice(2));
			if (!fs.statSync(file).size) throw Error('Empty audio file ' + file);
			return { shortCircuit: true, url: 'mock:' + id };
		}
		if (id === '@react-native-async-storage/async-storage') return { shortCircuit: true, url: 'mock:storage' };
		if (id.startsWith('@/') || (id.startsWith('.') && context.parentURL?.endsWith('.ts'))) {
			const base = id.startsWith('@/') ? path.join(src, id.slice(2)) : path.resolve(path.dirname(fileURLToPath(context.parentURL)), id);
			const file = [base + '.ts', path.join(base, 'index.ts')].find(name => fs.existsSync(name));
			if (file) return { shortCircuit: true, url: pathToFileURL(file).href };
		}
		return next(id, context);
	},
	load(url, context, next) {
		if (url === 'mock:audio') return { shortCircuit: true, format: 'commonjs', source: 'module.exports = {};' };
		if (url.startsWith('mock:@/assets/audio/')) return { shortCircuit: true, format: 'commonjs', source: 'module.exports = ' + JSON.stringify(url) };
		if (url === 'mock:storage') return { shortCircuit: true, format: 'commonjs', source: 'module.exports = { getItem: () => null, setItem() {}, multiSet(entries) { for (const row of entries) this.setItem(...row); }, removeItem() {}, multiRemove() {} };' };
		if (!url.endsWith('.ts')) return next(url, context);
		const source = ts.transpileModule(fs.readFileSync(fileURLToPath(url), 'utf8'), {
			compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
		}).outputText;
		return { shortCircuit: true, format: 'commonjs', source };
	},
});
