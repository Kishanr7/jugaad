# Jugaad

- [PR 1](https://github.com/Kishanr7/jugaad/pull/1) merged as d05a8b7. [Production](https://jugaad.kishanr7.com/) uses direct Pages uploads from clean main. Use Node 22.12+.
- Round one on `feat/round-one` has 24 campaign puzzles, 14 dailies and two solutions each. The live site still runs v1. Leave this branch unmerged and undeployed.
- Keep the fixed-step simulation and part values stable. Check `npm test`, `npm run test:depth`, `npm run build` and `npm run test:e2e`. Only Gali 1 and 2 are exempt from depth.
- Hover, Tab or hold to inspect. Every puzzle has a goal and a first move. Campaign Hint → Show sketch → Trace on board guides the player without changing the build. Daily Guide keeps solutions private.
- Try Follow cargo on Gali 5, Gali 8 and Chhat 6. V2 saves import only preferences. Older shared builds open watch-only.
- A fresh blind review in round 22 chose Jugaad 5–0 for the first time. Chhat 6 and Gali 9 won against Lumino City, the cart against Poly Bridge, and the chain and editor against Contraption Maker. Round 21 was 4–1. Retain the same reference timings and fresh reviewers. Keep reference footage outside the game.
- Gate 8 passed on both browsers. See SHIP-NOTES.md for the WebKit console exception and asset verification. A physical Android performance check is pending.
