# Dragon Focus playbook

The daily loop should make it easy to **choose one thing, do it, and come back tomorrow**. Earth owns the day. The Lair is where you spend what you earned.

## Four product pillars

| Moment | What the player needs | What the app does |
| --- | --- | --- |
| Plan | One achievable next step | Earth opens on Command Center. Start a session immediately or choose a task in Focus. Check in and check out beneath Earth. Use the sliders beside Energy to switch the stats panel. |
| Focus | A quiet place to work | Put the task and next step beside the clock. Capture saves distractions in Goals. Keep pause, mute and exit within reach. |
| Reflect | A useful record | Show time, tasks and habit checks for the selected week. Pick a pillar for the next session. Never judge an empty day. |
| Grow | A reason to return | Tap Earth to grow the population after earning 50 Energy. The dragon ages and earns upgrades. Reveal the next discovery, let multipliers compound and keep interruptions out of active sessions. |

## The daily survey

- **Check in.** Guided steps are the default. Choose One page in Settings → Surveys to scroll instead. Choose an existing task or habit, add a small task with a life pillar, or go straight to check-in. A priority becomes the default for Focus. Pinned goals stay intact.
- **During the day.** Tap the saved check-in to edit the plan. Change the priority, feeling or note without earning another daily streak credit. The globe itself always stays separate.
- **Check out.** See focus time and finished goals. Tick anything else you finished. Closing the form discards those selections. Confirming collects pending rewards together and makes those completions final. Lock-In keeps them banked.
- **Tomorrow.** A check-out note can remind you where to start. If you skipped check-out, the check-in still goes in your journal. Survey days follow local midnight. Game reward limits keep their existing UTC reset.

All answers are optional, including in modes that require survey completion. Expand extra questions for a longer review, quotes, advice and goal editing. Set the default under **Settings → Surveys**.

## Five life pillars

Personal covers self-care and recreation. Scholar covers learning. Athlete covers physical health. Entrepreneur covers career and money. Fellowship covers relationships and community. Balanced is the existing game bonus based on the lowest XP across the five.

Choose the pillar when planning work, or tap a row in **Week & pillars** for a new session. A session with several goals splits time equally between them. New sessions remember the original pillar if a task changes or disappears. Older sessions use known links. Unassigned minutes remain in the weekly total.

## Mode contract

| Mode | Available | Heart / harvest | Fury and commitments |
| --- | --- | --- | --- |
| Easy | Start | ×1 / ×1 | Standard |
| Normal | M1 | ×2 / ×2 | ×2 gain and cap |
| Invincible | M1 | ×½ / ×½ | Frozen |
| Hard | M2 | ×4 / ×4 | ×4, both surveys, no paid relief |
| Lock-In | M2 | Paused / ×4 later | Frozen, no game screens or harvesting |
| Hard+ | M3 | ×6 / ×6 | ×6, Hard rules, only Lock-In until death |

The [2.0 plan](https://docs.google.com/document/d/1fdTfDVOjQgUfM08HXTKSUiq9lqLq-mj4BUywXPil7Lo/edit?tab=t.ptsogkhsag46) has conflicting milestone and survey notes. This version follows its Options table. Normal is called Medium there. Lock-In+ means Lock-In with a Nuclear timer. It lasts up to seven days. Leaving early costs the dragon’s life. Standard timers can be stopped. Expiry returns to Normal or to Hard+ if committed.

## Living Earth and daily goals

Choose a task, start the timer and save your session. Leave a note of up to 140 characters if it will help you restart. “Pick up on page 42” appears when you return to that task. You can also leave the note blank.

Each pillar lights a different place. Scholar lights the Star library, Personal the Sun gardens, Athlete the Summit trail, Entrepreneur the Ember forge and Fellowship the Lantern quay. Time is divided between linked pillars. Breaks do not count. The scenery can follow the local time of day. To keep a fixed scene, turn off Follow local time on Earth under Settings → Appearance. Use your device’s reduced motion setting for less animation.

Earth through time records the scene at the end of the session that crosses 1, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000 or 10,000 total focus hours. Snapshots keep dates, counts and durations. Task text stays out of these snapshots. Older saves can reconstruct only the sessions still in their history.

In the Lair, give your dragon a name to see memories drawn from your recent sessions. From Milestone 0.75, look for Night Shift and knock three times to read the transmissions you've unlocked. These stories are optional and never interrupt a timer.

## Balance check

Run `node scripts/simulate-discovery.cjs` to compare shopping during a single 25-minute focus session. Every run begins with 50 dragon taps and the same purchases. The clock advances in ten-second steps. The simulation buys up to ten affordable items each visit, cheapest first, from Solar Panel, Wind Turbine and the first eight amplifiers.

| Return to the shop | Lifetime Energy at 25 minutes | Milestone |
| --- | ---: | ---: |
| Only at the end | 5,630 | 1 |
| Every five minutes | 83,900 | 2 |
| Every minute | About 65 million | 2 |
| Every ten seconds | About 1.2 quadrillion | 2 |

This simulation isolates how much earlier purchases compound. It does not measure how often people really shop. The age requirement slows discovery but still leaves a large incentive to interrupt work. A future experiment could let players choose purchases to queue during focus using the same prices and multipliers. Compare uninterrupted focus time and progress against manual shopping before changing the economy.
