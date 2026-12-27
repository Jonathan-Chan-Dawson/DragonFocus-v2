# Dragon Focus economy

## First purchases

The first Solar or Lunar Panel costs 10 Energy. Wind Turbines cost 25. A player with 50 Energy can still buy four Solar Panels. Later blueprints have distinct starting prices so that a new unlock gives the player a reason to save. Existing shard requirements and unlock conditions still apply.

| Producer | Energy for level one |
| --- | ---: |
| Crimson Thermal Plant | 250 |
| Hydro Dam | 500 |
| Bio Reactor | 1K |
| Energy Donation Center | 2.5K |
| Dark Nuclear Power Plant | 25K |
| Lightning Rod | 100K |
| Time Machine | 350K |
| Plasma Accelerator | 350M |
| Void Cortex | 1T |
| Deity-Powered Fuser | 10Qa |

The Cyclopes’ Forge costs 500K Anomalies and Tartarus costs 1M. These are catalogue values. The shop uses the same quote for its cost display, affordability check and payment. Later levels compound at full precision. Compact labels round to two decimal places, and the missing-resource message shows small shortfalls in scientific notation.

## Repeated purchases

Solar and Lunar prices grow by 7.5% per level. Wind grows by 8%, the next four producers by 8.5% and the rest by 9%. Solar Panels used to double every 25 levels while their cost rose by only 5% per level. Alongside amplifier bonuses, the cheapest equipment could sustain accelerating growth indefinitely.

As a check, give Solar Panels a fixed Energy budget, starting from zero owned. The following counts use the geometric series and exclude discounts, unlock fees and income during purchases.

| Budget | Previous Solar count | Revised Solar count |
| ---: | ---: | ---: |
| 50 | 4 | 4 |
| 500 | 25 | 21 |
| 1K | 36 | 29 |
| 1M | 174 | 123 |
| 1e21 | 882 | 600 |

For a fixed split between Solar Panels and the first Amplifier, the long-run exponent of the milestone bonuses drops from 1.091 to 0.885. For each item, sum the natural log of each bonus divided by its repeat interval, then divide by the log of its price growth factor. Add the two results because production and amplification multiply. This estimate excludes raw unit counts, temporary effects and prestige bonuses. It measures scaling, not session length.

## Infinity through the Void

Five purchases still reveal the next amplifier permanently. The Paradox Infinity Amplifier replaces a required step that used to cost 5e46 Energy for only 0.001 amplification. Its first level now costs 5e28 and adds 5e23. It retains its old ID for saves and gilding.

| First purchase | Energy | Added amplification |
| --- | ---: | ---: |
| Cosmic Amplifier | 5e40 | 1e30 |
| Infinity Breaker | 5e86 | 1e53 |
| Literal Black Hole Amplifier | 5e96 | 1e58 |
| All-Consuming Void Singularity | 5e146 | 1e83 |

Milestone 50 remains at 1e146 lifetime Energy. The Singularity costs five times that in spendable Energy. Its former price was 5e440.

## Lifetime milestones and purchase bonuses

All original Energy thresholds through M50 remain in place. The first step beyond the Void is M51 at 1e150. Each subsequent milestone requires a million times the previous lifetime total, reaching M100 at 1e444. Production continues beyond the last government file. The first progress bar measures taps linearly. Later bars show the orders of magnitude covered between two milestones, with the actual Energy totals alongside.

| Milestone | Shards per new claim |
| --- | ---: |
| Opening quarters | 5 |
| 1, 2, 3, 4 | 5, 10, 15, 20 |
| 5 | 32 |
| 6, 8, 9 | 64 |
| 7 | 100 |
| 10 and later multiples of five between decades | 128 |
| Every tenth from 20 onward except 50 and 100 | 256 |
| 50 and 100 | 500 and 1,000 |
| Other milestones above 10 | 32 |

Claims are permanent. Old saves keep earned Shards and cannot claim the same ID twice. New tiers pay even if one large gain crosses many thresholds.

The shop shows each producer’s share of raw production and each amplifier’s share of the whole multiplier, including its starting ×1. These numbers include owned upgrades and quantity bonuses. A producer doubles every 25 levels and multiplies by an additional five every 500. Amplifiers triple at 100 and every 25 thereafter, with a further ×50 at multiples of 500. Reaching 500 therefore multiplies the quantity bonus by 10 for that producer or 150 for that amplifier. No ceiling or focus-time requirement is applied.

To reproduce the basic comparison, spawn a dragon and spend 100 minutes in countdown sessions. After each timer allow one idle second and purchase up to ten of the cheapest available Solar Panels, Wind Turbines or first eight amplifiers. Four 25-minute sessions earned about 203K Energy and twenty 5-minute sessions earned 211M. More reinvestment opportunities still confer an advantage. This scenario excludes tasks, surveys, boosts and other purchases.

Each level of Pantheon Resonance Field multiplies the Deity-Powered Fuser's output by 2 raised to the number of distinct summoned Olympians and Titans. In a test with 100 Fusers, one upgrade multiplied their output by 32 with five members, 1,024 with ten and 134,217,728 with all 27. A full Pantheon can therefore jump more than one late milestone if the Fuser supplies most of the Energy. These are isolated production tests. Time to reach a full Pantheon and M100 still needs playtesting.

Run `node --test scripts/milestones.test.cjs scripts/contributions.test.cjs scripts/tick-rewards.test.cjs` for threshold, upgrade, purchase and timer checks.

## Refunds and saves

Hermes discounts compound up to 95% off new equipment. Four repair upgrades restore destroyed levels for free. The game records the discount whenever it changes between purchases. Selling returns half the discounted equipment cost, and an amplifier respec returns the full discounted amount. Refunds do not count as newly earned resources. Levels from older saves lack a discount history and use the current catalogue price for refunds.

Run `node --test scripts/game.test.cjs` to check store transactions, discounts, the full amplifier unlock chain and old-save loading. The ladder test supplies the required balance for each purchase. Real-world time to reach the Void still needs playtesting.

## Reset pacing

Armageddon appears at Milestone 5. Each run needs 100M Energy, 1K Dark Energy and a positive Plasma payout. Spending earnings does not set the player back. Run totals clear on Armageddon.

Transcension appears at Milestone 8 (1 quadrillion lifetime Energy). Players who already transcended retain access. Each era needs two Armageddons and 25K Dark Energy. After the last Armageddon, earn 1T Energy in a single run. Another Armageddon restarts that rebuild. There is no waiting period.

The UI and store share the gates in [progression.ts](src/store/store-prestige/progression.ts). The preview uses the live payout calculation. Population and earnings can change while the confirmation is open. Run `node --test scripts/prestige.test.cjs` to check the boundaries.

## Balance 2 · first discoveries

The first five minutes can still buy four Solar Panels. Keep every Energy threshold, price, multiplier and the five-point-per-second idle Heart drain. Give the hatchling time to grow before the next cluster of features arrives.

| Discovery | Lifetime Energy | Minimum dragon age |
| --- | ---: | ---: |
| Heart and production | 50 | None |
| M1 · Amplifiers, Normal and Invincible | 1K | None |
| M2 · Producer upgrades, Hard and Lock-In | 10K | 25 minutes |
| M3 · Goal multipliers and Hard+ | 100K | 50 minutes |
| M4 | 1M | 75 minutes |
| M5 · Armageddon | 100M | 100 minutes |
| M6 / M7 | 10B / 1T | 125 / 150 minutes |
| M8 · Transcension | 1e15 | 200 minutes |

Dragon age follows the simulation, including credited offline time and existing age boosts. Saved focus minutes have no separate quota. Energy above the next target still compounds. The Nexus shows both requirements. Saves from before this experiment keep the milestones their lifetime total already earned. The original run and era requirements for prestige still apply.

Run `node scripts/simulate-discovery.cjs` to compare the Energy-only milestone with the discovery reached in the same run.

A fresh-save simulation started with 50 dragon taps and bought up to ten affordable Solar Panels, Wind Turbines or early Amplifiers every ten seconds during a Pomodoro. At ten minutes both builds earned 3.06B Energy. The original opened M5 and the experiment opened M1. With shopping between five-minute sessions, both earned 211.4M Energy and reached M5 at 100 minutes. Four 25-minute sessions with purchases between sessions reached M3 in both builds. These are controlled examples, not estimates for every player.

Watch for an excessive wait after the Energy goal is met. If players have no meaningful next action, shorten the age intervals before changing producer economics.
