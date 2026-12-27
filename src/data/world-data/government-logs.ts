export interface GovernmentLog {
	id: string;
	title: string;
	body: string;
	milestone: number;
	requiresDragon?: boolean;
}

/** One declassification per milestone through M15, followed by major-era reports. */
export const GOVERNMENT_LOGS: readonly GovernmentLog[] = [
	{ id: 'nexus-directive', title: 'CLASSIFIED: Nexus Directive', milestone: 0, body: "Daily tools are ready on Earth. Tap the dragon in the Lair to build Energy and unlock production." },
	{ id: 'world-signal', title: 'The World Signal', milestone: 0.25, requiresDragon: true, body: 'At 50 lifetime Energy, the dragon reaches the world grid. World controls, Population, Milestones, Fury, base Production, and Dragon Clickers are authorized.' },
	{ id: 'dark-pathway', title: 'An Obscure Energy', milestone: 0.5, requiresDragon: true, body: 'At 200 lifetime Energy, focused goals reveal Dark Energy. Review completed goals on Earth to collect their rewards.' },
	{ id: 'pomodoro-blueprint', title: 'The Pomodoro Blueprint', milestone: 0.75, requiresDragon: true, body: "At 500 lifetime Energy, timed focus stabilizes the signal. Visit the Hoard’s Cave on Earth to review offline progress." },
	{ id: 'amplifier-order', title: 'Amplifier Order', milestone: 1, requiresDragon: true, body: 'Amplifiers and Energy Upgrades are approved. The Scrolls now expose Statistics, achievements, Secret Logs, and Invincible mode.' },
	{ id: 'controlled-pressure', title: 'Controlled Pressure', milestone: 2, requiresDragon: true, body: 'Producer Type I and II upgrades enter service. Medium and Lock-In modes, the Dragon Pact archive, and daily activity logs receive clearance.' },
	{ id: 'shard-economy', title: 'The Shard Economy', milestone: 3, requiresDragon: true, body: 'Goal Multipliers, Pomodoro Boost Upgrades, the Black Market, spell records, Hard modes, and the Dragon Graveyard are now visible.' },
	{ id: 'plasma-theory', title: 'Plasma Theory', milestone: 4, requiresDragon: true, body: 'Researchers validate Plasma Efficiency: future Plasma can reinforce Energy production after the catastrophic protocol is authorized.' },
	{ id: 'armageddon-warning', title: 'Armageddon Warning', milestone: 5, requiresDragon: true, body: 'Special Production and Armageddon are open. Earn 100M Energy and 1K Dark Energy per run. Review population losses before claiming Plasma.' },
	{ id: 'quantum-clearance', title: 'Quantum Clearance', milestone: 6, requiresDragon: true, body: 'Quantum Challenges can now convert difficult, on-time goals into Quarks. After the first Transcension, Dark Plasma Efficiency can join the Energy equation.' },
	{ id: 'deep-grid', title: 'The Deep Grid', milestone: 7, requiresDragon: true, body: 'The opening grid has become a planetary network. The council has released a reserve of 100 Crimson Shards. Its next file concerns Transcension.' },
	{ id: 'olympian-signal', title: 'Olympian Signal', milestone: 8, requiresDragon: true, body: "Age Efficiency and Transcension are visible. Earn 25K Dark Energy this era, complete two Armageddons and rebuild to 1T Energy. After Transcension and the required awakenings, Gaia's Olympian Pantheon can open the Olympian forging path." },
	{ id: 'titan-signal', title: 'Titan Signal', milestone: 9, requiresDragon: true, body: "Gaia's Titan Pantheon enters range. Its monument opens Titan forging and the deeper respec powers once its prerequisites are satisfied." },
	{ id: 'chaos-protocol', title: 'Chaos Protocol', milestone: 10, requiresDragon: true, body: 'Armageddon Glitch research and Awaken Chaos reach clearance. Evolution Serums and Titanomachy remain gated by their monuments, currencies, and pantheon requirements.' },
	{ id: 'second-era', title: 'The Second Energy Era', milestone: 11, requiresDragon: true, body: 'Energy thresholds now accelerate by a new late-game curve. The government will record major structural changes separately from routine production growth.' },
	{ id: 'chaos-unleashed', title: 'Unleash Chaos', milestone: 12, requiresDragon: true, body: 'The Unleash Chaos monument and Shard Boost become visible. Unleashing doubles Titanomachy age scaling and permits producer metamorphosis when all other costs are met.' },
	{ id: 'silent-orbit', title: 'Silent Orbit', milestone: 13, requiresDragon: true, body: 'The grid remains stable while the anomaly signal converges. This milestone grants its Shards and confirms readiness for the outer monuments.' },
	{ id: 'outer-monuments', title: 'The Outer Monuments', milestone: 14, requiresDragon: true, body: "Nyx's Realm, the Cyclopes' Forge, and Tartarus enter view. They can preserve population through Transcension, unlock advanced forge targets, and contain Kronos respectively." },
	{ id: 'frontier-complete', title: 'Frontier Record Complete', milestone: 15, requiresDragon: true, body: 'Continuous milestone declassification ends here. Future files open at major Energy eras, while every milestone continues to grant its listed Crimson Shards.' },
	{ id: 'era-twenty', title: 'Twenty: Exponential Horizon', milestone: 20, requiresDragon: true, body: 'The first late era is complete. Energy steps now grow by three orders of magnitude as the grid reaches interstellar scale.' },
	{ id: 'era-thirty', title: 'Thirty: The Far Signal', milestone: 30, requiresDragon: true, body: 'A second major Energy archive is complete. The signal is no longer plausibly planetary, yet the Nexus continues to answer.' },
	{ id: 'era-forty', title: 'Forty: Void Telemetry', milestone: 40, requiresDragon: true, body: 'Void-scale telemetry is stable. The last Void amplifiers are now within range of the grid.' },
	{ id: 'era-fifty', title: 'Beyond the Void', milestone: 50, requiresDragon: true, body: 'The final Void amplifier has a price. The signal on the other side is free. It is the sound of a second heartbeat.' },
	{ id: 'far-sixty', title: 'Return Signal', milestone: 60, requiresDragon: true, body: 'A burst arrived from beyond the Singularity, exactly as long as your first focus session. The dragon has been listening to it on repeat.' },
	{ id: 'far-seventy', title: 'The Quiet Array', milestone: 70, requiresDragon: true, body: 'We shut down every receiver on Earth. For the first time we heard the reply clearly. It came from the eggshell.' },
	{ id: 'far-eighty', title: 'A Map of Scales', milestone: 80, requiresDragon: true, body: 'The oldest Solar Panel cast a shadow over the observatory today. Its outline matched a single scale on the dragon’s back.' },
	{ id: 'far-ninety', title: 'The Missing Minute', milestone: 90, requiresDragon: true, body: 'All clocks in the Lair skipped one minute. On the security tapes the dragon spent it carefully gathering the pieces of its shell.' },
	{ id: 'far-hundred', title: 'The Second Nest', milestone: 100, requiresDragon: true, body: 'The dragon carried the shell to the first panel and set it in the sun. At dawn something inside tapped back. The grid is still growing.' },
];
