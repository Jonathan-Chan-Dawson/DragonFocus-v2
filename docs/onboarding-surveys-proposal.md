# First visit and daily rituals

## Implemented on dev

- Enter Lair leads straight to the egg. Hatch at 25 minutes of dragon age and name the dragon at Great Wyrm (365 days). Existing preferences and stricter commitments stay in place.
- The Nexus shows Energy above the dragon and the Command Center shows Population above Earth. Taps share one rolling gain per target. During a burst the readout updates every 100 ms and pulses are at least 300 ms apart. The readout fades after 1.1 seconds of inactivity.
- New Easy saves open a single-page survey with priorities first. Both survey layouts keep unfinished answers on this device until the local day changes. Only submission applies the survey. Separate tasks created in the full goal editor are saved immediately.
- A morning priority can start a timer directly. The evening review can suggest an unfinished task for the next local day. It keeps the same task ID and due date. Checking out closes both drafts.
- The design notes below describe the original proposal. Reminder dismissal, additional analytics and comparative user studies remain future work. The existing post-checkout cycle and rename rules are unchanged.

## Original proposal

## Decision

Let a new player enter the Nexus immediately. Offer a check-in once they have something worth saving. A player who explicitly chooses a daily commitment should still get the gate they requested.

The [Command Center plan](https://docs.google.com/document/d/1fdTfDVOjQgUfM08HXTKSUiq9lqLq-mj4BUywXPil7Lo/edit?tab=t.1yezdzgkdsa2) calls both surveys optional. The [Settings plan](https://docs.google.com/document/d/1fdTfDVOjQgUfM08HXTKSUiq9lqLq-mj4BUywXPil7Lo/edit?tab=t.2yvlgyb59397) defaults the Hatchery gate on and requires both rituals for Hard and Hard+. The previous Lair route applied the default gate to the entire Lair. In a fresh browser the invitation to explore led to a locked page and a naming prompt. Remove that contradiction for new Easy saves. Keep the explicit Hard, Hard+ and Lock-In rules.

## Pass A · The first useful minute

1. Keep Riverside and the egg. Offer **Start focus** and **Meet Ember**. No preference quiz. Use the default name until someone taps it to rename.
2. Focus opens one ready-to-start short timer. Offer one optional task line and the usual duration control. Show what the timer will do if the phone locks. Ask about alerts at this point. Denial leaves the timer usable.
3. Ember opens the existing Nexus. One tap produces real Energy. Put the next affordable purchase and its price near the dragon. Teach the first Solar Panel at the moment it becomes useful. Avoid making players read the guide or complete a survey first.
4. Return to the Command Center with exactly one primary action for the current state. A running timer takes precedence. After the first saved session, show one result from the session and the next useful action. Never open a survey over the timer or its completion screen.

## Pass B · One record per local day

| Moment | Default interaction | What the answer changes |
| --- | --- | --- |
| Morning | “What deserves your next focus?” Pick an existing task, type one, or skip. | Pin that same task and offer its timer. Reuse any priority already chosen. |
| Optional context | One of five pinned feelings, with More for the rest. | Journal entry and the existing mood effect. Explain the effect once. |
| After work | “Where should you pick up?” Offer the last task’s saved next step. | Save to that task. Do not ask again at checkout. |
| Evening | Show saved focus time, completed work and one unfinished priority. Offer “Carry forward”, “Leave it”, or “Done”. | Tomorrow suggests the same task without duplicating it or silently changing its due date. |

Use the existing survey preferences, mood icons, Journal and daily rewards. Keep guided and one-page layouts on the same draft and submission logic. Offer reflection, difficulty, notes and planning details on demand. If the user opens the app late, offer one reflection without requiring a retrospective morning form on Easy. Never invent a check-in. Show what a skipped day does to Solar and Lunar streaks.

**Skip** leaves rewards and streaks untouched by the action and dismisses the reminder for that day. **Save** confirms exactly what was recorded. Editing a saved answer cannot pay a second reward. If a strict mode requires a ritual, allow deliberate confirmation without sensitive text. Explain the requirement before mode activation. Aiming for under 15 seconds for a routine check-in is a usability target to test.

## Evidence and limits

- [Apple onboarding guidance](https://developer.apple.com/design/human-interface-guidelines/onboarding) and [NN/g on contextual help](https://www.nngroup.com/articles/onboarding-tutorials/) support teaching a control during its first real use. Test whether players can start work and find the egg unaided.
- [GOV.UK form structure](https://www.gov.uk/service-manual/design/form-structure) recommends a purpose for each question and branching only when relevant. [W3C multi-page forms](https://www.w3.org/WAI/tutorials/forms/multi-page/) supports explicit optional steps, progress and navigation. Test large text, screen readers, Back, draft recovery and keyboard focus on both layouts.
- [A sampling experiment](https://pubmed.ncbi.nlm.nih.gov/32909448/) found longer questionnaires increased burden in a student sample. [A systematic review](https://pubmed.ncbi.nlm.nih.gov/33656451/) covers diverse contexts. Neither establishes an ideal number of prompts for Dragon Focus. Test completion time and usefulness independently.
- [A progress-monitoring meta-analysis](https://pubmed.ncbi.nlm.nih.gov/26479070/) supports recording progress. [A planning field experiment](https://www.hks.harvard.edu/publications/using-implementation-intentions-prompts-enhance-influenza-vaccination-rates) motivates testing an optional time cue for the next task. Its vaccination setting limits direct transfer. Do not promise a retention lift.
- [Android notification guidance](https://developer.android.com/develop/ui/compose/notifications/notification-permission) supports requesting access in context. Separate a timer alert from optional daily reminders.

## Pass C · Validate before rollout

Use isolated saves for first-time focus users, idle-game explorers and returning planners. Ask people to focus without naming a dragon, find the first building, skip a check-in, resume a draft and carry a task into tomorrow. Compare the current first run with direct access. Then compare a compact daily card with guided steps while holding rewards constant.

Measure time to first timer, first saved session, first Solar purchase, abandoned prompts and next-day task resumption. At seven days compare completed focus minutes, return rate, voluntary check-ins, streak loss and reported interruption. A rise in form submissions alone is insufficient. Use consented event counts only, with no mood values, task text or journal contents.

Regression cases include a fresh install at 23:59, local midnight during a timer, daylight saving, changing zones, relaunch and offline replay, double submission, editing a completed day, strict mode activation, a paused commitment, denied notifications and restoring a legacy save. Verify one reward per local day, no duplicate goal, no accidental bypass of commitments and no daily prompts over active work.

## Product comparisons to prototype

| Reference | What to try in Dragon Focus | What to evaluate |
| --- | --- | --- |
| [Finch goal creation](https://help.finchcare.com/hc/en-us/articles/37779940291213-Creating-and-Completing-Goals) lets a person add a goal to a tracking area optionally. | Make pillar choice optional for capture. Explain the category reward when someone chooses to link a pillar. | Can someone record an idea without knowing what a pillar is? |
| [Day One templates](https://dayoneapp.com/guides/tips-and-tutorials/templates/) work independently of reminders. | Offer a saved set of reflection questions separately from reminder timing. | Can someone reflect on demand without enabling daily notifications? |
| [Forest session tags](https://help.forestapp.cc/zh-TW/articles/12760083-%E5%A6%82%E4%BD%95%E8%A8%AD%E5%AE%9A%E6%A8%99%E7%B1%A4) can be assigned after a session. | Let players label a focus block from the completion view without delaying the start. | Preserve original rewards when editing the label. No retroactive double credit. |
| [Todoist task capture](https://www.todoist.com/help/todoist/get-started/todoist-glossary-cA60laWMH) separates quick capture and organization. | Use the same task ID in the morning ritual, timer and evening review. | Can a user who typed a task once find it in all three places? |

These examples suggest interaction choices. They provide no comparative evidence that one design improves retention.
