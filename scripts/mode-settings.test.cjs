const { beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');

const { appStoreSlices: stores } = require('@/store/useAppStore');
const { modeTimerOptions, requestModeChange, requestDragonDeath } = require('@/components/pages/options/mode-actions');
const options = () => stores.world.getState().optionsStore;
const alive = () => stores.world.getState().resourceStore.dragon.isAlive;

beforeEach(() => {
	for (const store of Object.values(stores)) store.setState(store.getInitialState(), true);
	stores.world.getState().dragonStore.spawnDragon('Nova');
	stores.world.getState().resourceStore.addResource('energy', 100_000);
	stores.world.getState().resourceStore.setDragon({ ageDays: 50 / 1440 });
});

// Step through each real settings prompt before allowing its callback to run.
function dialogs() {
	const queue = [];
	const confirm = (title, message, buttons) => queue.push({ title, message, buttons });
	function respond(accept) {
		assert.equal(queue.length, 1);
		const { buttons } = queue.shift();
		assert.deepEqual(buttons.map(button => button.style), ['cancel', 'destructive']);
		buttons[accept ? 1 : 0].onPress?.();
	}
	return { confirm, queue, respond };
}

test('Hard+ needs explicit consent, including when a standard timer was running', () => {
	const { confirm, queue, respond } = dialogs();
	options().startGameModeTimer(1);
	const before = options().gameModeEndsAt;
	requestModeChange(options(), 'hard-plus', confirm);
	assert.match(queue[0].message, /check-in and check-out/i);
	assert.match(queue[0].message, /dragon dies/i);
	assert.match(queue[0].message, /Lock-In/);
	respond(false);
	assert.equal(options().gameMode, 'easy');
	assert.equal(options().gameModeEndsAt, before);
	requestModeChange(options(), 'hard-plus', confirm);
	respond(true);
	assert.equal(options().gameMode, 'hard-plus');
	assert.equal(options().gameModeEndsAt, undefined);
	requestModeChange(options(), 'lock-in', confirm);
	assert.match(modeTimerOptions(options(), '3', false).expiry, /Hard\+/);
	requestModeChange(options(), 'hard-plus', confirm);
	assert.equal(queue.length, 0);
	assert.equal(options().gameMode, 'hard-plus');
});

test('malformed and out-of-range durations cannot prompt, start or silently shorten a timer', () => {
	for (const nuclear of [false, true]) {
		const max = nuclear ? 7 : 365;
		for (const value of ['', ' ', '0', '-1', '1e3', '0x2', '0.000000000001', '1,2.3', 'Infinity', String(max + 0.1)]) {
			const timer = modeTimerOptions(options(), value, nuclear);
			assert.equal(timer.valid, false, value);
			assert.equal(timer.start(assert.fail), false);
			assert.equal(options().gameModeEndsAt, undefined);
		}
		assert.ok(modeTimerOptions(options(), String(max), nuclear).valid);
	}
});

test('a standard timer accepts fractional days and can be stopped without leaving the mode', t => {
	t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1) });
	options().setGameMode('invincible');
	const timer = modeTimerOptions(options(), '0,5', false);
	assert.match(timer.expiry, /Normal/);
	assert.equal(timer.start(assert.fail), true);
	assert.equal(Date.parse(options().gameModeEndsAt) - Date.now(), 12 * 60 * 60 * 1000);
	assert.equal(options().stopGameModeTimer(), true);
	assert.equal(options().gameMode, 'invincible');
});

test('Lock-In+ warns before locking and cannot be restarted from settings', () => {
	const { confirm, queue, respond } = dialogs();
	options().setGameMode('lock-in');
	const timer = modeTimerOptions(options(), '7', true);
	timer.start(confirm);
	assert.match(queue[0].title, /Lock-In\+.*7 days/);
	assert.match(queue[0].message, /change modes.*restart.*stop/);
	assert.match(queue[0].message, /expires.*dragon dies/);
	respond(false);
	assert.equal(options().gameModeEndsAt, undefined);
	timer.start(confirm);
	respond(true);
	assert.ok(options().gameModeTimerNuclear);
	const expires = options().gameModeEndsAt;
	modeTimerOptions(options(), '1', true).start(assert.fail);
	requestModeChange(options(), 'hard-plus', assert.fail);
	assert.equal(options().gameMode, 'lock-in');
	assert.equal(options().gameModeEndsAt, expires);
});

test('manual death is unavailable outside a commitment and needs two separate confirmations', () => {
	const { confirm, queue, respond } = dialogs();
	requestDragonDeath(options(), assert.fail);
	options().setGameMode('hard-plus');
	options().setGameMode('lock-in');
	requestDragonDeath(options(), confirm);
	assert.match(queue[0].message, /half.*population.*90%.*Chaos Energy/);
	respond(false);
	assert.ok(alive());
	requestDragonDeath(options(), confirm);
	respond(true);
	assert.match(queue[0].message, /cannot be undone/);
	respond(false);
	assert.ok(alive());
	requestDragonDeath(options(), confirm);
	respond(true);
	assert.ok(alive());
	respond(true);
	assert.equal(alive(), false);
	assert.equal(options().gameMode, 'easy');
});
