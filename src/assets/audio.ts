/** Static imports let Metro bundle every cue for offline play. */
export const effects = {
	tap: require('@/assets/audio/effects/tap.mp3'),
	select: require('@/assets/audio/effects/select.mp3'),
	gather: require('@/assets/audio/effects/gather.mp3'),
	purchase: require('@/assets/audio/effects/purchase.mp3'),
	reward: require('@/assets/audio/effects/reward.mp3'),
	awaken: require('@/assets/audio/effects/awaken.mp3'),
	start: require('@/assets/audio/effects/start.mp3'),
	pause: require('@/assets/audio/effects/pause.mp3'),
	bell: require('@/assets/audio/effects/bell.mp3'),
} satisfies Record<string, number>;

export const music = {
	sanctuary: require('@/assets/audio/music/sanctuary.mp3'),
	stillwater: require('@/assets/audio/music/stillwater.mp3'),
} satisfies Record<string, number>;

export default { effects, music };
