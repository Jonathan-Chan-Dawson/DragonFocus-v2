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

Run `node --test scripts/milestones.test.cjs scripts/contributions.test.cjs scripts/tick-rewards.test.cjs scripts/producer-bonuses.test.cjs` for threshold, upgrade, purchase and timer checks.

### Producer bonuses and long-term stress test

Apollo, Artemis and Zeus double their linked Solar Panels, Lunar Panels and Lightning Rods respectively, once per patron. Every ten Type II levels double the entire statistic coefficient. For Resonance, the Fuser instead receives a separate ×2 to output so the milestone never doubles the exponent. Resonance starts at 50M Dark Energy and rises 20% per level like other Type II upgrades. Existing levels are retained.

Each transformed family contributes one multiplier equal to 1 + owned × raw statistic × its percentage / 100. Different families multiply together across all producers. Type II, patron and quantity bonuses stay outside this calculation. For example, 1,000 transformed Solar Panels at a 30-day check-in streak give every producer ×301. Selling the last panel removes the contribution until another is bought. The Void uses the same bounded square root of peak divided by current Energy as its base output.

Run `node scripts/simulate-producers.cjs` to compare 1,825 simulated days in isolated late-game stores. The reference scenario starts with 27 members, 100 each of Solar Panels, Time Machines and Fusers, all three transformed, and 1e25 lifetime Energy. Each day adds 100 focus minutes at 100 Heart ticks/s and a fixed 100M Dark Energy budget for Resonance. Every week the player splits Energy evenly across equipment slots, buying whole levels at catalogue prices. The model uses the live producer and amplifier formulas. It omits other global effects, resets, unlock time, damage and offline income.

| Next Resonance price | First day reaching M100 |
| --- | ---: |
| ×1.2 | 36 |
| ×2 | 79 |
| ×3 | 183 |
| ×5 | 444 |
| ×6 | 823 |
| ×7 | 1,439 |
| ×10 | Beyond five years |

With the current ×1.2 price growth, daily shopping reaches M100 on day 12 and shopping every 30 days reaches it on day 91. Adding the other producers, transforming Lunar Panels and Hydro Dams, checking out daily and completing five goals per day reaches it on day 36 with weekly shopping. With no transformations the reference fleet reaches M100 on day 43. Treat these as sensitivity checks. Actual time from a new save depends on how players earn currencies, unlock the Pantheon and choose their transformations.

## Refunds and saves

Hermes discounts compound up to 95% off new equipment. Four repair upgrades restore destroyed levels for free. The game records the discount whenever it changes between purchases. Selling returns half the discounted equipment cost, and an amplifier respec returns the full discounted amount. Refunds do not count as newly earned resources. Levels from older saves lack a discount history and use the current catalogue price for refunds.

Run `node --test scripts/game.test.cjs` to check store transactions, discounts, the full amplifier unlock chain and old-save loading. The ladder test supplies the required balance for each purchase. Real-world time to reach the Void still needs playtesting.

## Reset pacing

Armageddon appears at Milestone 5. Each run needs 100M Energy, 1K Dark Energy and a positive Plasma payout. Spending earnings does not set the player back. Run totals clear on Armageddon.

Transcension appears at Milestone 8 (1 quadrillion lifetime Energy). Players who already transcended retain access. Each era needs two Armageddons and 25K Dark Energy. After the last Armageddon, earn 1T Energy in a single run. Another Armageddon restarts that rebuild. There is no waiting period.

The UI and store share the gates in [progression.ts](src/store/store-prestige/progression.ts). The preview uses the live payout calculation. Population and earnings can change while the confirmation is open. Run `node --test scripts/prestige.test.cjs` to check the boundaries.

## First discoveries

Lifetime Energy unlocks milestones immediately. Spending and resets do not reduce it. Older saves retain claimed rewards. Armageddon and Transcension still require their run and era goals.

| Discovery | Lifetime Energy |
| --- | ---: |
| Heart and production | 50 |
| M1 · Amplifiers, Normal and Invincible | 1K |
| M2 · Producer upgrades, Hard and Lock-In | 10K |
| M3 · Goal multipliers and Hard+ | 100K |
| M4 | 1M |
| M5 · Armageddon | 100M |
| M6 / M7 | 10B / 1T |
| M8 · Transcension | 1e15 |

Run `node scripts/simulate-discovery.cjs` to compare shopping and focus patterns on isolated saves.

## Balance 3 · Apocalypse experiment on dev

Run `node scripts/simulate-apocalypses.cjs` for a controlled comparison and `node --test scripts/prestige.test.cjs` for unlock, reset, save and preview checks. No special Plasma wallets.

For one run with 100M earned Energy, 8B people, level 1 Sacrifice, no gods or spells and equal XP per path, the simulation pre-unlocks pairs in catalogue order. Results are rounded. They measure payout sensitivity, not days to unlock.

| XP per path | Pairs | Previous Plasma | Goal Power Plasma |
| ---: | ---: | ---: | ---: |
| 250 | 1 | 1,295 | 14,975 |
| 250 | 3 | 2,521 | 3,896,819 |
| 250 | 5 | 4,907 | 1,014,034,201 |
| 500 | 5 | 25,936 | 8,000,000,000 (cap) |

The fifth unlock costs 10B Plasma. Check how much the actual population has grown by then. Before promoting to main, measure the fraction of capped runs after a rebuild, days to each unlock, and whether low-loss conversion paths dominate. The current formulas deliberately keep the documented population ceiling.

Each unlocked pair multiplies potential Plasma by the cube root of its Goal Power product, with a neutral floor and a separate doubling per purchased level. Both paths must have five completions for their XP bonus. Goal Power uses percentage points, so ×2 gives 100 points. Balanced follows the lowest category. Gilds apply until Transcension. No extra payout for pressing a goal button repeatedly.

Roulette doubles potential payout and draws an eligible type uniformly once at confirmation. Only the drawn outcome applies. Sacrifice doubles its destruction level, Freeze and Wrath double duration, Reincarnation doubles Zombies, and Invasion doubles Cyborgs and nanobot duration. Shadow is never drawn. It explicitly trades the unspent Dark Energy wallet for doubled potential and resets selection to Sacrifice. It needs 1K in hand and some room under the population cap. This does not reduce earned totals. Direct losses leave at least one survivor in a viable colony. Hostiles can still destroy it later.

Effects last five simulated minutes. Repeated applications refresh to at least their normal remaining duration without stacking intensity. Freeze limits charging to sessions and breaks at half rate. Positive Fury gain during Wrath is ×5. Invasion applies a 10% production penalty in place of per-building random repairs. These are tuning choices for playtesting. Transcension clears timed effects, paid Apocalypse levels and goal gilds and activations. Permanent pairs, goal XP and levels remain.
