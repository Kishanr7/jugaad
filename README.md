# Jugaad

Build a tea cart out of bamboo and scooter tyres, float lunch up to a balcony or ring a bell from the ground. Drag scrap into a paper diorama, connect the pieces and press **Chalo!**. The cheapest working contraption wins, with fewer parts breaking ties.

The game has 24 parts, 30 campaign puzzles across Shuru, Gali, Chhat and Rasoi, 24 rotating dailies and a free-build sandbox. A daily win shares its score with a link that lets friends watch the machine and try the same puzzle. New players start with Shuru, and finishing it opens the first puzzle of every other world. Solve a puzzle or try it five times to open the next one in that world. Progress stays in local storage, and **Options** can save it to a file and load it back. Shared builds travel in the URL fragment. The static site has no user accounts. Cloudflare Web Analytics measures visits without setting cookies.

## Gameplay GIF

![A ladoo rolls across the first bridge onto a thali, then a goat pushes the tea cart to its stall](docs/gameplay.gif)

## Run locally

Use Node 22.12 or newer. The repository pins the Node 22 line in `.nvmrc`.

```sh
npm ci
npm run dev
```

On a phone, turn to landscape. Tap a tray item or drag it into the scene. Wide phones put the tray on the right to make room for the stage. **Options → Move tray down** puts it along the bottom. Pinch to zoom and pan.

Read **Goal** at the top. The piece in the marigold ring is your cargo. Each goal has a drawn destination, like a thali, a tea stall, a doorway or a bell. Get the cargo to the green spot inside it. Hover over a part, focus a tray item with Tab, or press and hold on a touchscreen to learn what it does. You can also inspect a joint, the cargo or the goal itself.

Use **Hint** for a first move, then **Next hint** for setup advice. **Show sketch → Trace on board** puts a removable guide behind your pieces. You still place and connect everything yourself. **Parts** explains the pieces and joints for this puzzle. The daily **Guide** offers a nudge without revealing the solution.

Line up two dots for a ₹2 nail. The centre of a wheel or tyre, or a beam's middle on a fixed piece, snaps with a ₹4 hinge so it can turn. Drag the assembly to move it, or drag the rotate handle to pivot it. The **Joins** card at the end of the tray names each join the puzzle offers. Ropes come in at Chhat 5 and rubber bands at Rasoi 1, and **Join** lets you pick one where the puzzle has it. Without a rope, dots that are apart stay apart: make them touch. Tap a joint to change or untie it.

Press **Chalo!** and try following the cargo. Pause, scrub, rewind or play at half speed. **More → Review** replays a win. **See miss** revisits the moment that explains the miss: the closest approach, longest hold or spill, or where the cargo ended up if it never got nearer. These replays use the recorded frames and cost no tries. Reset returns to the editor. **Options → Restore best** retrieves your lowest-cost successful machine. Undo gets your last edit back.

Run a puzzle again and a faint copy of the cargo, marked **last try**, repeats your previous run beside the new one, so you can see what the change did. With reduced motion, the dotted path of your last miss stays up instead. From the second miss that stops short or runs out of time, the card compares it with your closest try on this visit. After a win, the game quietly tests your machine without each part and each joint. If it still works without one, the card says so, but never which: finding it is up to you, and it doesn't cost stars. Shuru, shared machines and the sandbox leave all of this out.

In **Sandbox → Ideas**, try catching a ladoo with a flying bucket, loading a train with falling marbles or delivering lunch by balloon. Each machine is editable. Undo after opening a machine to recover your previous build.

On desktop, use Tab and Enter to add a part, X to change selection, arrows to move, Shift for fine steps, R or Shift+R to rotate, F to flip, and Delete to remove. Alt-drag moves one piece while keeping its ropes and bands. Use J, arrows and Enter to connect anchors. K cycles joints. Ctrl+Z and Ctrl+Y undo and redo. Space runs or resets.

Clearing the browser or changing phones loses local progress, and Safari can delete it after about a week of use without a visit. **Options → Save progress to a file** keeps stars, best machines, unfinished builds, tries, the daily streak and settings in one small file. **Load progress**, on the first screen and in Options, shows what the file and this device hold before it changes anything, then adds the two together. The better result stands on each puzzle, unfinished builds already on the device stay, and streaks are never added up. The file holds no name or account.

## Verify

```sh
npm test
npm run test:depth
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

The build type-checks the project and enforces a 2,500,000-byte gzip limit for the entire `dist` folder. Playwright builds a separate test copy in `.e2e`, starts Vite preview and writes before/after images to `screenshots/`. WebKit runs when installed. Node and both browsers check the same three 600-step hashes. Run `npm run og` with Chromium installed to regenerate the committed 1200×630 preview.

## Add a puzzle

1. Copy an entry from [gali.json](src/levels/gali.json) into the chosen world array, or add a separate puzzle to [daily.json](src/levels/daily.json). Keep existing IDs and daily order stable. Follow [level.schema.json](src/levels/level.schema.json).
2. Set a unique `id`, the `world`, title, task, rupee `budget`, `stock` counts, the `power` flag and, from the fourth Gali puzzle on, a `silly` badge part from the stock. Optional `powerAfter`, the time `limit` and `goal.holdSteps` count 60 Hz simulation steps. Daily #1 starts on the UTC date in `DAILY_EPOCH` in [progress.ts](src/progress.ts).
3. Place fixed rectangular `platforms` and pre-supplied `fixtures`. Coordinates are centres on a 1200×600 stage with positive Y down and the floor at 550. Rotation `rot` runs from 0 to 23 in clockwise 15° increments. A fixture moves unless it has `fixed: true`. A goal names a fixture in `target`, a rectangle with `x, y, w, h` and one of `deliver`, `hold`, `bell`, `switch`, `carry` or `timed`. Give it a `place` from [places.ts](src/art/places.ts) so the player sees where the cargo is going. `ground`, `side` and `shift` position that drawing. None of them change the physics. Run `npx tsx scripts/destinations.mts` to see each board's sketch in `docs/round-nine/`.
4. Supply different `solutions.obvious` and `solutions.cheap` builds. Each has `parts` and `joints` arrays. For example, the first bridge costs ₹12 for the plank and ₹2 for the nail.

```json
{
  "parts": [{"id": "p1", "kind": "plank", "x": 597, "y": 290, "rot": 0}],
  "joints": [{"kind": "nail", "a": "post1", "ai": 2, "b": "p1", "bi": 1}]
}
```

5. Joint ends reference IDs and local anchor indices. Centre is 0, left 1, right 2, top 3 and bottom 4. Choose `nail`, `hinge`, `rope` or `band`. Count joints in the budget.
6. Run `npm test`. The [level suite](tests/unit/levels.test.ts) discovers every puzzle, validates its data, rejects empty wins and simulates both solutions. Run all references after any change to [part constants](src/parts.ts). For incompatible physics or share schema changes, bump `VERSION` in [links.ts](src/links.ts), review golden hashes and rerun both browser checks.

## Deploy on Cloudflare Pages

Connect this repository to Pages. Set the build command to `npm run build`, the output directory to `dist`, and the Node version to 22.12 or newer. Set `VITE_SITE_URL` to the public origin for share links and Open Graph tags. It defaults to `https://jugaad.kishanr7.com`. Regenerate the preview with the same variable if the origin changes.

Built with TypeScript, Vite, PixiJS v8, deterministic Rapier 2D and Web Audio. All illustrations and sounds are generated in code. [MIT licence](LICENSE) · [Feedback](https://github.com/Kishanr7/jugaad/issues)
