# Lantern Lake — Dusk Fishing

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/haidildariell/lantern-lake-fishing-v4/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/haidildariell/lantern-lake-fishing-v4/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

https://make.fun/bounty/best-fishing-game-20261213-1200

A complete canvas fishing game for the make.fun bounty "Make the best fishing
game": fish a lantern-lit lake from sunset into night. Three spots (Lantern
Dock, Reed Shallows, Moon Deep), lure depth, and the lake clock decide which
species shadows cruise and bite — Sun Perch and Mirror Carp early, Dusk Pike,
Moon Catfish and the legendary Lantern Koi after dark.

Hold SPACE (or mouse) to charge the cast, release to throw, read the bobber,
hook inside the bite window, then fight the fish on a tension line: reel while
it rests, ease off through its surges or the line snaps. Every catch is counted
in the log with weight and coin value; coins buy rod, line and lure upgrades in
the shop (B), and gear visibly changes cast reach, tension calm and bite speed.
Synthesized WebAudio ambience and effects, keyboard + mouse + touch, no network.

Source layout: `game/src/data.js` (spots/species/gear), `game/src/render.js`
(scene + HUD painting), `game/src/main.js` (game logic), `game/src/audio.js`
(synth). `main.ts` hands the game and screenshots in via the vendored
make.fun dossier library.
