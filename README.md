# Lantern League — Rooftop Rumble

[![make.fun competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/heruruben-hub/soccer-game-20261207/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/heruruben-hub/soccer-game-20261207/reward.svg)](https://make.fun)

A 5v5 soccer game played at night on a caged city rooftop, built for
[make.fun](https://make.fun)'s best soccer game bounty. You are the
**Ember Foxes** against the **Jade Owls**: three minutes under the string
lanterns, wire walls that keep the ball live, and a keeper who guards the
near post. Shape a move with passes into space, press and slide-tackle to
win it back, and charge a rising shot past the keeper before the clock dies.

![Mid-attack on the rooftop pitch](screenshots/1-play.jpg)

## Play

Open `game/index.html` in desktop Chrome (any static server works too, e.g.
`npx serve game`). The game is plain HTML/CSS/JavaScript with no build step
and no network requests; all art is drawn on canvas and all sound — boots,
fence rattles, whistle, crowd — is synthesised live with WebAudio.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sprint (drains the stamina bar) |
| J or left click | Pass to a runner, aimed with the mouse |
| Hold Space / K, release | Charge and strike a rising shot toward the mouse |
| L / X / right click | Slide tackle |
| Q / Tab | Switch player |
| P / Esc | Pause |
| M | Mute |
| Enter | Kick off / rematch |

## How it plays

- **Complete match**: title screen, kickoff, live scoreboard and clock,
  goal celebrations with confetti and a swelling crowd, kickoff after every
  goal, full-time result with shots and possession, and a rematch.
- **Team AI**: formations slide with the ball, wings stretch the cage,
  support runners push up, the nearest Owl presses while the anchor protects
  the box, and both keepers shade the near post, catch, block and roll the
  ball out.
- **Ball feel**: passes lead the runner, shots rise and can beat the keeper
  in the air, blocks ricochet, and the cage fences bounce loose balls back
  into play.
- **Stamina**: sprinting is a resource — burn it chasing and you will be
  jogging when the counter-attack comes.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — pitch geometry, kits, formation, tuning
- `game/src/world.js` — match state, ball physics, goals, clock
- `game/src/ai.js` — pressing, support runs, keeper play, decisions on the ball
- `game/src/render.js` — skyline, lanterns, pitch, players, scoreboard, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised crowd, whistle and boot sounds
- `game/src/shots.js` — deterministic `?shot=start|play|goal|end` scenes
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (first by name is the cover)

## License

MIT — see [LICENSE](LICENSE).
