# Dragon Focus audio plan

1. **Prepare local assets.** Keep small, reusable interface effects separate from original instrumental loops. Use a warm harp and strings for exploration and a sparse, slower sound for work. Leave the original production files outside the shipped app.
2. **Centralize playback.** One root controller owns players, app visibility, gesture unlock, volume, looping, track changes and cleanup. Screens request semantic cues. Shared controls cover navigation and confirmation. Prevent overlapping feedback from one action or repeated taps.
3. **Map meaningful events.** Use soft taps for menus, tabs, choices and ordinary actions. Give gathering, purchases, goal completion, survey submission, awakening, evolution, milestones and timer transitions distinct feedback. Stay silent on typing, disabled actions, countdown ticks, background production and restored progress.
4. **Make quiet easy.** Preserve saved volume levels. Add master mute, music, effects, separate timer chimes and focus music preferences. Start music only by choice. Follow active work even when minimized, return to exploration for breaks and pause audio when hidden. No microphone or background playback.
5. **Verify.** Test routing, session boundaries, audio preferences, repeat protection, lifecycle and asset delivery. Run game tests, typecheck, lint, web export and a browser walkthrough with an isolated save.

## Where things live

| Path | Responsibility |
| --- | --- |
| `assets/audio/originals` | Three legacy interface recordings, retained for editing and excluded from the playback catalogue |
| `assets/audio/effects` | Nine short game-ready MP3 cues |
| `assets/audio/music` | Sanctuary for exploration and breaks, Stillwater for focused work |
| `src/assets/audio.ts` | Static Metro asset catalogue. Keys supply the cue and track types |
| `src/audio/preferences.ts` | Persistent defaults and volume bounds. The app store owns the saved values |
| `src/audio/AudioManager.tsx` | One controller below the hydration gate. Watches session, world and milestone transitions and app visibility |
| `src/audio/cues.ts`, `src/audio/policy.ts` | Cue requests, timer transitions, routing, relative levels and suppression of duplicate sounds |
| `src/audio/mixer.ts` | Player cache, live levels, switching and cleanup |
| `src/audio/output.ts`, `output.web.ts` | Expo Audio on native devices and Web Audio on browsers |
| `src/components/ui/CuePressable.tsx` | Shared press feedback. Use `cue={false}` when a store transition already produces a sound |
| `src/components/pages/options/AudioSettings.tsx` | Settings controls and previews |
| `scripts/audio.test.cjs` | Automated audio checks with isolated storage and a simulated output |

## Mixing and behavior

Open **Settings → General → Audio**. Music defaults off. Effects and timer chimes default on with independent volume. Mute all preserves the levels. Turning off Music during focus leaves work sessions silent apart from enabled cues. A paused session pauses its track. Backgrounding the app stops feedback and pauses the music, so chimes are foreground feedback only. Browser playback waits for an interaction after each reload.

The original instrumental recordings and the bell and reward recordings were created with OpenAI Sound. Both tracks use a three-second overlap at the loop point. The three existing project clips were trimmed and level-adjusted for tap, select and gather. Purchase is a shortened reward. The start and pause cues use variations of the bell. Awakening layers the bell with a slower reward.

To add a cue, place a short MP3 in effects, register it in the catalogue, set its level in policy and attach it to the successful action. Avoid creating a player in a component or playing feedback on each render.

## Manual checks

- Check a fresh launch, then enable music and move between the Lair, Earth and Settings. Navigation should keep the same track running.
- Start, minimize, restore, pause, resume and save a session. Listen for the track change and a single completion bell. Discard should skip the bell.
- Disable effects and test the timer preview. Set a level to zero, mute and reload. Re-enable audio and verify the saved levels.
- Check rapid taps, backgrounding, silent mode, audio interruptions and Bluetooth routing on physical devices before a mobile release.
