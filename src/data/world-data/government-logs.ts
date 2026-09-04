export interface GovernmentLog {
	id: string;
	title: string;
	body: string;
	milestone: number;
	requiresDragon?: boolean;
}

/** One declassification per milestone through M15, followed by major-era reports. */
export const GOVERNMENT_LOGS: readonly GovernmentLog[] = [
	{ id: 'nexus-directive', title: 'CLASSIFIED: Nexus Directive', milestone: 0, body: "Only Dragon's Nexus and Options are authorized. Spawn the dragon and click it to establish the first Energy signal. Earth and The Scrolls remain sealed while offline time is recorded locally." },
	{ id: 'world-signal', title: 'The World Signal', milestone: 0.25, requiresDragon: true, body: 'At 50 lifetime Energy, the dragon reaches the world grid. Earth, Population, Milestones, Fury, base Production, and Dragon Clickers are authorized.' },
	{ id: 'dark-pathway', title: 'An Obscure Energy', milestone: 0.5, requiresDragon: true, body: 'At 200 lifetime Energy, focused goals reveal Dark Energy. Surveys, Active Goals, Harvest Goals, streaks, and their reward records are cleared.' },
	{ id: 'pomodoro-blueprint', title: 'The Pomodoro Blueprint', milestone: 0.75, requiresDragon: true, body: "At 500 lifetime Energy, timed focus stabilizes the signal. Pomodoro Cave, Hoard's Cave, offline rewards, pinned goals, and focus boosts become available." },
	{ id: 'amplifier-order', title: 'Amplifier Order', milestone: 1, requiresDragon: true, body: 'Amplifiers and Energy Upgrades are approved. The Scrolls now expose Statistics, achievements, Secret Logs, and Invincible mode.' },
	{ id: 'controlled-pressure', title: 'Controlled Pressure', milestone: 2, requiresDragon: true, body: 'Producer Type I and II upgrades enter service. Medium and Lock-In modes, the Dragon Pact archive, and daily activity logs receive clearance.' },
	{ id: 'shard-economy', title: 'The Shard Economy', milestone: 3, requiresDragon: true, body: 'Goal Multipliers, Pomodoro Boost Upgrades, the Black Market, spell records, Hard modes, and the Dragon Graveyard are now visible.' },
	{ id: 'plasma-theory', title: 'Plasma Theory', milestone: 4, requiresDragon: true, body: 'Researchers validate Plasma Efficiency: future Plasma can reinforce Energy production after the catastrophic protocol is authorized.' },
	{ id: 'armageddon-warning', title: 'Armageddon Warning', milestone: 5, requiresDragon: true, body: 'Prestige, Deities, Special Production, the Incinerator, and the Convertor are declassified. Armageddon can sacrifice a developed run for Plasma; review its reset preview before committing.' },
	{ id: 'quantum-clearance', title: 'Quantum Clearance', milestone: 6, requiresDragon: true, body: 'Quantum Challenges can now convert difficult, on-time goals into Quarks. After the first Transcension, Dark Plasma Efficiency can join the Energy equation.' },
	{ id: 'deep-grid', title: 'The Deep Grid', milestone: 7, requiresDragon: true, body: 'The opening grid has become a planetary network. No new chamber is issued here; this clearance marks the final approach to pantheon-scale production.' },
	{ id: 'olympian-signal', title: 'Olympian Signal', milestone: 8, requiresDragon: true, body: "Age Efficiency is detected. After Transcension and the required awakenings, Gaia's Olympian Pantheon can open the Olympian forging path." },
	{ id: 'titan-signal', title: 'Titan Signal', milestone: 9, requiresDragon: true, body: "Gaia's Titan Pantheon enters range. Its monument opens Titan forging and the deeper respec powers once its prerequisites are satisfied." },
	{ id: 'chaos-protocol', title: 'Chaos Protocol', milestone: 10, requiresDragon: true, body: 'Armageddon Glitch research and Awaken Chaos reach clearance. Evolution Serums and Titanomachy remain gated by their monuments, currencies, and pantheon requirements.' },
	{ id: 'second-era', title: 'The Second Energy Era', milestone: 11, requiresDragon: true, body: 'Energy thresholds now accelerate by a new late-game curve. The government will record major structural changes separately from routine production growth.' },
	{ id: 'chaos-unleashed', title: 'Unleash Chaos', milestone: 12, requiresDragon: true, body: 'The Unleash Chaos monument and Shard Boost become visible. Unleashing doubles Titanomachy age scaling and permits producer metamorphosis when all other costs are met.' },
	{ id: 'silent-orbit', title: 'Silent Orbit', milestone: 13, requiresDragon: true, body: 'The grid remains stable while the anomaly signal converges. This milestone grants its Shards and confirms readiness for the outer monuments.' },
	{ id: 'outer-monuments', title: 'The Outer Monuments', milestone: 14, requiresDragon: true, body: "Nyx's Realm, the Cyclopes' Forge, and Tartarus enter view. They can preserve population through Transcension, unlock advanced forge targets, and contain Kronos respectively." },
	{ id: 'frontier-complete', title: 'Frontier Record Complete', milestone: 15, requiresDragon: true, body: 'Continuous milestone declassification ends here. Future files open at major Energy eras, while every milestone continues to grant its listed Crimson Shards.' },
	{ id: 'era-twenty', title: 'Twenty: Exponential Horizon', milestone: 20, requiresDragon: true, body: 'The first late era is complete. Energy steps now grow by three orders of magnitude as the grid reaches interstellar scale.' },
	{ id: 'era-thirty', title: 'Thirty: The Far Signal', milestone: 30, requiresDragon: true, body: 'A second major Energy archive is complete. The signal is no longer plausibly planetary, yet the Nexus continues to answer.' },
	{ id: 'era-forty', title: 'Forty: Void Telemetry', milestone: 40, requiresDragon: true, body: 'Void-scale telemetry is stable. Each remaining milestone advances by four orders of magnitude toward the known frontier.' },
	{ id: 'era-fifty', title: 'Fifty: Known Horizon', milestone: 50, requiresDragon: true, body: 'The final catalogued Energy milestone has been reached. No further government threshold is known, but production and personal records continue.' },
];
