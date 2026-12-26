# Dragon Focus

A local-first Expo 56 productivity game. Check in on Earth, pin a task, focus and harvest completed goals. Tap your dragon in the Lair to earn Energy and unlock production.

## Run locally

Use Node 24 and npm. Install the locked dependencies with `npm ci`. Run `npm run web` for development or `npm start` for the Expo device workflow.

For a production web preview run `npx expo export -p web`, then `npm run preview`. Open [the preview](http://localhost:4173). Saves belong to the current browser origin. Changing the hostname or port gives you a separate save.

## Checks

- `npm test` runs the game stores with in-memory storage stubs and no access to player data.
- `npx tsc --noEmit` checks route components and store types.
- `npm run lint` checks Expo and React conventions.
- [Refresh plan](REFRESH.md) lists the screens, intended changes and manual checks.

## Project memory

Use the Dragon Focus project (`dragon-focus`) in Prelint for product decisions. The root [review configuration](prelint.json) excludes generated output and installed packages. Automatic pull request reviews also require the [Prelint GitHub App](https://prelint.com/docs/configuration) to have access to the active repository.

## Art

The landing illustration, cavern and transparent stage atlas are separate files under `assets/images`. The atlas order and crop offsets live in `src/components/ui/Scenery.tsx`. Painted scenery and No Sprites Mode can be changed independently in Options.

## Audio

Open **Settings → General → Audio** to adjust music, effects and timer chimes. New saves start music at 20%. In an installed mobile build, allow notifications for lock-screen alerts. The speaker button beside Hide mutes or restores all audio. See the [audio plan and file guide](docs/audio.md) for the playback architecture, cue catalogue and manual checks. Run `npm test` for both game and audio tests.
