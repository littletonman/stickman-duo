# Stickman Duo — project log

## Vision

Two kids sharing a laptop should be able to start a colorful, silly fighting game in seconds. It should feel like a little arcade fighter without blood, accounts, an internet connection during play, or a numeric keypad.

## Requirements

- Two players share one browser and keyboard. Both can move, jump, crouch or dodge, attack, defend and activate a super.
- Before a match, each player picks a color, one of 13 offense weapons and one of three defensive items using illustrated cards and color swatches. All offense options include a different meter-powered super.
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
