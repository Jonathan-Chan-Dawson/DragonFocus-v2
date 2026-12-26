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

## Focus and shopping

[Focus economy](src/data/calculations/focus-economy.ts) uses saved seconds. Each full minute pays 1 Dark Energy. The first five minutes add up to 10 Energy each toward 50 lifetime Energy. Subsequent minutes pay 1K Energy. After 25 total minutes, each additional whole minute beyond ten in the current session also earns 25K. A first 25-minute session with no taps pays 20,050 Energy. The next pays 400K, before Heart production. Discarded sessions and breaks earn no payout. Lock-In suspends these payouts.

Fleet capacity starts at 0.5 Energy per Heart tick and doubles every 50 saved minutes. Producers and amplifiers work at full strength up to capacity. Above it, each tenfold increase in raw output adds another capacity. This applies before goal bonuses, spells and Heart speed. The shop displays raw output and the next doubling. Existing equipment stays owned, but highly amplified fleets may initially produce much less. No Energy is automatically spent.

Charge rises 0.5 points per second. It falls 5 points per second toward idle and offline targets, or 0.25 during focused activity and the protected portion of a break. Starting a scheduled break holds excess charge for the five-second handoff. Pausing restores the normal activity rules.

### Fresh-save checks

Run `node --test scripts/focus-economy.test.cjs`. In a 100-minute simulation the player starts with a newly spawned dragon, no taps and no tasks. After each timer the game advances one second and buys up to ten of the cheapest available Solar Panels, Wind Turbines and first eight amplifier types. The tests also exercise buying until funds run out. Rewards vary with boosts, check-ins and shopping strategy.

| Session pattern | Earlier Energy | Rebalanced Energy |
| --- | ---: | ---: |
| 1 × 100 min | 50 | 1.97M |
| 2 × 50 min | 12K | 1.75M |
| 4 × 25 min | 203K | 1.52M |
| 10 × 10 min | 5.16M | 877K |
| 20 × 5 min | 211M | 1.37M |

A separate accelerated scenario used four 25-minute sessions a day, short breaks and one harvested task per session. The clock skipped overnight without offline income. Both shopping strategies first qualified for Armageddon on session 24, on day six. This is a simulation, not a calendar requirement.

## Reset pacing

Armageddon appears at Milestone 5. Each run needs 100 saved focus minutes, 100M Energy, 1K Dark Energy and a positive Plasma payout. Spending earnings does not set the player back. Run totals clear on Armageddon.

Transcension appears at Milestone 8 (1 quadrillion lifetime Energy). Players who already transcended retain access. Each era needs 1,000 saved focus minutes, two Armageddons and 25K Dark Energy. After the last Armageddon, earn 1T Energy in a single run. Another Armageddon restarts that rebuild. Earlier saves count their recorded lifetime focus toward the first run and era under these rules. Subsequent resets count from their own saved-time baseline. Fleet capacity survives both resets.

The UI and store share the gates in [progression.ts](src/store/store-prestige/progression.ts). The preview uses the live payout calculation. Population and earnings can change while the confirmation is open. Run `node --test scripts/prestige.test.cjs` to check the boundaries.
