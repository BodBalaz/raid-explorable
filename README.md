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

## License

MIT — see `LICENSE`.
