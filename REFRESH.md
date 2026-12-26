# Dragon Focus refresh

The [planning notes](https://docs.google.com/document/d/1fdTfDVOjQgUfM08HXTKSUiq9lqLq-mj4BUywXPil7Lo/edit?tab=t.ptsogkhsag46) put check-in, goals, focus and check-out at the centre of play. Treat old balancing suggestions as historical. Preserve saves, reward formulas, mode restrictions, paid entitlements and game milestones unless a change is called out below.

## Pass 1 • Establish a safe baseline

Keep the Expo 56 checkout and its Git history at C:\dev\Dragon-Focus. Compare the Expo 54 predecessor before considering an archive. Preserve both remote histories. Record the product brief in Prelint. Run the compiler and inspect startup on web. Check hydration before routing or applying offline progress.

## Pass 2 • Get to meaningful work

| Route | Friction | Change and acceptance check |
| --- | --- | --- |
| Index and landing | Entry drops players into an unexplained clicker | Offer a short interactive first task, with a direct path to play. Returning players bypass setup and can recover a live timer. |
| Earth | 50 Energy to enter, 200 to plan, 500 to focus | Put Today first. Show progress, next action and quick starts. Allow daily tools immediately. Preserve the Command Center and Hoard gates. |
| Goals and harvest | Advanced configuration before first success | Offer a quick task with normal store validation. Pin it, complete in focus, then review before harvesting. Verify no double reward. |
| Check-in and check-out | Long questions can leave the next page scrolled down | Reset scroll per step, preserve answers on Back, show progress and reliable exit. Check required check-in and repeat check-out. |
| Focus and breaks | Closing can count a zero-length session and navigate twice | Give an explicit end choice, clamp time, show progress, recover active sessions and keep quiet mode quiet. Test pause, resume, overtime and breaks. |

## Pass 3 • Make the world readable

| Surface | Change and acceptance check |
| --- | --- |
| Lair and Nexus | Separate transparent stage art from the scenery. Show the next Energy threshold and a clear tap target. Preserve tap feedback and no-sprites play. |
| Heart, production, special production, upgrades and prestige | Keep the economy intact. Make locked destinations legible, correct the daily gate action and align selected tabs with navigation. |
| Earth Command Center and Hoard | Preserve world clicks and offline calculations. Check unlock boundaries and background contrast. |
| Scrolls, records, logs, pact and market | Keep milestone locks. Ensure deep links select the intended section. Keep purchases and account services unchanged. |
| Options, survey preferences and guide | Separate scenery from sprites, default scenery on, persist changes, update opening instructions and reset chapter scroll. |
| Shared navigation and missing routes | Keep controls readable on narrow screens and widescreen web. Provide a way home from dead ends. |

## Pass 4 • Verify before handoff

Run TypeScript, lint, repeatable store tests and a production web export. Walk onboarding, daily actions, timer and settings in a browser. Inspect artwork boundaries and small-screen layout. Record failures, untested devices and any remaining work. Publish the feature branch if authorized and provide a runnable local preview. Native lifecycle, purchases, endgame balance and real-device accessibility require separate validation before release.

## Pass 5 • Progression and screen refinement

The second pass replaces the initial gates on productivity with an earned start to production. Saving full focus minutes gives 10 Energy per minute up to 50 lifetime Energy. Breaks, discarded sessions and Lock-In do not pay. Taps remain an alternative. The first active-age thresholds are now 25 minutes, one day and seven days. Existing older dragons advance to the appropriate stage when the world updates. The remaining stages retain their previous ages.

The header shows spendable Energy and Shards. Its thin progress bar uses lifetime Energy. Expand the balances to inspect metrics and switch the detailed panel. Try Dawn, Ember and Moonrise in Options. The scenery and character layers can be turned off separately. System reduced motion suppresses drifting sparks.

Review [the economy notes](BALANCE.md) before tuning prices. Preserve legacy item IDs. Production, sales, respecs and unlock charges must all use the same catalogue. Save migration tests cover the missing discount history on legacy purchases.

### Release checks still needed

- Test real interruptions, low memory, background timing and the software keyboard on both native platforms.
- Measure the time from the first Solar Panel to each prestige reset on longer playthroughs.
- Check every destructive confirmation with disposable saves.
- Account sync and real-money checkout remain unavailable. Keep the local save intact until a migration has been tested.
