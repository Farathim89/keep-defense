# Keep Defense

A night-time castle defense game. Stick-figure raiders march on your home: grab them and fling them
into the air, train archers, cast spells, hire a knight, a ranger and a cleric, and raise a lonely hut
into a walled castle town. Thirty nights to survive, boss nights, blood moons, rain, fog and snow, a
harvest festival, an endless mode, three save slots, achievements and unlockable looks.

## Play

- **In the browser:** https://farathim89.github.io/keep-defense/ (always the newest version)
- **On your PC (Windows):** open the
  [latest release](https://github.com/Farathim89/keep-defense/releases/latest), download
  **Keep-Defense-v….zip**, unzip it anywhere and double-click `Play Keep Defense.cmd`. It opens the
  game in its own window and updates itself whenever a new version is out. Your saves are kept.

## For the developer

Plain HTML, CSS and JavaScript, no build step: open `index.html`. Code is in `js/`, one topic per
file (see the list at the top of `index.html`). `npm run format` tidies the code with Prettier.

To release a new version:

1. Raise `VERSION` in `js/core.js`.
2. Add an entry for it at the top of `NEWS` in `js/news.js` (players see it in the game after the update).
3. Commit and push to `main`.

The web version updates within minutes and the desktop launcher downloads it on its next start. A
GitHub Action (`.github/workflows/release.yml`) sees the new version and publishes a GitHub Release
for it, with the download zip and the notes from `NEWS`.
