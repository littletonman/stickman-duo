# Stickman Duo

**Play:** [stickman.tianyuzhu.com](https://stickman.tianyuzhu.com/). Choose **2 Players · Same Device**, **VS Computer**, or **Play Online** before picking a fighter. Same-device play requires a keyboard; the other two modes support touch.

A cartoon arena duel for two players on one laptop. No account, controller, or number pad needed. Pick an attack, a defensive item, and a color, then win two rounds to take the match.

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Dodge / crouch | S | ↓ |
| Attack | F | , |
| Defend | G | . |
| Super | H | / |

Pick from 21 illustrated weapons and three defenses. In local setup, P1 uses WASD and F to pick cards, and P2 uses the arrows and comma. The shared arena cards also support Tab and Enter. Pick a map or choose Random.

Jump again in the air, or double-tap left or right to dash in that direction. Tap dodge to duck out of the way; keep holding to crouch. Heavy hits can launch you, and falling off a cliff loses the round. The Rooftop has no cliffs; Sky Bridges has gaps, Liftworks has moving platforms, and Meteor Ridge marks a danger zone before each meteor falls. Grab falling crates for boosts, but watch out for the red prank crate. For the Bow, hold attack to charge and release to fire. Dealing and taking damage fills the super meter. Press Esc or P to pause local play.

Four more arenas add different terrain: walk the forest ramps in **Glowwood**, climb **Snowcap Steps** without jumping, launch across **Sunset Splash** with bounce pads, or time your crossing on **Orbit Station**’s tilting bridge. All eight maps also work in VS Computer and online. Scroll the arena cards sideways on narrower screens.

## Play against the computer

Choose **VS Computer** from the home screen. Pick **Easy**, **Normal**, **Hard**, or **Expert** alongside your fighter and arena. The computer gets a random loadout, and your last difficulty is remembered on that browser. Use the Player 1 keyboard controls or the on-screen touch controls. Once the game shows Offline Ready, you can start a computer match without internet.

Watch for the weapon flash: press **Defend** just before contact to parry and stun the attacker, or dodge through the hit. Punish missed attacks while your opponent recovers. Falling off the arena still ends the round immediately.

## Play online

On two computers, open **Play Online**. One player selects **Create room** and shares the four-character code or room link. The other opens the link or enters the code in **Join room**. Pick your own fighter; the host also picks the arena. Press **Ready**; the match starts when both players are ready. **Both** players use WASD to move, jump and dodge, and F, G and H to attack, defend and use a super. The room accepts exactly two players; after a match, both choose **Rematch** to play again.

Online play requires an internet connection, and the creator's browser runs the fight. If a connection drops, the game waits up to 30 seconds for that tab to reconnect. Refreshing or reopening a tab returns both players to the lobby instead of resuming the fight. Local two-player mode remains available offline.

On a phone, hold the device sideways: the game displays sideways even if portrait orientation is locked. On a tablet, play upright or sideways. Put your thumb on the left side to bring up the joystick. Drag sideways to move, up to jump (return to center before jumping again), down to dodge, or flick sideways to dash. Use **Attack**, **Defend**, and **Super** with your other thumb. For full-screen play, add Stickman Duo to the Home Screen from Safari’s Share menu. Touch controls work online and against the computer; two players sharing one device still need a keyboard.

## Run and publish

Start the local server (Python 3) with `npm run dev` and open http://127.0.0.1:4173/. Run `npm test` for the simulation tests. Use `npm run build` to copy the self-contained site to `dist/` for any static HTTPS host; no npm dependencies are needed.

For local online-room development, run `npm run build && npx wrangler dev` to serve the website and WebSocket relay together. The Python server supports only local play.

To publish the production Worker, authenticate Wrangler with `npx wrangler login` in the Cloudflare account that manages `tianyuzhu.com`, then run `npm run deploy`. This publishes the built assets and the `FightRoom` Durable Object relay using `wrangler.jsonc`. It targets the `stickman-duo` Worker and the `stickman.tianyuzhu.com` custom domain only. After a release, purge only that hostname if a Cloudflare edge cache still serves the previous version.

Wait for **Offline Ready** after the first visit. Revisit the same address in the same browser profile or install the game from the browser menu to play without a connection. Offline storage can be removed by clearing site data or by the browser. When releasing updated assets, change the precache version in `site/sw.js` and add any new required files to its asset list.

See [the living project notes](docs/PROJECT.md) for requirements and decisions.
