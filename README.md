# Stickman Duo

**Play:** [stickman.tianyuzhu.com](https://stickman.tianyuzhu.com/) on a computer with a keyboard.

A cartoon arena duel for two players on one laptop. No account, controller, or number pad needed. Pick an attack, a defensive item, and a color, then win two rounds to take the match.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Dodge / crouch | S | ↓ |
| Attack | F | , |
| Defend | G | . |
| Super | H | / |

Tap dodge to duck out of the way; keep holding to crouch. For the Bow, hold attack to charge and release to fire. Dealing and taking damage fills the super meter. Grab falling crates for boosts, but watch out for the red prank crate. Press Esc or P to pause.

## Run and publish

Start the local server (Python 3) with `npm run dev` and open http://127.0.0.1:4173/. Run `npm test` for the simulation tests. Use `npm run build` to copy the self-contained site to `dist/` for any static HTTPS host; no npm dependencies are needed.

To publish the production Worker, authenticate Wrangler with `npx wrangler login` in the Cloudflare account that manages `tianyuzhu.com`, then run `npm run deploy`. This builds `dist/` and publishes it using `wrangler.jsonc`. It targets the `stickman-duo` static Worker and the `stickman.tianyuzhu.com` custom domain only. After a release, purge only that hostname if a Cloudflare edge cache still serves the previous version.

Wait for **Offline Ready** after the first visit. Revisit the same address in the same browser profile or install the game from the browser menu to play without a connection. Offline storage can be removed by clearing site data or by the browser. When releasing updated assets, change the precache version in `site/sw.js` and add any new required files to its asset list.

See [the living project notes](docs/PROJECT.md) for requirements and decisions.
