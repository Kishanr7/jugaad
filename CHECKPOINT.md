# Jugaad

- [Production](https://jugaad.kishanr7.com/) uses direct Pages uploads from clean main. The 2 January 2027 [tray-counts release](https://github.com/Kishanr7/jugaad/pull/23) is live at `2bf910e` (Pages `f689a54c`, rollback `11a0e590`). Use Node 22.12+.
- [PR #24](https://github.com/Kishanr7/jugaad/pull/24) merged as `85b6a50`. It patched `ws` to 8.23.4 under Wrangler’s Miniflare dependency. This development-only change needed no deployment. Review the override when upgrading Wrangler.
- The game has 30 campaign puzzles and 24 dailies, with two solutions each outside Shuru. New players start with the six Shuru puzzles, whose slot boards place and join parts by themselves. Shuru stars follow the price, and hints never cap them. Merge or deploy only when Kishan says so.
- Keep the fixed-step simulation and part values stable. Check `npm test`, `npm run test:depth`, `npm run build` and `npm run test:e2e`. Only Shuru, Gali 1 and 2, and Gali 7 (one plank on the wall peg is its intended answer, from round fourteen) are exempt from depth.
- Each new part acts once in the tray. Hover, Tab or hold to replay its demo. Unplayed campaign puzzles without a walkthrough show one line after six idle seconds. Campaign Hint → Show sketch → Trace on board guides the player without changing the build. Daily Guide keeps solutions private.
- Try Follow cargo on Gali 5, Gali 8 and Chhat 6. V2 saves import only preferences. Older shared builds open watch-only.
- A fresh blind review in round 22 chose Jugaad 5–0 for the first time. Chhat 6 and Gali 9 won against Lumino City, the cart against Poly Bridge, and the chain and editor against Contraption Maker. Round 21 was 4–1. Retain the same reference timings and fresh reviewers. Keep reference footage outside the game.
- See SHIP-NOTES.md for each release, its rollback link and the WebKit exceptions. A physical Android performance check is pending.
