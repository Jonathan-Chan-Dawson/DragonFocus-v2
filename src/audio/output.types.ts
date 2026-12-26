export interface Voice {
	play(): void;
	pause(): void;
	setVolume(level: number): void;
	release(): void;
}

export interface Output {
	voice(asset: number, loop: boolean): Voice;
	release(): void;
}
