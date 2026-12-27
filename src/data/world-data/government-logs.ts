export interface GovernmentLog {
	id: string;
	title: string;
	body: string;
	unlock?: string;
	milestone: number;
	requiresDragon?: boolean;
}

/** One declassification per milestone through M15, followed by major-era reports. */
export const GOVERNMENT_LOGS: readonly GovernmentLog[] = [
	{ id: 'nexus-directive', title: 'The Nexus Directive', milestone: 0, body: 'The night watch found a warm egg in the power station. Someone tapped the shell. Every light in the room came on.', unlock: 'Tap the egg in the Nexus to gather Energy.' },
	{ id: 'world-signal', title: 'The World Signal', milestone: 0.25, requiresDragon: true, body: 'The first panel lit a kitchen across the river. Its owner says the lights beat in time with something under the hill.', unlock: 'Build a Solar Panel in the Lair. Focus to power it.' },
	{ id: 'dark-pathway', title: 'A Second Current', milestone: 0.5, requiresDragon: true, body: 'We crossed the last job off the repair list. A second needle moved on the meter, even with the panel unplugged.', unlock: 'Collect Dark Energy from completed goals in Rewards.' },
	{ id: 'pomodoro-blueprint', title: 'The Night Shift', milestone: 0.75, requiresDragon: true, body: 'We locked up at dusk. By morning the dragon had sorted the night’s earnings into neat little piles.', unlock: 'Open the Hoard on Earth to review offline gains.' },
	{ id: 'amplifier-order', title: 'The Echo Test', milestone: 1, requiresDragon: true, body: 'One wire went into the Amplifier. The lights on both banks of the river brightened.', unlock: 'Find Amplifiers in Build and the first reports in the Scrolls.' },
	{ id: 'controlled-pressure', title: 'The Workshop', milestone: 2, requiresDragon: true, body: 'Two engineers took apart a Solar Panel. One rebuilt the cells. The other taught it to remember every sunrise you greeted.', unlock: 'Type I upgrades improve output. Type II strengthens each building’s special bonus.' },
	{ id: 'shard-economy', title: 'The Shard Market', milestone: 3, requiresDragon: true, body: 'A stall opened beneath the bridge. The owner accepts red glass and insists the biscuits are spells.', unlock: 'The Market, spells and Goal Multipliers are open.' },
	{ id: 'plasma-theory', title: 'Plasma Theory', milestone: 4, requiresDragon: true, body: 'The furnace cooled overnight. A bead of blue fire still floats above the grate. We have voted to leave it there.', unlock: 'Plasma Efficiency boosts Energy with Plasma earned this era.' },
	{ id: 'armageddon-warning', title: 'Evacuation Order', milestone: 5, requiresDragon: true, body: 'The council asked what would survive the end of the world. The dragon pushed the city map back across the table.', unlock: 'Armageddon is available. Check population losses before you reset.' },
	{ id: 'quantum-clearance', title: 'Quantum Clearance', milestone: 6, requiresDragon: true, body: 'A technician finished a difficult repair ahead of schedule. The broken part was still in her pocket. We now have two.', unlock: 'Quantum Challenges can earn Quarks.' },
	{ id: 'deep-grid', title: 'The Deep Grid', milestone: 7, requiresDragon: true, body: 'A crew followed the cables under the old bridge. They go down past the bedrock. Someone down there is drawing power.' },
	{ id: 'olympian-signal', title: 'Olympian Signal', milestone: 8, requiresDragon: true, body: 'Thirteen voices answered the test pulse. The loudest claimed he invented lightning. The others asked us to turn him down.', unlock: 'Check Transcension requirements in Prestige.' },
	{ id: 'titan-signal', title: 'The Older Voices', milestone: 9, requiresDragon: true, body: 'We cut the power to the receiver. Fourteen older voices kept talking. One of them counted backward.', unlock: 'Gaia’s Titan Pantheon is now visible.' },
	{ id: 'chaos-protocol', title: 'The Chaos Protocol', milestone: 10, requiresDragon: true, body: 'Two clocks in the control room now disagree about which day it is. Both stop when the dragon sleeps.', unlock: 'Awaken Chaos opens the path to Titanomachy.' },
	{ id: 'second-era', title: 'The Second Dial', milestone: 11, requiresDragon: true, body: 'The meter ran out of digits at dawn. We bolted a second dial to the wall. The dragon watched it turn all morning.' },
	{ id: 'chaos-unleashed', title: 'Unleash Chaos', milestone: 12, requiresDragon: true, body: 'The greenhouse has started breathing. Beneath the first row of panels, a pair of copper wings unfolded.', unlock: 'Unleash Chaos allows producers to metamorphose.' },
	{ id: 'silent-orbit', title: 'Silent Orbit', milestone: 13, requiresDragon: true, body: 'Our satellite took a photograph of the city at midnight. From orbit, every streetlight is part of a single enormous eye.' },
	{ id: 'outer-monuments', title: 'The Outer Monuments', milestone: 14, requiresDragon: true, body: 'We found three doors in the bedrock. One opens onto night. One smells of iron. A clock ticks behind the third.', unlock: 'Look for Nyx’s Realm, the Cyclopes’ Forge and Tartarus.' },
	{ id: 'frontier-complete', title: 'The Last Local Report', milestone: 15, requiresDragon: true, body: 'The night watch is moving to the observatory. We left the power station key under the first panel, just in case.', unlock: 'The next file opens at Milestone 20.' },
	{ id: 'era-twenty', title: 'Past the Horizon', milestone: 20, requiresDragon: true, body: 'A star blinked out during the morning test. Five minutes later it came back on. We found a loose wire under the bridge.' },
	{ id: 'era-thirty', title: 'The Far Signal', milestone: 30, requiresDragon: true, body: 'We sent a pulse past the edge of the grid. The reply arrived a second before we sent it.' },
	{ id: 'era-forty', title: 'Void Telemetry', milestone: 40, requiresDragon: true, body: 'There is a gap in every recording from the Void. We slowed one down. Something draws breath in the silence.' },
	{ id: 'era-fifty', title: 'Beyond the Void', milestone: 50, requiresDragon: true, body: 'The first transmission through the Singularity arrived today. We put a hand on the dragon’s chest and counted two heartbeats.' },
	{ id: 'far-sixty', title: 'Return Signal', milestone: 60, requiresDragon: true, body: 'The signal lasted exactly as long as your first focus session. The dragon has been listening to it on repeat.' },
	{ id: 'far-seventy', title: 'The Quiet Array', milestone: 70, requiresDragon: true, body: 'We shut down every receiver on Earth. For the first time we heard the reply clearly. It came from the eggshell.' },
	{ id: 'far-eighty', title: 'A Map of Scales', milestone: 80, requiresDragon: true, body: 'The oldest Solar Panel cast a shadow over the observatory today. Its outline matched a single scale on the dragon’s back.' },
	{ id: 'far-ninety', title: 'The Missing Minute', milestone: 90, requiresDragon: true, body: 'Every clock in the Lair skipped a minute. On the tapes, the dragon spent it gathering the pieces of its shell.' },
	{ id: 'far-hundred', title: 'The Second Nest', milestone: 100, requiresDragon: true, body: 'The dragon carried the shell to the first panel and set it in the sun. At dawn something inside tapped back.' },
];
