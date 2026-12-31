const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
require('./test-runtime.cjs');
const { appStoreSlices: stores } = require('@/store/useAppStore');
const { PRODUCTION_BY_ID, PRODUCTION_ITEMS, CLICKERS } = require('@/data/production-data');
const { clickerEffect, itemEffect, itemDetails } = require('@/components/pages/lair/item-help');
const { production, productivity } = stores;
const { setLevel } = production.getState();
const initial = Object.values(stores).map(store => [store, store.getState()]);
afterEach(() => initial.forEach(([store, state]) => store.setState(state, true)));

test('opening explanations at zero levels is read-only and always shows a valid effect', () => {
	for (const item of PRODUCTION_ITEMS) {
		const text = item.kind === 'clicker' ? clickerEffect(item) : itemEffect(item);
		assert.ok(text && !/NaN|undefined|Infinity/.test(text), item.id);
	}
	for (const [store, state] of initial) assert.equal(store.getState(), state);
});

test('Type II previews include milestone doubles and use the current check-in streak', () => {
	productivity.setState({ surveys: { ...productivity.getState().surveys, checkInStreak: 30 } });
	const upgrade = PRODUCTION_BY_ID['solar-panel-special-upgrade'];
	setLevel(upgrade.id, 9);
	assert.match(itemEffect(upgrade), /^301 → 661 base Energy/);
	assert.match(itemDetails(upgrade, 9), /level 10/);
	setLevel(upgrade.id, 10);
	assert.match(itemEffect(PRODUCTION_BY_ID['solar-panel']), /^661 base Energy/);
	assert.match(itemDetails(upgrade, 10), /level 20/);
});

test('clicker previews combine base taps, respect caps and show when the Heart is idle', () => {
	setLevel('bigger-clicks', 2);
	setLevel('double-clicks', 2);
	assert.match(clickerEffect(PRODUCTION_BY_ID['bigger-clicks']), /^12 → 16 base Energy/);
	assert.match(clickerEffect(PRODUCTION_BY_ID['double-clicks']), /^12 → 24 base Energy/);
	assert.match(clickerEffect(PRODUCTION_BY_ID['true-dragon-clicks']), /idle/);
	setLevel('less-angry-clicks', 8);
	assert.match(clickerEffect(PRODUCTION_BY_ID['less-angry-clicks']), /^21\.6 → 24 base Energy per dragon tap\n.*Fury/);
	for (const item of CLICKERS) {
		setLevel(item.id, item.maxLevel);
		assert.doesNotMatch(clickerEffect(item), /→/);
	}
});

test('prices and current effects stay distinct from activation and reset rules', () => {
	const upgrade = PRODUCTION_BY_ID['solar-panel-core-upgrade'];
	setLevel(upgrade.id, 1);
	assert.match(itemEffect(upgrade), /×1.25 → ×1.5625 output/);
	assert.match(itemDetails(upgrade, 1), /Energy alone/);
	const amplifier = PRODUCTION_BY_ID['amplifier-efficiency'];
	setLevel(amplifier.id, 2);
	assert.match(itemEffect(amplifier), /×2.25 → ×3.375/);
	assert.match(itemDetails(amplifier, 2), /until Transcension/);
});
