const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createDragonServer } = require('../server/dragon/index.cjs');
require('./test-runtime.cjs');
const { WORLD_CONSTANTS } = require('@/constants/world.constants');

const context = { stage: 'hatchling', mood: 'calm', event: 'focus' };
const origin = 'http://localhost:4185';

async function start(t, fetchProvider) {
	const options = fetchProvider ? { apiKey: 'fake-test-key', fetchProvider } : {};
	const server = createDragonServer(options).listen(0, '127.0.0.1');
	await once(server, 'listening');
	t.after(() => server.close());
	const url = 'http://127.0.0.1:' + server.address().port + '/dragon';
	return (body = context, headers = {}, method = 'POST') => fetch(url, {
		method,
		headers: { 'Content-Type': 'application/json', ...headers },
		body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
	});
}

test('local dragon responds without a key and allows only the preview origins', async t => {
	const request = await start(t);
	for (const allowed of [origin, 'http://127.0.0.1:4174']) {
		const preflight = await request(context, { origin: allowed }, 'OPTIONS');
		assert.equal(preflight.status, 204);
		assert.equal(preflight.headers.get('access-control-allow-origin'), allowed);
	}
	assert.equal((await request(context, { origin: 'https://example.org' })).status, 403);
	const reply = await request(context, { origin });
	assert.equal(reply.headers.get('access-control-allow-origin'), origin);
	const { message, source } = await reply.json();
	assert.equal(source, 'local');
	assert.match(message, /focus/);
});

test('accepts every stage of the game and all dialogue events', async t => {
	const moods = ['calm', 'restless', 'furious'];
	const events = ['greeting', 'focus', 'rest'];
	for (const [index, stage] of WORLD_CONSTANTS.dragonStages.entries()) {
		const request = await start(t);
		const response = await request({ stage: stage.id, mood: moods[index % 3], event: events[index % 3] });
		assert.equal(response.status, 200);
		assert.ok((await response.json()).message);
	}
});

test('rejects invalid requests before sending anything to the provider', async t => {
	const provider = t.mock.fn();
	const request = await start(t, provider);
	for (const body of ['{', null, {}, { ...context, name: 'private' }, { ...context, stage: 'other' },
		{ ...context, mood: 3 }, { ...context, event: ['focus'] }, { ...context, event: 'constructor' }]) {
		assert.equal((await request(body)).status, 400);
	}
	assert.equal((await request('x'.repeat(513))).status, 413);
	assert.equal((await request(context, { 'Content-Type': 'text/plain' })).status, 415);
	assert.equal((await request(context, {}, 'GET')).status, 405);
	assert.equal(provider.mock.callCount(), 0);
});

test('sends only validated game context, reads Responses output and limits repeated requests', async t => {
	const message = 'I’ll guard the gate.';
	const provider = t.mock.fn(async () => Response.json({
		status: 'completed',
		output: [{ type: 'reasoning' }, { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: message }] }],
	}));
	const request = await start(t, provider);
	assert.deepEqual(await (await request()).json(), { source: 'openai', message });
	const [url, options] = provider.mock.calls[0].arguments;
	assert.equal(url, 'https://api.openai.com/v1/responses');
	assert.equal(options.headers.Authorization, 'Bearer fake-test-key');
	assert.ok(options.signal instanceof AbortSignal);
	const payload = JSON.parse(options.body);
	assert.equal(payload.store, false);
	assert.deepEqual(JSON.parse(payload.input), context);
	for (let i = 1; i < 10; i++) assert.equal((await request()).status, 200);
	assert.equal((await request()).status, 429);
	assert.equal(provider.mock.callCount(), 10);
});

test('provider errors and unusable text stay private', async t => {
	const provider = [
		() => { throw Error('private provider error'); },
		() => new Response('private', { status: 401 }),
		() => Response.json({ status: 'incomplete' }),
		() => Response.json({ status: 'completed', output: [
			{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'x'.repeat(161) }] },
		] }),
	];
	const request = await start(t, () => provider.shift()());
	while (provider.length) {
		const reply = await request();
		assert.equal(reply.status, 502);
		assert.deepEqual(await reply.json(), { error: 'Dragon unavailable' });
	}
});
