# Keep Defense

A night-time castle defense game. Stick-figure raiders march on your home: grab them and fling them
into the air, train archers, cast spells and raise a lonely hut into a walled castle town.
Thirty nights to survive, boss nights, rain, fog and snow, an endless mode, achievements and unlockable looks.

## Play

- **In the browser:** https://farathim89.github.io/keep-defense/ (always the newest version)
- **On your PC (Windows):** click **Code → Download ZIP**, unzip it anywhere and double-click
  `Play Keep Defense.cmd`. It opens the game in its own window and updates itself whenever a new
  version is out. Your saves are kept.

## For the developer

Plain HTML, CSS and JavaScript, no build step: open `index.html`. Code is in `js/`, one topic per
file (see the list at the top of `index.html`). `npm run format` tidies the code with Prettier.

To release a new version: raise `VERSION` in `js/core.js`, commit and push. The web version updates
within minutes, and the desktop launcher downloads it on its next start.
