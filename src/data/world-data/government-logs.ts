export interface GovernmentLog {
	id: string;
	title: string;
	body: string;
	attachment: readonly [label: string, text: string];
	unlock?: string;
	milestone: number;
	requiresDragon?: boolean;
}

/** One declassification per milestone through M15, followed by major-era reports. */
export const GOVERNMENT_LOGS: readonly GovernmentLog[] = [
	{
		id: 'nexus-directive', title: 'The Nexus Directive', milestone: 0,
		body: 'Agent, the Ministry assigns you one egg, a cot and the keys to Riverside power station. Raise the dragon here. The capital needs its power.',
		attachment: ['Intake form', 'Under “next of kin” somebody has written your badge number. The ink is dry beneath a century of varnish.'],
		unlock: 'Tap the egg in the Nexus to gather Energy.',
	},
	{
		id: 'world-signal', title: 'The First Light', milestone: 0.25, requiresDragon: true,
		body: 'One Solar Panel lit the kitchen across the river. Mara, the night watch, saw the lamp blink three times. Three taps answered from inside the egg.',
		attachment: ['Meter reading', 'The kitchen drew one watt. Nine more went down a copper line stamped FEED.'],
		unlock: 'Build a Solar Panel in the Lair. Focus to power it.',
	},
	{
		id: 'dark-pathway', title: 'A Second Current', milestone: 0.5, requiresDragon: true,
		body: 'Mara finished mending a chair. A second needle on the meter jumped. She took out the last nail and drove it in again. Nothing.',
		attachment: ['Lab notebook', 'We gave her a fresh chair and no deadline. The instant she sat down to test it, the needle moved.'],
		unlock: 'Harvest completed goals to collect Dark Energy.',
	},
	{
		id: 'pomodoro-blueprint', title: 'The Night Shift', milestone: 0.75, requiresDragon: true,
		body: 'At dusk, three people in bell masks let themselves into the station. They took turns sitting with the egg. Each wore a Ministry key.',
		attachment: ['Duty roster', 'Day shift, Ministry of Power. Night shift, Cult of the Bell. Both sign the same feeding ledger.'],
		unlock: 'On Earth, choose Focus and open Offline hoard to review your gains.',
	},
	{
		id: 'amplifier-order', title: 'The Echo Test', milestone: 1, requiresDragon: true,
		body: 'The Amplifier lit both banks of the river. Then the Minister threw a switch. Across Riverside every window went dark except his own.',
		attachment: ['Cabinet minutes', 'Keep the dragon fed. Restore power to each district as its council signs the oath. Tell the agent we have a shortage.'],
		unlock: 'Build Amplifiers in the Lair. Reread these files in Archives under Secrets.',
	},
	{
		id: 'controlled-pressure', title: 'Beneath the Paint', milestone: 2, requiresDragon: true,
		body: 'We stripped the paint from the oldest panel. Under the Ministry seal was a drawing of your dragon curled around a cluster of stars.',
		attachment: ['Observatory note', 'The stars were still close together in that picture. It would take light six billion years to cross the space between them now.'],
		unlock: 'Type I improves output. Type II strengthens each producer’s special bonus.',
	},
	{
		id: 'shard-economy', title: 'The Dealer’s Price', milestone: 3, requiresDragon: true,
		body: 'The dealer under the bridge slipped a ledger into Mara’s bag. The cult has been buying up every scrap of red glass in Riverside.',
		attachment: ['A folded receipt', 'Hold a Shard to your ear. Mine plays a woman counting out change. They tore down her shop before I was born.'],
		unlock: 'Market, spells and Goal Multipliers are open.',
	},
	{
		id: 'plasma-theory', title: 'A Voice in the Furnace', milestone: 4, requiresDragon: true,
		body: 'Blue fire hung over the cold grate. The woman from the Shard was counting again. This time Mara asked her name. She stopped at eight.',
		attachment: ['Furnace recording', '“It’s me, love. You still owe me two.” Mara put her hand on the grille. “Mum?”'],
		unlock: 'Plasma Efficiency boosts Energy with Plasma earned this era.',
	},
	{
		id: 'armageddon-warning', title: 'Evacuation Order', milestone: 5, requiresDragon: true,
		body: 'The Ministry keeps two maps of Riverside. One shows the city after Armageddon. On the other, every demolished house has a number and a plasma yield.',
		attachment: ['A margin in red', 'The address beside the biggest yield belongs to the woman in the furnace. This order has been carried out before.'],
		unlock: 'Preview population losses in Prestige before starting Armageddon.',
	},
	{
		id: 'quantum-clearance', title: 'The Spare Key', milestone: 6, requiresDragon: true,
		body: 'A quantum test left two keys in Mara’s pocket. One opened the station. The other opened a shop door in the middle of an empty lot.',
		attachment: ['Interview with Mara', '“I only had time to smell the bread. Then the dragon took a breath and the door went with it.”'],
		unlock: 'Quantum Challenges can earn Quarks.',
	},
	{
		id: 'deep-grid', title: 'The Deep Grid', milestone: 7, requiresDragon: true,
		body: 'We followed the feed line under the bridge. It ran through the cult’s chapel and straight into the dragon’s sleeping mouth.',
		attachment: ['Chapel roll', 'The singers read out street addresses all night. When one skipped a house, its number faded from the city map.'],
	},
	{
		id: 'olympian-signal', title: 'The Storm Line', milestone: 8, requiresDragon: true,
		body: 'Zeus spoke through the storm siren. He says every Transcension leaves an entire era folded into a single scale on your dragon.',
		attachment: ['Olympian dispatch', '“Give us the creature. With one scale we could restore your city.” Mara asked what would happen to the one we live in. The line went dead.'],
		unlock: 'Check Transcension requirements in Prestige.',
	},
	{
		id: 'titan-signal', title: 'An Older Witness', milestone: 9, requiresDragon: true,
		body: 'Kronos, eldest voice on the Titan line, asked us to count the scales. We ran out of chalk. He says he remembers when there were three.',
		attachment: ['Titan testimony', '“Zeus wants his first sky back. Peel away that scale and every sky above it comes loose.”'],
		unlock: 'Gaia’s Titan Pantheon is now visible.',
	},
	{
		id: 'chaos-protocol', title: 'Crossfire', milestone: 10, requiresDragon: true,
		body: 'When Zeus and Kronos fight, the scales lift like shutters. For a second, through a gap between two eras, Mara saw her mother at the shop window.',
		attachment: ['A strip of till paper', 'Two warm loaves. Paid in full. On the back, a pencil sketch of a bell with three cuts in its rim.'],
		unlock: 'Awaken Chaos opens the path to Titanomachy.',
	},
	{
		id: 'second-era', title: 'The Second Dial', milestone: 11, requiresDragon: true,
		body: 'We fitted a second dial to measure what leaves the dragon. When it exhales, a little of each lost city comes out with the light.',
		attachment: ['Restricted audit', 'The Ministry has been selling that light back to the survivors.'],
	},
	{
		id: 'chaos-unleashed', title: 'The Greenhouse', milestone: 12, requiresDragon: true,
		body: 'At dawn the panels grew copper wings. The first one broke free, crossed the river and settled on the empty lot like a brooding hen.',
		attachment: ['Maintenance ticket', 'Someone has asked us to oil the hinges on the shop door. There is a door again.'],
		unlock: 'Unleash Chaos allows producers to metamorphose.',
	},
	{
		id: 'silent-orbit', title: 'Silent Orbit', milestone: 13, requiresDragon: true,
		body: 'From orbit the streets of Riverside form a single enormous eye. We pulled old surveys of the city. Every year the pupil has grown wider.',
		attachment: ['Second exposure', 'The dragon turned in its sleep. The eye looked out at the stars. For nine seconds we saw what it saw.'],
	},
	{
		id: 'outer-monuments', title: 'Three Doors', milestone: 14, requiresDragon: true,
		body: 'Nyx showed us the dark between scales. In the Forge we found the mould for a bell. From Tartarus came three knocks and a long pause.',
		attachment: ['Foundry casting', 'The bell was made from the first sliver of shell the dragon shed. The smiths call it a way home.'],
		unlock: 'Look for Nyx’s Realm, the Cyclopes’ Forge and Tartarus.',
	},
	{
		id: 'frontier-complete', title: 'The Last Local Report', milestone: 15, requiresDragon: true,
		body: 'The Minister ordered the bell crew arrested. Mara left you the station key and took the night train to the observatory.',
		attachment: ['Note inside the key ring', '“They’ve cut the line to Riverside. If the kitchen goes dark again, look up.”'],
		unlock: 'The next file opens at Milestone 20.',
	},
	{
		id: 'era-twenty', title: 'Past the Horizon', milestone: 20, requiresDragon: true,
		body: 'Every light in Riverside went out. Over the bay, a star blinked three times. Another answered, then a hundred more.',
		attachment: ['Mara’s star chart', 'I joined the points in order. They traced a street, right down to the bend where the baker used to live.'],
	},
	{
		id: 'era-thirty', title: 'The Far Signal', milestone: 30, requiresDragon: true,
		body: 'We sent a pulse along that street of stars. A reply arrived a second before we sent it. A woman counting out change.',
		attachment: ['Signal transcript', '“Nine. Ten. There you are, love. Is it morning on your side?”'],
	},
	{
		id: 'era-forty', title: 'The Quiet Interval', milestone: 40, requiresDragon: true,
		body: 'There is a gap in every recording from the Void. We stretched one out to the length of a night. We heard the cult reciting addresses.',
		attachment: ['Last address', 'They ended with the coordinates of our universe. Then they started on the next one.'],
	},
	{
		id: 'era-fifty', title: 'Beyond the Void', milestone: 50, requiresDragon: true,
		body: 'A probe crossed the Singularity. Its camera came back full of gold. Slowly the surface came into focus. A single scale, wider than our sky.',
		attachment: ['Probe reflection', 'In the curve of the gold we saw our whole universe, still inside its shell. Something outside was keeping it warm.'],
	},
	{
		id: 'far-sixty', title: 'Return Signal', milestone: 60, requiresDragon: true,
		body: 'The pulse from outside lasted as long as your first focus session. Mara compared it to the old meter tape. Even the pauses matched.',
		attachment: ['Two tapes played together', 'One track carries the squeak of your chair. The other carries the same squeak, followed by a soft, familiar laugh.'],
	},
	{
		id: 'far-seventy', title: 'The Quiet Array', milestone: 70, requiresDragon: true,
		body: 'We switched off every receiver. The voice came through the pieces of eggshell in the evidence drawer. It knew your badge number.',
		attachment: ['Unsealed recording', '“Agent, I had your cot. I had your key. I raised the dragon whose back you’re standing on.”'],
	},
	{
		id: 'far-eighty', title: 'A Map of Scales', milestone: 80, requiresDragon: true,
		body: 'Mara laid the first panel drawing over the star chart. The cluster in the dragon’s arms was a clutch of eggs. Each held a different sky.',
		attachment: ['Letter from outside', '“Our Ministry ordered me to break the shell for power. I kept feeding it instead. That gave your stars time to catch.”'],
	},
	{
		id: 'far-ninety', title: 'The Missing Minute', milestone: 90, requiresDragon: true,
		body: 'The Minister came to collect the shell. Every clock lost one minute. On the tapes, your dragon spent it gathering the pieces under its wing.',
		attachment: ['A frame the censors missed', 'Your hand is in the picture, turning the station key. The capital goes dark. In Riverside a baker opens her door.'],
	},
	{
		id: 'far-hundred', title: 'The Second Nest', milestone: 100, requiresDragon: true,
		body: 'At dawn the dragon set a whole egg in the sun. Through the shell you saw a tiny river, a bridge, a power station. Somebody inside tapped three times.',
		attachment: ['The next directive', 'Mara hands you the microphone. The Ministry’s script is still on the desk. You push it aside. “Can you hear me? What’s your name?”'],
	},
];

export function declassifiedLogs(milestone: number, dragonSpawned: boolean) {
	return GOVERNMENT_LOGS.filter(file => file.milestone <= milestone && (!file.requiresDragon || dragonSpawned));
}
