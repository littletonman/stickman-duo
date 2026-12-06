# Stickman Duo — project log

## Vision

Two kids sharing a laptop should be able to start a colorful, silly fighting game in seconds. It should feel like a little arcade fighter without blood, accounts, an internet connection during play, or a numeric keypad.

## Requirements

- Two players share one browser and keyboard. Both can move, jump, crouch or dodge, attack, defend and activate a super.
- Before a match, each player picks a color, one of seven offense weapons and one of three defensive items. All offense options include a different meter-powered super.
- Falling crates grant health, stronger hits, faster movement, double jump, instant super, brief invincibility, or a prank hit.
- Two round wins take the match. A double knockout replays that round. Players can pause, rematch or go back to loadouts.
- English interface, synthesized sound with mute, and an offline-ready indicator. No network required after the first successful load.

## Decisions

- Dependency-free ES modules, Canvas for the fight and native HTML controls for selection. The fixed simulation timestep is independent of drawing.
- The compact controls avoid the number pad. Laptop key rollover is a hardware limit; this game never assumes an individual keyboard supports every three- or four-key combination.
- All game assets are local. A service worker precaches the game on HTTPS or localhost; the manifest lets compatible browsers install it. The source can also be served as-is from `site/`.
- Use stylized effects and a foam Pop Pistol. Losing a round is a cartoon knockout, not a graphic injury.

## Status

- Implemented: loadouts, rooftop arena, weapons and supers, defenses, pickups, match loop, mute, pause and rematch.
- Implemented: installable/offline shell, local run script and static distribution.
- Pending: public hosting, and playtesting with children on multiple physical laptop keyboards.
