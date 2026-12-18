# MILLRACE SHADOW

[![make.fun](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/millrace-shadow/rank.svg)](https://make.fun/c/best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/millrace-shadow/reward.svg)](https://make.fun/c/best-stealth-game-20261216-1200)

A stealth game about a turning mill. The sails sweep four dark **sail-shade
lanes** across the yard — inside them, a warden's lantern belief barely
rises. Cross nine districts, crank the sluice gate open with both hands
(3.2 loud seconds), and slip out the east arch with the tide-pearls the
wardens taxed away.

Every warden holds a readable **belief**: the bubble over the surest guard
prints where she thinks you are, how sure she is, and how fast she forgets
("VERA BELIEVES EAST 62% · FORGETS 3.8s"). Gravel shouts, a sneak whispers,
a thrown pebble moves belief to the sound. At every decision the price is
numbered: **1 BANK $180** safe · **2 WAIT 2.4s** while the alarm cools ·
**3 CARRY $360**, caught loses all.

- **432 nights** (9 districts × 48), every one bot-proven beatable unseen
  (`node dev/verify.mjs` — breadth-first start → crank → exit, 432/432)
- **1,728 wardens · 1,296 pearls · 1,296 medals** (unseen / no pebble / under par)
- Controls: WASD/arrows or mouse move · Shift sneak · Q pebble · E crank ·
  1/2/3 price the next move · Tab warden codex · R replay · Enter next night

Play: serve this folder statically and open `game/index.html`, or run
`MAKEFUN_OUTPUT_DIR=out node main.ts` to build the dossier. No build step,
no network, no libraries — plain canvas and WebAudio synth.

Entered in [make.fun's best stealth game bounty](https://make.fun/c/best-stealth-game-20261216-1200).
MIT licensed.
