const { createServer } = require('node:http');

const stages = [
	'egg', 'hatchling', 'dragonet', 'juvenile', 'young-adult', 'grown-adult', 'apex-adult',
	'elder-dragon', 'sovereign-dragon', 'great-wyrm', 'heart-of-chaos', 'absolute-chaos-overlord',
];
const lines = {
	greeting: 'I kept an ember warm for you. What shall we kindle today?',
	focus: 'One tiny spark at a time. I’ll guard the lair while you focus.',
	rest: 'Even dragons fold their wings. Let’s take a breather.',
};

function validContext(value) {
	return value !== null && typeof value === 'object' && Object.keys(value).length === 3
		&& stages.includes(value.stage) && ['calm', 'restless', 'furious'].includes(value.mood)
		&& typeof value.event === 'string' && Object.hasOwn(lines, value.event);
}

async function generateLine(context, apiKey, fetchProvider) {
	const response = await fetchProvider('https://api.openai.com/v1/responses', {
		method: 'POST',
		headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
		signal: AbortSignal.timeout(6000),
		body: JSON.stringify({
			model: 'gpt-5.4-mini',
			store: false,
			max_output_tokens: 96,
			instructions: 'You are a friendly dragon in Dragon Focus. Speak to your keeper in one playful English line under 140 characters. Reflect your stage and mood. Greet them, encourage focus, or invite rest according to the event. No guilt, threats, promises of rewards, links, or formatting.',
			input: JSON.stringify(context),
		}),
	});
	if (!response.ok) {
		await response.body?.cancel();
		return null;
	}
	const result = await response.json();
	if (result.status !== 'completed') return null;
	const message = result.output.find(item => item.type === 'message' && item.role === 'assistant');
	const text = message?.content.find(part => part.type === 'output_text')?.text.trim();
	return text && text.length <= 160 && !/[\r\n]/.test(text) ? text : null;
}

function createDragonServer({ apiKey, fetchProvider = fetch } = {}) {
	// One shared budget for the loopback server, including simultaneous requests.
	const recent = [];
	return createServer({ requestTimeout: 10000, headersTimeout: 5000 }, async (req, res) => {
		function send(status, body) {
			res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin' });
			res.end(JSON.stringify(body));
		}
		if (req.url !== '/dragon') return send(404, { error: 'Not found' });
		const origin = req.headers.origin;
		if (origin !== undefined) {
			if (!/^http:\/\/(localhost|127\.0\.0\.1):(4185|4174)$/.test(origin)) return send(403, { error: 'Origin denied' });
			res.setHeader('Access-Control-Allow-Origin', origin);
		}
		if (req.method === 'OPTIONS') {
			res.setHeader('Access-Control-Allow-Methods', 'POST');
			res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
			return send(204);
		}
		if (req.method !== 'POST') return send(405, { error: 'POST required' });
		if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
			return send(415, { error: 'JSON required' });
		}

		let context;
		try {
			let body = '';
			let bytes = 0;
			for await (const chunk of req) {
				bytes += chunk.length;
				if (bytes > 512) return send(413, { error: 'Body too large' });
				body += chunk.toString();
			}
			context = JSON.parse(body);
		} catch {
			return send(400, { error: 'Invalid JSON' });
		}
		if (!validContext(context)) return send(400, { error: 'Invalid dragon context' });
		const now = Date.now();
		while (recent.length && recent[0] <= now - 60000) recent.shift();
		if (recent.length >= 10) return send(429, { error: 'Try again later' });
		recent.push(now);

		if (!apiKey) return send(200, { source: 'local', message: lines[context.event] });
		const message = await generateLine(context, apiKey, fetchProvider).catch(() => null);
		if (!message) return send(502, { error: 'Dragon unavailable' });
		send(200, { source: 'openai', message });
	});
}

if (require.main === module) {
	const apiKey = process.env.OPENAI_API_KEY?.trim();
	createDragonServer({ apiKey }).listen(4190, '127.0.0.1', () => {
		console.log('Dragon listening at http://127.0.0.1:4190/dragon (' + (apiKey ? 'OpenAI' : 'local') + ')');
	});
}

module.exports = { createDragonServer };
