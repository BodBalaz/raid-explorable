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
| `#sandbox` — lead, `.fineprint` | Invitation to build and break; be honest that the speed multipliers are rough | |
| `#backup` — lead + visible `.why` | Deletion is not damage; RAID is not a backup | |
| `#recap` — lead, five cards, `.sources` | Redundancy is a budget; one-line summary per level | Check the two outbound links still work |
| Footer | Credit line, repo link | |

## `js/story.js` (XOR widget strings)

Search for `msg.textContent` and `eq.innerHTML`. Rewrite the three status messages:

1. After erasing B — what is gone and what is still available.
2. During recovery — what equation is being used.
3. After recovery — why the result is guaranteed correct.

Also the button labels `Erase block B` / `Recover B` live in `index.html`.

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
