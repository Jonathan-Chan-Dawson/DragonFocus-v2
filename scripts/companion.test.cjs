const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { WORLD_CONSTANTS } = require('@/constants/world.constants');
const { nexusLine, savedLine, heartLine } = require('@/components/pages/lair/companion/voice');

const now = new Date(2026, 0, 1, 0, 1);
const line = context => nexusLine({ stage: 'egg', status: 'idle', focused: 0, checkIns: 0, recovering: false, ...context }, now);

test('every dragon stage has its own short, stable greeting', () => {
	const greetings = WORLD_CONSTANTS.dragonStages.map(({ id }) => line({ stage: id }));
	assert.equal(new Set(greetings).size, greetings.length);
	assert.ok(greetings.every(item => item.length > 0 && item.length < 60));
	assert.equal(line({}), line({ mood: 'a private custom mood' }));
});

test('a missed calendar day prompts a welcome, even across a year boundary', () => {
	assert.equal(line({ lastDay: '2025-12-31' }), line({}));
	assert.match(line({ lastDay: '2025-12-30', recovering: true }), /Welcome back/);
	assert.match(line({ recovering: true }), /one habit/);
	assert.match(line({ mood: 'drained', checkIns: 5 }), /slowly/);
	assert.match(line({ checkIns: 5 }), /5 check-ins/);
});

test('current activity takes priority over daily milestones and check-ins', () => {
	assert.match(line({ status: 'countdown-active', focused: 3600 }), /quiet/);
	assert.match(line({ status: 'countdown-break', focused: 3600 }), /Rest/);
	assert.match(line({ focused: 45 }), /little spark/);
	assert.match(line({ focused: 61 }), /One minute/);
	assert.match(line({ focused: 1501, checkIns: 4 }), /25 minutes/);
	assert.match(line({ focused: 3600 }), /hour/);
});

test('saved lines recognize steps without claiming an entire goal was finished', () => {
	const record = Object.freeze({ seconds: 40, mode: 'timer' });
	assert.match(savedLine(record, 1), /first session/);
	assert.match(savedLine(record, 2), /tiny spark/);
	assert.match(savedLine({ ...record, mode: 'wall' }, 2), /wall/);
	assert.match(savedLine({ ...record, completedSteps: 1 }, 2), /checkmark/);
	assert.match(savedLine({ ...record, completedSteps: 2 }, 2), /2 steps/);
});

test('the Heart answers according to charge and cycles only on taps', () => {
	assert.match(heartLine('egg', 0, 50, 1), /Quiet/);
	assert.match(heartLine('egg', 50, 50, 1), /rumble/);
	assert.equal(heartLine('egg', 23, 50, 2), line({}));
	assert.equal(heartLine('egg', 23, 50, 4), heartLine('egg', 23, 50, 1));
});
