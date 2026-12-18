# Copy checklist — author pass

Hack Club's Explorables rules: AI may help with up to ~30% of the code, but **all of the
writing must be your own**. The sentences currently in `index.html` and `js/story.js` are
draft scaffolding written to show the layout. Rewrite every one of them in your voice
before submitting. Keep each chapter's "why" short (2–4 sentences) and make sure it still
lands the point listed under "must land".

## `index.html`

| Where | Must land | Notes |
|---|---|---|
| Hero (`kicker`, `h1`, `hero-sub`, `hero-lede`, `hero-legend`) | What this is and the invitation to pull a drive | Title can change; if it does, update `README.md`, `index.html` `<title>`/OG tags and the repo description |
| `#hook` — lead + visible `.why` | Nothing protects this by default; a dead drive takes exactly the photos it held | The `.why` is visible from the start on purpose |
| `#copies` — lead, `.try`, gate question, `[data-why]` | A mirror survives one death and costs half your capacity | Gate `data-correct="survive"` |
| `#stripes` — lead, `.try`, gate, `[data-why]` | Striping buys speed/space and one dead drive breaks every photo | Gate `data-correct="die"` |
| `#parity` — lead, XOR card title/sub, second lead, `.try`, gate, `[data-why]` | Parity is a check, not a copy; a missing block is recomputed from the survivors; only one failure is covered | Gate `data-correct="survive"` |
| `#twice` — lead, `.try`, gate, `[data-why]` | Two independent checks cover two failures; you pay a second drive of capacity | Gate `data-correct="survive"` |
| `#nested` — lead, `.try`, gate, `[data-why]` | Mirror pairs: one per pair survives, both in one pair dies; compare with RAID 5 on the same four drives | Gate `data-correct="survive"` |
| `#spare` — lead, `.try`, gate, `[data-why]` | A hot spare takes over automatically and costs an idle drive; it is not a backup | Gate `data-correct="auto"` |
| `#rebuild` — lead, `.try`, `.calc`, visible `.why` | Rebuilds take hours; a second failure during a rebuild is fatal; bigger drives are riskier | Calculator numbers are rough (150 MB/s) |
| `#bitrot` — lead, widget, visible `.why` | A parity check detects a silent bit flip but cannot tell whether data or parity is wrong | Widget messages live in `js/story.js` |
| `#sandbox` — lead, `.fineprint` | Invitation to build and break (2–12 drives); be honest that the speed multipliers are rough | |
| `#backup` — lead + visible `.why` | Deletion is not damage; RAID is not a backup | |
| `#recap` — lead, five cards, `.sources` | Redundancy is a budget; one-line summary per level | Check the two outbound links still work |
| Footer | Credit line, repo link | |

## `js/story.js` (XOR and bit-rot widget strings)

Search for `msg.textContent` and `eq.innerHTML`. Rewrite the status messages:

1. XOR: after erasing B — what is gone and what is still available.
2. XOR: during recovery — what equation is being used.
3. XOR: after recovery — why the result is guaranteed correct.
4. Bit rot: after rotting a bit in A or P, after "Repair A from B and P" in both cases, and the reset message.

Also the button labels (`Erase block B`, `Recover B`, `Rot a bit in A`, `Rot a bit in P`,
`Repair A from B and P`) live in `index.html`.

## Strings generated in `js/rig.js` and `js/main.js`

These are UI mechanics, short enough to leave, but read them once so you know what they say:

- drive aria-labels and the `ok` / `dead` flag
- `Drive N removed.`, `Rebuilding drive N from the surviving blocks…`, `Drive N rebuilt. Array healthy again.`
- the failed-array note
- the sandbox verdict sentences in `js/main.js` (`verdict()`)

## Before submitting

- [ ] Every row in the tables above rewritten by you
- [ ] Read the whole page on a phone and on a laptop
- [ ] `node --test test/` passes
- [ ] Live URL loads from GitHub Pages
- [ ] Submit at https://explorables.hackclub.com/ with the live URL and the blurb from `README.md`
