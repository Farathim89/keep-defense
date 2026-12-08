// Prints the GitHub Release notes for one version, built from the NEWS list in js/news.js
// (the same text players see in the game's "What's new" note).
// Usage: node .github/scripts/release-notes.js 1.5.2
const fs = require('fs');
const path = require('path');

const v = process.argv[2];
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'news.js'), 'utf8');
// news.js only defines NEWS and some functions at the top level, so it can run on its own
const NEWS = new Function(src + '\nreturn NEWS;')();
const entry = NEWS.find(n => n.v === v);

const out = [
  'A night-time castle defense game: fling stick-figure raiders, train archers, cast spells, hire heroes and raise a hut into a castle town.',
  '',
  '## Play',
  '',
  '- **In the browser:** https://farathim89.github.io/keep-defense/',
  `- **On Windows:** download **Keep-Defense-v${v}.zip** below, unzip it anywhere and double-click \`Play Keep Defense.cmd\`. It updates itself whenever a new version comes out, and your saves are kept.`,
  '',
  `## New in ${v}`,
  '',
  ...(entry ? entry.items.map(i => '- ' + i) : ['- Small fixes and improvements.']),
];
process.stdout.write(out.join('\n') + '\n');
