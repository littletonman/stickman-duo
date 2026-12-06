# Stickman Duo — project log

## Vision

Two kids sharing a laptop should be able to start a colorful, silly fighting game in seconds. It should feel like a little arcade fighter without blood, accounts, an internet connection during play, or a numeric keypad.

## Requirements

- Two players share one browser and keyboard. Both can move, jump, crouch or dodge, attack, defend and activate a super.
- Before a match, each player picks a color, one of 21 offense weapons and one of three defensive items using illustrated cards and color swatches. All offense options include a different meter-powered super.
- Four arena choices plus Random: Rooftop, Sky Bridges, Liftworks, and Meteor Ridge. One-way platforms, moving lifts, fall knockouts, and warned meteors reward movement.
- Falling crates grant health, stronger hits, faster movement, an extra midair jump, instant super, brief invincibility, or a prank hit.
- Two round wins take the match. A double knockout replays that round. Players can pause, rematch or go back to loadouts.
- English interface, synthesized sound with mute, and an offline-ready indicator. No network required after the first successful load.
- Two computers can fight online in a private, two-seat room joined by a code or link. Both players use WASD + F/G/H, choose loadouts, and ready up before each match.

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

- Implemented: illustrated loadouts, four arenas, dash and double jump, impact poses, weapons and supers, defenses, pickups, match loop, mute, pause and rematch.
- Implemented: installable/offline shell, local run script and static distribution.
- Implemented: online rooms, shared loadouts, host arena selection, synchronized hazards and poses, reconnection, online rematches and two-seat limit.
- Hosted: [stickman.tianyuzhu.com](https://stickman.tianyuzhu.com/).
- Pending: playtesting with children on multiple physical laptop keyboards.

## Weapon balance

The weapon budget balances damage over time against reach and safety. Close attacks can deal higher sustained damage because they require closing the gap. Heavy attacks reward an opening with larger hits or knockback and leave a longer recovery. Ranged attacks trade damage, flight distance, projectile speed, spread, and reload time; the in-game picker describes the weakness of each weapon.

`npm run balance -- 16` plays 6,720 simulated rounds: all 210 distinct weapon pairings, both sides, 16 deterministic seeds. Rounds use Rooftop with matching defense choices, varied spawn gaps, no crates, and bots that move, attack, charge, dash, defend, and occasionally jump. Unfinished rounds are scored by remaining health at 30 seconds; near ties count as half a win. This is evidence about that bot policy on one arena, not a human win-rate estimate or a promise of map-wide balance.

| Offense | Normal HP per hit | Nominal reach (px) | Recovery (s) | Bot score |
|---|---:|---:|---:|---:|
| Knife | 10 | 80 | 0.24 | 47.5% |
| Great Sword | 15 | 122 | 1.2 | 62.7% |
| Bow | 8–21 | 535 | 1.08 | 51.6% |
| Pop Pistol | 6.4 | 470 | 0.33 | 48.4% |
| Spear | 10.5 | 156 | 0.64 | 48.6% |
| Boomerang | 7 | 328 | 1.1 | 55.0% |
| Ice Staff | 9.5 | 400 | 0.59 | 53.6% |
| Moon Hammer | 16 | 101 | 1.08 | 54.1% |
| Spring Glove | 10 | 82 | .35 | 48.1% |
| Slingshot | 6 | 380 | 0.76 | 45.9% |
| Spark Wand | 8 | 430 | 0.49 | 45.8% |
| Paint Blaster | 2.25 | 345 | 0.88 | 53.4% |
| Wind Fan | 8.5 | 470 | 0.52 | 40.3% |
| Star Toss | 6 | 395 | 0.31 | 51.4% |
| Foam Darts | 7 | 560 | 0.39 | 47.5% |
| Confetti Cannon | 13 | 380 | 1.15 | 46.1% |
| Ribbon Whip | 11 | 170 | 0.65 | 54.8% |
| Glow Saber | 10 | 92 | 0.35 | 49.6% |
| Bubble Blower | 9 | 395 | 0.49 | 48.6% |
| Glow Disc | 8.5 | 320 | 0.56 | 51.1% |
| Rocket Mitt | 10 | 250 | 0.9 | 45.8% |

Reach is measured from the attacker and excludes the target hitbox; returning shots can connect twice and spread weapons can hit with more than one projectile. Bow recovery excludes time spent charging.

Release targets: 40–60% roster-wide for each weapon and 30–70% for each individual pairing. This run reached **20/21** across the roster and **149/210** pairwise. Great Sword remained high (62.7%); the largest bot outliers were Boomerang vs Wind Fan (100% for Boomerang) and Bow vs Ribbon Whip (6.3% for Bow). The pairwise target is not met.
