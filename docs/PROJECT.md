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

Run `npm run balance -- 48` for 40,320 simulated rounds: all 210 distinct pairings, both sides, 48 deterministic seeds on each of Rooftop and Meteor Ridge. Rounds use matching defenses, varied starting gaps and no crates. The bots approach and kite, predict incoming and returning shots, and use dash, dodge, jump, block, and edge escapes. Meteor Ridge retains its platforms, cliffs, and falling meteors. Unfinished rounds are scored by health at 30 seconds; near ties count as half a win. These are bot scores on two arenas, not estimates of human win rates.

The original bot ignored projectiles without a `delay` property. Replaying Boomerang vs Wind Fan on Rooftop with the backup branch's stats and 128 seeds per side, normalizing missing delay to zero changed Boomerang's result from 89.5% to 64.1%, without changing either weapon.

| Offense | Normal HP per hit | Nominal reach (px) | Recovery (s) | Rooftop | Meteor Ridge |
|---|---:|---:|---:|---:|---:|
| Knife | 9.4 | 80 + 18 | 0.3 | 48.1% | 41.4% |
| Great Sword | 15 | 122 | 1.24 | 52.7% | 55.3% |
| Bow | 10–21 | 535 | 0.42 | 50.4% | 48.7% |
| Pop Pistol | 7.3 | 470 | 0.32 | 55.4% | 52.6% |
| Spear | 10 | 159 | 0.72 | 47.1% | 54.7% |
| Boomerang | 7 | 328 | 0.82 | 53.7% | 47.0% |
| Ice Staff | 9.5 | 400 | 0.54 | 50.6% | 53.5% |
| Moon Hammer | 15 | 101 | 1.34 | 46.0% | 51.8% |
| Spring Glove | 9.5 | 82 + 51 | 0.45 | 39.4% | 34.2% |
| Slingshot | 8 | 380 | 0.64 | 47.2% | 47.9% |
| Spark Wand | 9 | 430 | 0.44 | 53.6% | 54.4% |
| Paint Blaster | 3 | 345 | 0.76 | 51.5% | 51.7% |
| Wind Fan | 8.5 | 470 | 0.46 | 51.4% | 53.9% |
| Star Toss | 6 | 395 | 0.28 | 52.6% | 52.2% |
| Foam Darts | 7.5 | 575 | 0.33 | 56.3% | 49.0% |
| Confetti Cannon | 12.5 | 380 | 1.25 | 52.4% | 53.3% |
| Ribbon Whip | 11 | 170 | 0.76 | 50.6% | 51.4% |
| Glow Saber | 10 | 92 | 0.47 | 46.6% | 42.6% |
| Bubble Blower | 8.7 | 395 | 0.53 | 50.8% | 53.0% |
| Glow Disc | 8.5 | 320 | 0.56 | 47.8% | 51.6% |
| Rocket Mitt | 10 | 250 | 0.86 | 45.7% | 49.9% |

Reach excludes the target hitbox and lists grounded lunge distance separately. Returning shots can connect twice; spread weapons can hit with more than one projectile. Bow recovery excludes charge time.

The targeted pass gave Spring Glove a grounded lunge with brief protection against small, low-damage projectiles, Knife a shorter unprotected step, Foam Darts a narrower and slower projectile, and Wind Fan less knockback. No base damage changed.

Release gates are 40–60% overall and 15–85% for each pairing, with up to two pairwise exceptions. Both maps landed at **20/21** overall and **209/210** pairwise. The two pairwise exceptions were Spring Glove vs Bubble Blower (14.6% on Rooftop) and Knife vs Wind Fan (13.5% on Meteor Ridge). Spring Glove's overall scores of 39.4% and 34.2% remain below the floor, so this branch was not deployed.

Glowwood ramp sanity check (`npm run balance -- 16 forest`, 6,720 rounds, not a release gate): **20/21** overall and **209/210** pairwise. Spring Glove was again the only overall outlier (35.9%) and went 0–32 against Pop Pistol in this bot run.
