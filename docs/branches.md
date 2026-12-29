# Dragon Focus versions

Use **feature/living-earth** for the current redesign. Use **refinement/classic-ui** to compare with the previous preview. All the older local branches lie on the same line of development, so there is no work to merge from those checkpoints into Living Earth.

## From oldest to newest

| Branch | What was added by this point | Where it was found at the start of the redesign |
| --- | --- | --- |
| `master` | Original app. This is still the GitHub default. | Local and GitHub at `78d11c9` |
| `feature/dragon-focus-revival` | Rebuilt screens, habits, sound, dragon dialogue and Riverside expeditions. | Local and GitHub at `2195c97` |
| `balance` | The balance experiment was reverted. Original building multipliers and quicker idle Heart decay are retained. The local copy also has fleet fixes and guide changes. | GitHub at `7f18e0d`, local two commits ahead at `edc9bfd` |
| `feature/focus-first` | Focus planning, five pillars, mode commitments and Nuclear timer warnings. | Local at `9b4866b` |
| `balance-2` | Dragon-age checks on milestone reveals, Earth population taps and priority check-ins. | Local at `f006e00` |
| `refinement/classic-ui` | Command Center, shared timer setup, streamlined Lair and Ministry reports. | Local at `0b05e6d` |
| `feature/living-earth` | Current redesign with Field Notes, district history, Roost memories and Night Shift. | New local branch based on `0b05e6d` |

`origin/HEAD` points at GitHub’s default branch. The `origin/` entries are the last known GitHub versions, not extra local projects. Git branches track code. A preview’s saved game belongs to that browser and address.

## Keeping future work simple

Use Living Earth as the review branch. Once reviewed, publish it and merge through a single pull request into the default branch. Keep the previous preview available until acceptance. Before removing any old branch, verify its latest changes are included and backed up. No old branch was deleted or rewritten during this pass.
