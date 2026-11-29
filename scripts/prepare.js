// Copies the web fonts from npm packages into app/fonts so the app works fully offline.
const fs = require('fs');
const path = require('path');
const fams = {
  'bricolage-grotesque': [600, 700, 800],
  'hanken-grotesk': [400, 500, 600, 700],
  'ibm-plex-mono': [400, 500],
};
const dest = path.join(__dirname, '..', 'app', 'fonts');
fs.mkdirSync(dest, { recursive: true });
let missing = 0;
for (const [slug, weights] of Object.entries(fams)) {
  for (const w of weights) {
    const name = `${slug}-latin-${w}-normal.woff2`;
    const src = path.join(__dirname, '..', 'node_modules', '@fontsource', slug, 'files', name);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dest, name));
    else { missing++; console.warn('Font not found (system fallback will be used):', name); }
  }
}
if (missing && process.argv.includes('--strict')) {
  console.error(`Fonts: ${missing} missing. Run "npm install" first; an installer built now would look wrong.`);
  process.exit(1);
}
console.log(missing ? `Fonts: ${missing} missing` : 'Fonts copied.');

// The recorded grand piano: downloaded automatically on GitHub Actions (the release build) or with --samples,
// so the installed app plays real piano recordings. Without them the app uses its synthesised piano.
const { download, haveSamples } = require('./get-piano-samples.js');
if ((process.env.GITHUB_ACTIONS === 'true' || process.argv.includes('--samples')) && !haveSamples()) {
  download().then(n => { if (n < 8) console.warn('Recorded piano not included: the synthesised piano will be used.'); }, e => console.warn('Recorded piano not included:', e.message));
} else if (haveSamples()) console.log('Recorded piano: present.');


// The instrument library (GeneralUser GS: organs, brass, strings, choir, bass, drums and more), the same way.
const sounds = require('./get-sounds.js');
if ((process.env.GITHUB_ACTIONS === 'true' || process.argv.includes('--samples')) && !sounds.haveSounds()) {
  sounds.download().catch(e => console.warn('Instruments not included:', e.message));
} else if (sounds.haveSounds()) console.log('Instrument library: present.');
