# Stickman Duo — project log

## Vision

Two kids sharing a laptop should be able to start a colorful, silly fighting game in seconds. It should feel like a little arcade fighter without blood, accounts, an internet connection during play, or a numeric keypad.

## Requirements

- Two players share one browser and keyboard. Both can move, jump, crouch or dodge, attack, defend and activate a super.
- Before a match, each player picks a color, one of 21 offense weapons and one of three defensive items using illustrated cards and color swatches. All offense options include a different meter-powered super.
- Eight arena choices plus Random: Rooftop, Sky Bridges, Liftworks, Meteor Ridge, Glowwood (slopes), Snowcap Steps (walkable stairs), Sunset Splash (bounce pads), and Orbit Station (tilting bridge). The new maps use distinct local artwork and subtle drifting background details.
- Falling crates grant health, stronger hits, faster movement, an extra midair jump, instant super, brief invincibility, or a prank hit.
- Two round wins take the match. A double knockout replays that round. Players can pause, rematch or go back to loadouts.
- English interface, synthesized sound with mute, and an offline-ready indicator. No network required after the first successful load.
- Two computers can fight online in a private, two-seat room joined by a code or link. Both players use WASD + F/G/H, choose loadouts, and ready up before each match.
- VS Computer uses the P1 keyboard controls or the iPad touch controls offline. The computer draws a random loadout, and the last chosen difficulty is remembered on the device.

## Decisions

- Dependency-free ES modules, Canvas for the fight and native HTML buttons for selection. Lightweight custom physics handles gravity, platform collisions, dashes, double jumps and knockback; articulated poses react to momentum without simulating each limb as a separate rigid body.
- The compact controls avoid the number pad. Laptop key rollover is a hardware limit; this game never assumes an individual keyboard supports every three- or four-key combination.
- All game assets are local. A service worker precaches the game on HTTPS or localhost; the manifest lets compatible browsers install it. The source can also be served as-is from `site/`.
- Use stylized effects and a foam Pop Pistol. Losing a round is a cartoon knockout, not a graphic injury.
- Scale the arena to the available viewport while maintaining its 2:1 aspect ratio. Touch devices open to online play and show multitouch controls in battle. Landscape separates thumb controls from the arena; portrait shows a rotation hint. Same-device local play still uses a keyboard.
- Cloudflare's `stickman-duo` Worker serves `dist/` and routes `/api/room/:code` to one SQLite-backed, WebSocket-hibernating Durable Object per room. The relay stores seats and readiness; the creator's browser owns the match simulation. The second browser sends key edges and interpolates positions between roughly 24 snapshots per second. Hosts are trusted; there are no ranked games or public matchmaking.
- Active tabs can reconnect to a reserved seat for 30 seconds. Refreshes return the room to its lobby because the browser's live state is no longer available. The service worker never handles `/api/` requests.
- Releases can use `npm run deploy` with an authenticated Wrangler account. The `_headers` rule keeps the service worker revalidatable.

## Status

- Implemented: illustrated loadouts, eight arenas, dash and double jump, impact poses, weapons and supers, defenses, pickups, match loop, mute, pause and rematch.
- Implemented: installable/offline shell, local run script and static distribution.
- Implemented: online rooms, shared loadouts, host arena selection, synchronized hazards and poses, reconnection, online rematches and two-seat limit. Guests reconstruct moving and tilting platforms from the host's round clock.
- Hosted: [stickman.tianyuzhu.com](https://stickman.tianyuzhu.com/).
- Pending: playtesting with children on multiple physical laptop keyboards.

## Weapon balance

The weapon budget balances damage over time against reach and safety. Close attacks can deal higher sustained damage because they require closing the gap. Heavy attacks reward an opening with larger hits or knockback and leave a longer recovery. Ranged attacks trade damage, flight distance, projectile speed, spread, and reload time; the picker describes each weapon's weakness.

Run `npm run balance -- 16` for 13,440 simulated rounds: all 210 distinct pairings, both sides, 16 deterministic seeds on each of Rooftop and Meteor Ridge. Rounds use matching defenses, varied starting gaps, and no crates. The bots approach and kite, predict incoming and returning shots, and use dash, dodge, jump, block, and edge escapes. Meteor Ridge retains its platforms, cliffs, and falling meteors. Unfinished rounds are scored by health at 60 seconds; near ties count as half a win. These are bot scores on two arenas, not estimates of human win rates.

| Offense | Raw damage per normal hit | Nominal reach (px) | Base cooldown (s) | Rooftop | Meteor Ridge |
|---|---:|---:|---:|---:|---:|
| Knife | 9.4 | 80 + 18 | 0.30 | 40.5% | 37.0% |
| Great Sword | 15 | 122 | 1.24 | 50.3% | 47.9% |
| Bow | 10–18 | 490 | 0.56 | 53.3% | 56.9% |
| Pop Pistol | 8.1 | 485 | 0.32 | 52.0% | 47.0% |
| Spear | 10 | 159 | 0.72 | 45.5% | 43.4% |
| Boomerang | 7 | 328 | 0.82 | 50.6% | 46.0% |
| Ice Staff | 9.5 | 400 | 0.54 | 60.9% | 65.1% |
| Moon Hammer | 15 | 101 | 1.34 | 43.3% | 40.5% |
| Spring Glove | 9.5 | 89 + 66 | 0.40 | 38.4% | 46.3% |
| Slingshot | 8.8 | 390 | 0.57 | 38.1% | 47.6% |
| Spark Wand | 9.4 | 430 | 0.40 | 47.2% | 50.4% |
| Paint Blaster | 3.7 | 360 | 0.69 | 55.5% | 54.8% |
| Wind Fan | 8.5 | 415 | 0.62 | 52.3% | 60.3% |
| Star Toss | 7.4 | 425 | 0.28 | 43.9% | 43.4% |
| Foam Darts | 8.5 | 575 | 0.33 | 47.0% | 47.0% |
| Confetti Cannon | 12 | 380 | 1.42 | 55.9% | 60.4% |
| Ribbon Whip | 11 | 170 | 0.76 | 58.1% | 48.0% |
| Glow Saber | 10.5 | 98 | 0.44 | 44.1% | 41.4% |
| Bubble Blower | 7.9 | 375 | 0.64 | 55.0% | 60.2% |
| Glow Disc | 8.5 | 320 | 0.56 | 58.9% | 54.1% |
| Rocket Mitt | 10 | 250 | 0.86 | 59.2% | 52.2% |

Health damage is 30% of the raw value. The balance table and difficulty results below were measured at the previous 35% setting. Reach excludes the target hitbox and lists grounded lunges separately. The cooldown column excludes windup, travel, charge, and whiff recovery. Returning shots can hit twice, but the return deals 55% of outbound damage, can be parried to end the flight, and must finish before a new throw. Spread attacks can hit with multiple projectiles.

The previous release accepted Spring Glove below 40% overall. Combat v2 targets at least 19/21 overall within 40–60% and at most two matchups per arena outside 15–85%. After three passes, Rooftop reached **18/21 overall, 200/210 pairwise** and Meteor Ridge **16/21 overall, 207/210 pairwise**; both missed the target.

- Rooftop pairwise exceptions (first weapon's score): Knife vs Ribbon Whip **0.0%**, Knife vs Wind Fan **3.1%**, Spring Glove vs Bubble Blower **3.1%**, Bow vs Moon Hammer **93.8%**, Bow vs Spear **90.6%**, Paint Blaster vs Glow Saber **90.6%**, Foam Darts vs Ribbon Whip **9.4%**, Foam Darts vs Glow Saber **9.4%**, Knife vs Glow Disc **12.5%**, Spear vs Ice Staff **12.5%**.
- Meteor Ridge: Boomerang vs Ice Staff **9.4%**, Ice Staff vs Ribbon Whip **90.6%**, Knife vs Bubble Blower **14.1%**.

Run `node difficulty.js` for the scripted 250 ms player's difficulty check. After tuning, its win rates were **89.7% / 66.7% / 32.1% / 7.1%** (Easy / Normal / Hard / Expert). Normal rounds had medians of **39.2s on Rooftop** and **38.1s on Meteor Ridge**, below the 45–90s target.
