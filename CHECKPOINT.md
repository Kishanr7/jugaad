# Jugaad

- [PR 1](https://github.com/Kishanr7/jugaad/pull/1) merged as d05a8b7. [Production](https://jugaad.kishanr7.com/) uses direct Pages uploads from clean main. Use Node 22.12+.
- 24 parts, 30 campaign puzzles, 30 dailies, two passing solutions per puzzle. Keep the fixed-step simulation and part values stable. Run `npm test`, `npm run build` and `npm run test:e2e` for release.
- Hover, Tab or hold to inspect. Every puzzle has a goal and a first move. Campaign Hint → Show sketch → Trace on board guides the player without changing the build. Daily Guide keeps solutions private.
- Try Follow cargo on Gali 5, Gali 9 and Chhat 6. The market gate, wheels, flying lunch and pavilion reflections are in the local reel at `screenshots/Jugaad.mp4`. Sandbox → Ideas includes Kancha Express.
- A fresh blind review in round 22 chose Jugaad 5–0 for the first time. Chhat 6 and Gali 9 won against Lumino City, the cart against Poly Bridge, and the chain and editor against Contraption Maker. Round 21 was 4–1. Retain the same reference timings and fresh reviewers. Keep reference footage outside the game.
- Next, resolve the WebKit pagehide analytics error in SHIP-NOTES.md before merging the shipping notes. Run npm run test:live with PLAYWRIGHT_BASE_URL set to the production URL after a fix. Keep the console assertion and CSP intact. A physical Android performance check is pending.
