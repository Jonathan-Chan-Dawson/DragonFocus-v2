# Living Earth performance and recovery

## Storage profile

Run `node --test scripts/save-load.test.cjs` against the mock device. Each window advances 100 foreground frames of 100 ms. Setup and the initial transaction are outside the measurement. The byte counter uses UTF-8 lengths of the actual serialized values, excluding storage keys and database overhead. Totals vary slightly with timestamps and IDs.

| Ten seconds | Key writes before → after | Bytes before → after |
| --- | ---: | ---: |
| Idle | 500 → 30 | 537,002 → 34,916 |
| First ten seconds of focus | 756 → 46 | 1,458,949 → 46,362 |
| Active focus, 50 Solar Panels | 1,000 → 50 | 1,854,366 → 49,273 |
| Focus with 1,024 historical records | 756 → 46 | 22,031,538 → 46,362 |
| Each producer at level 200, 1e444 balance | 1,000 → 50 | 1,935,781 → 56,554 |
| Same fleet at maximum earned milestone | — → 50 | — → 56,259 |

Each final window used 10 multiSet calls. Counting every key separately gives the conservative reduction of 94–95%. These local fixtures differ from the supplied numbers in building levels and history payload. A high balance alone doesn't establish earned milestone progress, so the last row explicitly sets earned energy and age. No baseline was captured for that additional fixture.

## Responsiveness checks

On this host, an isolated Milestone 100 simulation with 13 producers and 32 amplifiers at level 200 took 0.27 ms median and 0.96 ms at the 95th percentile per 100 ms world step. Recomputing fleet contributions and formatting all 45 amounts separately took 0.14 ms median and 0.42 ms at the 95th percentile. These are Node observations across 200 samples following 20 warmup steps. They exclude React layout, rendering, device storage latency and scrolling.

An isolated browser save retained a draft through a tab change and restored 8,973 amplifier levels after a reload. Three cycles through Records, Earth, Developer settings and Amplifiers each showed 23, 14, 36 and 15 accessible buttons respectively with no console errors. A running Stopwatch advanced from 00:03 to 00:04 over reload. Pausing and reloading again kept 00:04. This exercise does not establish native frame rate or rule out long-session memory growth.

Inactive dashboards suspend subscriptions and visual effects. Purchase dialogs subscribe to affordability only while open. Archives renders 20 graveyard entries at a time and reuses unchanged journal text. Milestone checks skip previously claimed rewards.

## Save and recovery contract

- The foreground clock coalesces simulation updates into one-second checkpoints. User transactions coalesce within one synchronous action, then flush in a microtask. Automatic completion, midnight changes, achievements, death, mode expiry, background transitions and offline replay flush without waiting for a routine checkpoint.
- The productivity key retains a complete fallback. A separate live timer references its base revision and excludes history, goals and surveys. Older single-key saves still load. A mismatched overlay cannot reinstate a completed session.
- One native batch runs at a time. Failed writes retry behind newer edits. Reset drains in-flight work and invalidates queued snapshots. Device storage is asynchronous. A force kill before a batch lands can lose recent changes. A batch is not a portable cross-key atomicity guarantee.
- An explicit background marker takes priority over the timer checkpoint. A running timer can reconstruct missed time from the saved timestamp after a foreground kill. An idle force kill without a background event has no new offline marker. The old online-progress timestamp had no readers.
- Survey dates and habit schedules use local days. Daily reward allowances retain UTC boundaries. Completed habits keep contributing until their streak is actually missed.
- Notification scheduling and cancellation can be checked with simulated time. To verify hardware delivery, test a signed native build with alerts permitted, sound on, and Android exact-alarm access confirmed. Start a timer, lock the phone and verify one chime. Repeat after extending, pausing and cancelling. Repeat offline and after relaunch. The browser cannot establish OS delivery.

## Separate balance review

Wind uses the focus streak and doubles during Pomodoro activity. Multiple short completed sessions can increment the streak more often than one equal-length session. Compare equal minutes with a fixed purchase schedule and matched idle time. Quiet (wall) and Stopwatch use break activity after the activation delay, so Heart and production can differ even when recorded focus minutes match. Compare countdown, timer, Quiet and Stopwatch across the same duration before deciding whether to align them. This pass leaves those rules, Heart rates and building multipliers unchanged.
