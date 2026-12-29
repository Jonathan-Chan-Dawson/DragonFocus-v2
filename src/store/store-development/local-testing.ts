// The test port isolates the browser's save. Normal exports never set this variable.
export function localTestingEnabled() {
	const port = process.env.EXPO_PUBLIC_LOCAL_TEST_PORT;
	return __DEV__ || Boolean(port && typeof window !== 'undefined' &&
		['localhost', '127.0.0.1'].includes(window.location?.hostname) && window.location.port === port);
}
