# The Cartographer's Last Commission

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/ujincn/the-cartographers-last-commission/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/ujincn/the-cartographers-last-commission/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An original escape-room game for the make.fun bounty *Make the best escape room game*:
an attic of an old cartographer, one room in a single frame, three chained locks and
every clue hidden in plain sight. Pure static files, no network request, no library,
no binary asset — the room is drawn in Canvas 2D and every sound is synthesised in
WebAudio, so the whole game is source you can read.

## Play

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open <http://localhost:8080> in a desktop browser. Click what catches your eye; what
you find goes into the satchel along the bottom. `L` opens the logbook, `Escape` puts
down what you hold.

## The room

- **One room, one frame** — a moonlit attic study: skylight, star chart, bookshelf,
  cartographer's desk, a painting hung crooked, an oak door with three rings set in it.
- **Three locks, one chain** — a brass three-dial lock on the drawer, a keypad safe
  behind the painting, and a three-ring star lock on the door.
- **Clues in plain sight** — a star chart circles three constellations and counts their
  stars; four gilt numerals stand on the upper shelf; the rug's knots trace the same sky.
- **A satchel and a logbook** — the lens, the crank and the star key are carried and
  used; the logbook notes every clue as it is found, and nudges only once the room stalls.

## Structure

`game/src/` keeps one job per file: `layout.js` holds the room's geometry, the
`render-*.js` files paint it, `state.js` keeps every flag, `puzzle-*.js` judge the three
locks, `clues.js` and `inventory.js` carry the finding, `audio.js` synthesises the
feedback and `main.js` runs the one loop. `main.ts` at the root hands the game in: it
copies `game/` and `screenshots/` to the output and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).