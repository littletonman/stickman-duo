# Stickman Duo — project log

## Vision

Two kids sharing a laptop should be able to start a colorful, silly fighting game in seconds. It should feel like a little arcade fighter without blood, accounts, an internet connection during play, or a numeric keypad.

## Requirements

- Two players share one browser and keyboard. Both can move, jump, crouch or dodge, attack, defend and activate a super.
- Before a match, each player picks a color, one of seven offense weapons and one of three defensive items. All offense options include a different meter-powered super.
- Falling crates grant health, stronger hits, faster movement, double jump, instant super, brief invincibility, or a prank hit.
- Two round wins take the match. A double knockout replays that round. Players can pause, rematch or go back to loadouts.
- English interface, synthesized sound with mute, and an offline-ready indicator. No network required after the first successful load.
- Two computers can fight online in a private, two-seat room joined by a code or link. Both players use WASD + F/G/H, choose loadouts, and ready up before each match.

## Decisions

- Dependency-free ES modules, Canvas for the fight and native HTML controls for selection. The fixed simulation timestep is independent of drawing.
- The compact controls avoid the number pad. Laptop key rollover is a hardware limit; this game never assumes an individual keyboard supports every three- or four-key combination.
- All game assets are local. A service worker precaches the game on HTTPS or localhost; the manifest lets compatible browsers install it. The source can also be served as-is from `site/`.
- Use stylized effects and a foam Pop Pistol. Losing a round is a cartoon knockout, not a graphic injury.
- Scale the arena to the available laptop viewport while maintaining its 2:1 aspect ratio. Touch devices show a physical-keyboard notice rather than touch controls.
- Cloudflare's `stickman-duo` Worker serves `dist/` and routes `/api/room/:code` to one SQLite-backed, WebSocket-hibernating Durable Object per room. The relay stores seats and readiness; the creator's browser owns the match simulation. The second browser sends key edges and interpolates positions between roughly 24 snapshots per second. Hosts are trusted; there are no ranked games or public matchmaking.
- Active tabs can reconnect to a reserved seat for 30 seconds. Refreshes return the room to its lobby because the browser's live state is no longer available. The service worker never handles `/api/` requests.
- Releases can use `npm run deploy` with an authenticated Wrangler account. The `_headers` rule keeps the service worker revalidatable.

## Status

- Implemented: loadouts, rooftop arena, weapons and supers, defenses, pickups, match loop, mute, pause and rematch.
- Implemented: installable/offline shell, local run script and static distribution.
- Implemented: online rooms, shared loadouts, reconnection, online rematches and two-seat limit.
- Hosted: [stickman.tianyuzhu.com](https://stickman.tianyuzhu.com/).
- Pending: playtesting with children on multiple physical laptop keyboards.
