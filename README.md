# The Principles of RAID

**What RAID actually buys you — and what it costs.**

An interactive, single-page explorable for the [Hack Club Explorables challenge](https://explorables.hackclub.com/).

Live: **https://bodbalaz.github.io/raid-explorable/**

You start with ten photos on four drives and nothing protecting them. Pull a drive,
watch photos vanish, then rebuild the album one idea at a time: mirroring, striping,
the XOR trick behind RAID 5, double parity, mirror pairs, hot spares, the danger of the
rebuild window, and silent corruption (bit rot). Then a sandbox where you can build any
layout with 2 to 12 drives and try to break it. The last chapter is the one people get
wrong: RAID is not a backup.

## Chapters

| # | Chapter | Interaction |
|---|---------|-------------|
| 00 | The album | Four independent drives, click to pull one |
| 01 | Copies (RAID 1) | Mirror two drives, survive one failure |
| 02 | Stripes (RAID 0) | One chunk per drive; one dead drive breaks every photo |
| 03 | The XOR trick (RAID 5) | Flip bits to see parity, erase a block and recover it, then rebuild a dead drive in a 4-drive array |
| 04 | Two failures (RAID 6) | Five drives, two check blocks, kill up to three |
| 05 | Mirror pairs (RAID 10) | Four drives in two pairs; kill a pair to break it |
| 06 | Hot spare | Pull one drive; the array rebuilds onto an idle spare automatically |
| 07 | The rebuild window | Kill a second drive mid-rebuild, plus a rebuild-time calculator |
| 08 | Silent corruption (bit rot) | Rot a bit in data or parity, then try to repair A from P |
| 09 | Build your own | Sandbox: level × 2–12 drives × drive size, live metrics, kill and rebuild |
| 10 | RAID is not a backup | Delete a photo, then rebuild — the drive returns, the photo does not |
| 11 | Recap | Five cards and two links |

## No backend, no build step

Everything runs in the browser: plain HTML, CSS and ES modules. The RAID maths lives in
`js/sim.js` as pure functions, so the teaching sections and the sandbox share one model
and it can be tested without a browser.

Open it locally with any static server (ES modules do not load from `file://`):

```
npx serve .
```

Run the model tests (Node 20+):

```
node --test test/
```

## Files

```
index.html          page structure and copy
css/style.css       design tokens, rig, drive bays, responsive rules
js/sim.js           RAID model: layout, failure survival, capacity, speed
js/rig.js           drive-bay renderer, photo album, metric tiles, hot spare, rebuild
js/story.js         guess gates, XOR widget, bit-rot widget, section wiring
js/main.js          sandbox controls and bootstrap
test/sim.test.mjs   node:test suite for the model
img/favicon.svg     hand-written SVG
COPY.md             checklist for the author's copy pass
```

## Accessibility

- Every drive is a real `<button>` with a label; keyboard operable; `:focus-visible` rings.
- Status changes are announced with `aria-live`; guess results are marked with text as well as colour.
- Block roles use a letter (D / M / P / Q) as well as colour.
- `prefers-reduced-motion` disables animations; layout works from 320 px up with no horizontal scroll.

## Submitting to the challenge

Paste the live URL into the form at <https://explorables.hackclub.com/>, then use this as
a starting point (rewrite it in your own words along with the page copy — see `COPY.md`):

> **The Principles of RAID** — Your photos live on four drives. Pull one out and watch what RAID
> does: copies, stripes, the XOR check that rebuilds a missing block, two failures,
> mirror pairs, a hot spare, and what happens when a second drive dies mid-rebuild.
> Then try to break your own array (2–12 drives) in the sandbox. Ends with the part
> everyone gets wrong: RAID is not a backup.

## License

MIT — see `LICENSE`.
