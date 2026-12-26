import type { ShellIconName } from '@/components/app-shell/ShellIcon';
import { AMPLIFIERS } from '@/data/production-data/amplifiers';

const marks: Record<string, ShellIconName> = {
	'solar-panel': 'sun', 'lunar-panel': 'moon', 'wind-turbine': 'wind', 'crimson-thermal-plant': 'fire', 'hydro-dam': 'waves',
	'bio-reactor': 'leaf', 'energy-donation-center': 'heart', 'dark-nuclear-power-plant': 'quarks', 'lightning-rod': 'energy',
	'time-machine': 'hourglass', 'plasma-accelerator': 'comet', 'void-cortex': 'chaosEnergy', 'deity-powered-fuser': 'temple',
	'bigger-clicks': 'tap', 'double-clicks': 'add', 'less-angry-clicks': 'heart', 'true-dragon-clicks': 'fire',
	'gaias-gift': 'leaf', 'un-worldly-clicks': 'earth', 'dark-generator': 'darkEnergy', 'plasma-generator': 'plasma', 'micro-quark-generator': 'quarks',
	'amplifier-efficiency': 'shard', 'crimson-efficiency': 'heart', 'population-efficiency': 'people', 'plasma-efficiency': 'plasma',
	'anomaly-efficiency': 'anomaly', 'age-efficiency': 'hourglass', 'dark-glitch': 'darkEnergy', 'amplifier-discount-glitch': 'gem',
	'crimson-activation': 'fire', 'crimson-heart-boost': 'heart', 'crimson-off-phone-tempo': 'hourglass', 'crimson-pomodoro-tempo': 'timer',
	'crimson-offline-awakening': 'moon', 'crimson-pomodoro-awakening': 'sun', 'producer-discount': 'growth', 'producer-discount-glitch': 'anomaly',
	'personal-goal-multiplier': 'heart', 'scholar-goal-multiplier': 'book', 'athlete-goal-multiplier': 'trophy',
	'entrepreneur-goal-multiplier': 'growth', 'fellowship-goal-multiplier': 'people', 'balanced-goal-multiplier': 'scales',
	'energy-boost': 'energy', 'dark-energy-boost': 'darkEnergy', 'dual-boost': 'infinity', 'trio-boost': 'trident', 'plasma-boost': 'plasma',
	'calm-dragon-boost': 'heart', 'population-boost': 'people', 'age-boost': 'hourglass', 'spell-box-boost': 'backpack',
	'chaos-boost': 'chaosEnergy', 'chaos-gambit': 'skull', 'armory-boost': 'shield', 'unfreeze-boost': 'fire', 'nano-boost': 'quarks', 'shard-boost': 'shard',
	'signal-chaos': 'anomaly', 'awaken-gaia': 'earth', 'awaken-uranus': 'cloud', 'chaos-crucible': 'fire', 'chaos-forge': 'forge',
	'primordial-sanctuary': 'temple', 'primordial-eros': 'heart', 'primordial-ananke': 'infinity', 'primordial-aether': 'wind',
	'primordial-chronos': 'hourglass', 'primordial-converter': 'loop', 'gaia-olympian-pantheon': 'temple', 'gaia-titan-pantheon': 'crown',
	'awaken-chaos': 'chaosEnergy', 'unleash-chaos': 'comet', 'nyxs-realm': 'moon', tartarus: 'skull',
	'cyclopes-forge': 'forge', 'chaos-crucible-forge': 'fire', 'chaos-forge-gilding': 'gem', 'olympian-cyclopes-forge': 'temple', 'titan-cyclopes-forge': 'forge',
	zeus: 'energy', poseidon: 'trident', hades: 'skull', hera: 'crown', demeter: 'leaf', athena: 'shield', apollo: 'sun', artemis: 'bow',
	aphrodite: 'heart', hermes: 'wind', dionysus: 'trophy', hestia: 'fire', hecate: 'moon',
	kronos: 'hourglass', oceanus: 'waves', hyperion: 'sun', iapetus: 'bow', coeus: 'star', crius: 'shield', atlas: 'earth', prometheus: 'fire',
	rhea: 'crown', themis: 'scales', mnemosyne: 'book', phoebe: 'moon', tethys: 'plasma', theia: 'gem',
	'respec-dark-energy': 'darkEnergy', 'respec-amplifiers': 'shard', 'respec-goal-multipliers': 'tasks', 'respec-boost-upgrades': 'timer',
	'respec-apocalypse-upgrades': 'skull', 'respec-primordial-monuments': 'temple', 'respec-pantheons': 'crown',
	'respec-chaos-growths': 'chaosEnergy', 'respec-cyclopes-forge': 'forge',
};

const ranks = new Map(AMPLIFIERS.map((item, i) => [item.id, i + 1]));
const palette = ['#FFD484', '#BFA4FF', '#8FE1EF', '#FF927C', '#8ABEFF', '#91E5B7', '#FF96B9'];
const groups: ShellIconName[][] = [
	['sun', 'energy', 'crown', 'temple', 'trophy'], ['moon', 'darkEnergy', 'quarks', 'chaosEnergy', 'infinity'],
	['wind', 'comet', 'gem', 'growth'], ['fire', 'skull', 'forge'], ['waves', 'plasma', 'trident', 'earth'], ['leaf', 'people', 'book'], ['heart'],
];

export function itemArt(id: string) {
	const rank = ranks.get(id);
	const tier: ShellIconName | undefined = id.endsWith('-core-upgrade') ? 'add' : id.endsWith('-special-upgrade') ? 'star' : id.startsWith('respec-') ? 'loop' : undefined;
	const mark = marks[id.replace(/-(core|special)-upgrade$/, '')];
	if (rank) {
		const name: ShellIconName = rank <= 9 ? 'shard' : rank <= 18 ? 'infinity' : rank <= 24 ? 'gem' : 'chaosEnergy';
		return { name, color: palette[(rank - 1) % palette.length], rank, tier };
	}
	return { name: mark, color: palette[groups.findIndex(group => group.includes(mark))] ?? '#F3BE95', rank, tier };
}
