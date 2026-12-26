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

The last milestone is at 1e146 lifetime Energy. The Singularity costs five times that in spendable Energy, leaving a purchase to pursue beyond milestone 50. Its former price was 5e440.

## Refunds and saves

Hermes discounts compound up to 95% off new equipment. Four repair upgrades restore destroyed levels for free. The game records the discount whenever it changes between purchases. Selling returns half the discounted equipment cost, and an amplifier respec returns the full discounted amount. Refunds do not count as newly earned resources. Levels from older saves lack a discount history and use the current catalogue price for refunds.

Run `node --test scripts/game.test.cjs` to check store transactions, discounts, the full amplifier unlock chain and old-save loading. The ladder test supplies the required balance for each purchase. Real-world time to reach the Void still needs playtesting.

## Reset pacing

Armageddon appears at Milestone 5. Each run needs 100M Energy, 1K Dark Energy and a positive Plasma payout. Spending earnings does not set the player back. Run totals clear on Armageddon.

Transcension appears at Milestone 8 (1 quadrillion lifetime Energy). Players who already transcended retain access. Each era needs two Armageddons and 25K Dark Energy. After the last Armageddon, earn 1T Energy in a single run. Another Armageddon restarts that rebuild. There is no waiting period.

The UI and store share the gates in [progression.ts](src/store/store-prestige/progression.ts). The preview uses the live payout calculation. Population and earnings can change while the confirmation is open. Run `node --test scripts/prestige.test.cjs` to check the boundaries.
