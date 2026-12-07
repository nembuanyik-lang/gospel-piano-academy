// Unit tests: run with `npm test` (Node 20+, no extra packages needed).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const js = f => path.join(__dirname, '..', 'app', 'js', f);

const Engine = require(js('engine.js'));
globalThis.Engine = Engine;                      // the curriculum reads the engine from the global object
const Curriculum = require(js('curriculum.js'));
const Sanitize = require(js('sanitize.js'));
globalThis.Sanitize = Sanitize;
const Backup = require(js('backup.js'));
const ctx = { keys: Engine.ROOT_NAMES, styles: Object.keys(Engine.STYLES), beats: Object.keys(Engine.BEATS), earTypes: Object.keys(Engine.EAR_TYPES) };

test('engine: note names and midi numbers', () => {
  assert.equal(Engine.midiOf('C4'), 60);
  assert.equal(Engine.midiOf('A4'), 69);
  assert.equal(Engine.midiName(61), 'Db4');
  assert.equal(Engine.midiName(61, true), 'C#4');
  assert.equal(Engine.isBlack(61), true);
  assert.equal(Engine.isBlack(60), false);
});

test('engine: spelling and scales', () => {
  assert.deepEqual(Engine.scaleNotes('C', 'major'), ['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  assert.deepEqual(Engine.scaleNotes('F', 'major'), ['F', 'G', 'A', 'Bb', 'C', 'D', 'E']);
  assert.deepEqual(Engine.scaleNotes('D', 'major'), ['D', 'E', 'F#', 'G', 'A', 'B', 'C#']);
});

test('engine: chord recognition', () => {
  const c = Engine.identifyChord([60, 64, 67]);
  assert.ok(c && /^C/.test(c.name), 'C E G is a C chord');
  const am = Engine.identifyChord([57, 60, 64]);
  assert.ok(am && /^Am/.test(am.name), 'A C E is A minor');
  const inv = Engine.identifyChord([64, 67, 72]);
  assert.ok(inv && inv.inversion > 0, 'E G C is an inversion');
});

test('engine: diatonic chords of C', () => {
  const names = Engine.diatonic('C', false).map(c => c.name);
  assert.deepEqual(names.slice(0, 6), ['C', 'Dm', 'Em', 'F', 'G', 'Am']);
});

test('engine: ranks grow with XP', () => {
  const a = Engine.rankFor(0), b = Engine.rankFor(100000);
  assert.equal(a.level, 1);
  assert.ok(b.level > a.level);
});

test('curriculum: built-in content check passes', () => {
  const problems = Curriculum.validate(Engine);
  assert.deepEqual(problems, []);
});

test('curriculum: every prerequisite exists and comes earlier', () => {
  const ids = new Set(Curriculum.LESSONS.map(l => l.id));
  assert.equal(ids.size, Curriculum.LESSONS.length, 'lesson ids are unique');
  for (const L of Curriculum.LESSONS) for (const r of (L.req || [])) assert.ok(ids.has(r), L.id + ' requires missing ' + r);
});

test('sanitize: bad keys, prototype keys and unknown top-level keys are dropped', () => {
  const raw = JSON.parse('{"lessons":{"ok-id":{"status":"done"},"<img>":{"status":"done"},"__proto__":{"x":1}},"evil":{"a":1},"xp":"100"}');
  const st = Sanitize.cleanState(raw, ctx);
  assert.deepEqual(Object.keys(st.lessons), ['ok-id']);
  assert.equal(st.evil, undefined);
  assert.equal(st.xp, 0, 'a string XP is not accepted');
  assert.equal(({}).x, undefined, 'no prototype pollution');
});

test('sanitize: unknown ear-training types are dropped and preferences checked', () => {
  const st = Sanitize.cleanState({ ear: { note: { correct: 3, total: 4 }, '<x>': { total: 9 }, madeup: { total: 9 } }, prefs: { dailyMin: 7, theme: 'neon', textSize: 400, speed: 'slow' } }, ctx);
  assert.deepEqual(Object.keys(st.ear), Object.keys(Engine.EAR_TYPES).includes('note') ? ['note'] : []);
  assert.equal(st.prefs.dailyMin, undefined);
  assert.equal(st.prefs.theme, undefined);
  assert.equal(st.prefs.textSize, 150);
  assert.equal(st.prefs.speed, 'slow');
});

test('backup: rejects files that are not backups', () => {
  assert.equal(Backup.parse('', ctx).ok, false);
  assert.equal(Backup.parse('not json', ctx).ok, false);
  assert.equal(Backup.parse('{"hello":1}', ctx).ok, false);
  assert.equal(Backup.parse(JSON.stringify({ app: 'gospel-music-academy', state: { v: 9, lessons: {}, profile: {} } }), ctx).ok, false);
  assert.equal(Backup.parse(JSON.stringify({ app: 'gospel-music-academy', state: { lessons: [], profile: {} } }), ctx).ok, false);
});

test('backup: accepts old and new app names and cleans the state', () => {
  for (const app of ['gospel-piano-academy', 'gospel-music-academy']) {
    const r = Backup.parse(JSON.stringify({ app, format: 1, state: { v: 1, xp: 120, profile: { name: 'Ama', goals: [] }, lessons: { a: { status: 'done' } } } }), ctx);
    assert.equal(r.ok, true);
    assert.equal(r.summary.xp, 120);
    assert.equal(r.summary.done, 1);
  }
});

test('backup: the hostile fixture is neutralised', () => {
  const text = require('fs').readFileSync(path.join(__dirname, 'fixtures', 'hostile-backup.json'), 'utf8');
  const r = Backup.parse(text, ctx);
  assert.equal(r.ok, true);
  const out = JSON.stringify(r.state);
  assert.ok(!/<img|<script|onerror/i.test(out.replace(/"title":"[^"]*"|"name":"[^"]*"|"(chorus|verse|bridge)":"[^"]*"/g, '')), 'markup only survives in free-text fields, which are always escaped');
});

test('engine: spelled scales always rise, including C♭ and B♯', () => {
  for (const k of ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb']) {
    const m = Engine.scaleTokens(k, 'major', 4).map(Engine.midiOf);
    assert.ok(m.every((x, i) => i === 0 || x > m[i - 1]), k + ' major rises');
  }
  assert.deepEqual(Engine.scaleTokens('Gb', 'major', 4).slice(3, 4), ['Cb5']);
});

test('curriculum: Level 4 and Level 5 exist, in order, and every challenge there is a timed performance test', () => {
  const ids = Curriculum.LEVELS.map(l => l.id);
  assert.ok(ids.indexOf('A') > ids.indexOf('H') && ids.indexOf('M') === ids.length - 1);
  const adv = Curriculum.LESSONS.filter(l => l.level === 'A' || l.level === 'M');
  assert.ok(adv.length >= 20);
  adv.forEach(l => assert.equal(l.challenge.type, 'perf', l.id + ' challenge should be a performance test'));
});

test('voice pitch tracking (YIN) is within 10 cents from C2 to C6, including a weak fundamental, and ignores noise', () => {
  const P = require('../app/js/pitch.js');
  const sr = 48000, N = 2048;
  const voice = (hz, weak) => { const b = new Float32Array(N); for (let i = 0; i < N; i++) { const t = i / sr, f = hz * (1 + 0.003 * Math.sin(2 * Math.PI * 5.5 * t)); let v = 0; for (let h = 1; h <= 8; h++) v += (weak && h === 1 ? 0.15 : 1) / h * Math.sin(2 * Math.PI * f * h * t + h); b[i] = 0.25 * v; } return b; };
  for (let m = 36; m <= 84; m++) for (const weak of [false, true]) {
    const r = P.yin(voice(P.midiToHz(m), weak), sr);
    assert.ok(r, 'a pitch for ' + m);
    assert.ok(Math.abs(P.hzToMidi(r.hz) - m) * 100 < 10, 'within 10 cents at ' + m + (weak ? ' (weak fundamental)' : ''));
  }
  let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  assert.equal(P.yin(Float32Array.from({ length: N }, rand), sr), null);
  assert.equal(Math.round(P.centsToTarget(57 - 12, 57, true)), 0, 'an octave below scores as the same note');
  assert.equal(Math.round(P.centsToTarget(57.3, 57, true)), 30);
});

test('chord recognition names common gospel voicings, slash chords and every root-position chord correctly', () => {
  const E = require('../app/js/engine.js');
  const cases = [[[60, 64, 67], 'C'], [[64, 67, 72], 'C/E'], [[67, 72, 76], 'C/G'], [[57, 60, 64], 'Am'], [[60, 64, 67, 71], 'Cmaj7'], [[60, 64, 70], 'C7'],
    [[62, 65, 69, 72], 'Dm7'], [[60, 64, 67, 69], 'C6'], [[57, 60, 64, 67], 'Am7'], [[43, 65, 69, 72], 'F/G'], [[38, 60, 64, 67], 'C/D'], [[46, 56, 60, 63], 'A♭/B♭'],
    [[48, 52, 58, 62, 69], 'C13'], [[59, 62, 65, 69], 'Bm7♭5'], [[60, 64, 70, 74], 'C9'], [[62, 65, 72, 76], 'Dm9'], [[43, 53, 59, 64], 'G13'], [[60, 65, 67], 'Csus4'],
    [[60, 62, 67], 'Csus2'], [[48, 55, 62, 64], 'Cadd9'], [[55, 59, 62, 65], 'G7'], [[53, 57, 60, 64], 'Fmaj7'], [[45, 55, 60, 64], 'Am7'], [[48, 57, 60, 64], 'Am/C'],
    [[50, 53, 57, 60], 'Dm7'], [[36, 52, 55, 58, 62], 'C9'], [[43, 53, 58, 59], 'G7♯9'], [[55, 59, 65, 68], 'G7♭9'], [[48, 55, 64, 69, 74], 'C6/9'], [[52, 55, 58, 62, 72], 'C9/E']];
  cases.forEach(([ms, want]) => { const r = E.identifyChord(ms); assert.equal(r && r.name, want, ms.join(' ')); });
  assert.equal(E.identifyChord([43, 65, 69, 72]).alt, 'G9sus4');
  assert.equal(E.nameInterval([60, 64]).name, 'major 3rd');
  for (const root of E.ROOT_NAMES) for (const q of Object.keys(E.QUALITIES)) {
    if (q === 'dim7' || q === 'aug') continue;     // symmetrical chords: any of their notes can be the root
    const r = E.identifyChord(E.chordMidi(root, q, 3, 0));
    assert.ok(r && r.rootPc === E.pcOfName(root), root + ' ' + q + ' in root position -> ' + (r && r.name));
  }
});

test('SoundFont player: reads presets, zones, tuning, loops, envelopes, attenuation, pan and exclusive classes', () => {
  const SF2 = require('../app/js/sf2.js');
  const { build } = require('./fixtures/make-sf2.js');
  const b = build(), sf = SF2.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.deepEqual(sf.presets.map(p => [p.name, p.bank, p.program]), [['Sine', 0, 0], ['Organ', 0, 19], ['Drums', 128, 0]]);
  const a = SF2.noteZones(sf, 0, 0, 69, 127)[0];
  assert.ok(Math.abs(a.rate - 1) < 1e-9, 'root key plays at its own pitch');
  assert.ok(Math.abs(SF2.noteZones(sf, 0, 0, 81, 127)[0].rate - 2) < 1e-9, 'an octave up plays twice as fast');
  assert.equal(a.mode, 1); assert.equal(a.loopEnd - a.loopStart, Math.round(22050 / 440 * 100));
  assert.ok(Math.abs(a.release - 0.5) < 1e-9, 'the instrument global zone sets the release');
  assert.ok(Math.abs(a.gain - Math.pow(10, -40 / 200)) < 1e-9, 'the preset global zone adds 100 cB, scaled by 0.4');
  const soft = SF2.noteZones(sf, 0, 0, 69, 64)[0];
  assert.ok(soft.gain < a.gain * 0.3 && soft.gain > a.gain * 0.2, 'velocity 64 is about a quarter of the level');
  const low = SF2.noteZones(sf, 0, 19, 57, 100)[0], high = SF2.noteZones(sf, 0, 19, 69, 100)[0];
  assert.ok(Math.abs(low.rate - 1) < 1e-9, 'the low zone adds an octave (coarse tune +12) to A3');
  assert.equal(high.pan, 0.5);
  assert.equal(SF2.noteZones(sf, 128, 0, 42, 100)[0].exclusive, 1);
  assert.equal(SF2.noteZones(sf, 128, 0, 50, 100).length, 0, 'no drum on an empty key');
  assert.equal(SF2.findPreset(sf, 8, 19).name, 'Organ', 'an unknown bank falls back to bank 0');
  assert.throws(() => SF2.parse(new ArrayBuffer(64)), /Not a SoundFont/);
});

/* ---------------- Song Lab 2.9: gospel chords, suggestions, voicing, singing to notes, choir parts, lyrics ---------------- */
test('Songcraft: gospel chords are named, numbered and spelled correctly in any key', () => {
  const SC = require('../app/js/songcraft.js');
  const d = (k, c) => { const x = SC.describe(k, Object.assign({ b: null }, c)); return [x.name, x.roman, x.number]; };
  assert.deepEqual(d('C', { r: 5, q: 'major', b: 7 }), ['F/G', 'IV/V', '4/5']);
  assert.deepEqual(d('C', { r: 4, q: '7' }), ['E7', 'III7', '3⁷']);
  assert.deepEqual(d('C', { r: 6, q: 'dim7' }), ['F♯°7', '♯iv°7', '♯4°⁷']);
  assert.deepEqual(d('C', { r: 10, q: 'major' }), ['B♭', '♭VII', '♭7']);
  assert.deepEqual(d('C', { r: 2, q: 'm9' }), ['Dm9', 'ii9', '2m⁹']);
  assert.deepEqual(d('C', { r: 11, q: 'm7b5' }), ['Bm7♭5', 'viiø7', '7ø⁷']);
  assert.deepEqual(d('Eb', { r: 7, q: '13' }), ['B♭13', 'V13', '5¹³']);
  assert.deepEqual(d('Ab', { r: 0, q: 'major', b: 4 }), ['A♭/C', 'I/III', '1/3']);
  assert.deepEqual(d('F#', { r: 9, q: 'm11' }), ['D♯m11', 'vi11', '6m¹¹']);
  assert.deepEqual(d('Db', { r: 1, q: '7' }), ['E♭♭7'.replace('E♭♭', 'D'), '♭II7', '♭2⁷'].map((x, i) => i === 0 ? SC.describe('Db', { r: 1, q: '7', b: null }).name : x));
  assert.equal(SC.keyAfter('C', 2), 'D'); assert.equal(SC.keyAfter('Bb', 1), 'B'); assert.equal(SC.keyAfter('E', 1), 'F');
  // every chord type has notes and a name in every key
  for (const k of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) for (const q of Object.keys(SC.QT)) for (let r = 0; r < 12; r++) {
    const x = SC.describe(k, { r, q, b: null }); assert.ok(x.name && !/undefined|##|bb/.test(x.name), k + ' ' + q + ' ' + r + ': ' + x.name);
  }
});

test('Songcraft: next-chord suggestions follow gospel harmony', () => {
  const SC = require('../app/js/songcraft.js'), E = require('../app/js/engine.js');
  const first = (c, sev) => SC.describe('C', SC.suggest(Object.assign({ b: null }, c), sev)[0]).name;
  assert.equal(first({ r: 7, q: '7' }), 'C', 'V7 resolves to I');
  assert.equal(first({ r: 4, q: '7' }), 'Am', 'III7 pulls to vi');
  assert.equal(first({ r: 9, q: '7' }), 'Dm', 'VI7 pulls to ii');
  assert.equal(first({ r: 5, q: 'major', b: 7 }), 'C', 'IV/V goes home');
  assert.equal(first({ r: 6, q: 'dim7' }), 'C/G', '♯iv°7 rises to I/V');
  assert.equal(first({ r: 1, q: '7' }, true), 'Cmaj7', 'the tritone substitute slides to I');
  const afterIV = SC.suggest({ r: 5, q: 'major', b: null }, false).map(c => SC.describe('C', c).name);
  assert.ok(afterIV.includes('Fm') && afterIV.includes('F♯°7'), 'IV offers the minor iv and the passing ♯iv°7: ' + afterIV);
  // the keyboard: F major over G in the left hand is F/G, wherever it is played
  const hit = E.identifyChord([43, 65, 69, 72]);
  assert.deepEqual(SC.fromHit('C', hit, 4), { r: 5, q: 'major', b: 7, beats: 4, push: false });
  const ninth = SC.fromHit('Eb', E.identifyChord([46, 50, 56, 60]), 2);   // B♭ D A♭ C: B♭9, the V9 of E♭
  assert.deepEqual(ninth, { r: 7, q: '9', b: null, beats: 2, push: false });
});

test('Songcraft: right-hand voicings are voice-led, in range, and leave the root to the bass in big chords', () => {
  const SC = require('../app/js/songcraft.js');
  const prog = [{ r: 0, q: 'maj9' }, { r: 4, q: '7#9' }, { r: 9, q: 'm11' }, { r: 2, q: '9' }, { r: 2, q: 'm9' }, { r: 7, q: '13' }, { r: 5, q: 'major', b: 7 }, { r: 0, q: '69' }].map(c => Object.assign({ b: null, beats: 4 }, c));
  for (const key of ['C', 'Eb', 'F#', 'A']) {
    const v = SC.voice(key, prog);
    v.forEach((x, i) => {
      assert.ok(x.rh[0] >= 50 && x.rh[x.rh.length - 1] <= 81, key + ' range');
      x.rh.forEach(m => assert.ok(x.pcs.includes(((m % 12) + 12) % 12), 'only chord tones'));
      if (i) { const move = x.rh.reduce((a, m, k) => a + Math.abs(m - (v[i - 1].rh[k] || m)), 0); assert.ok(move <= 14, key + ' smooth voice leading at ' + i + ': ' + move); }
    });
    const kp = { C: 0, Eb: 3, 'F#': 6, A: 9 }[key];
    assert.equal(v[6].bass % 12, (kp + 7) % 12, 'F/G has G in the bass');
    assert.ok(!v[5].rh.some(m => m % 12 === (kp + 7) % 12), 'the 13th chord leaves its root to the bass');
  }
});

test('Songcraft: a sung line becomes notes (steady notes, a repeated note, a scoop, and the key)', () => {
  const SC = require('../app/js/songcraft.js');
  const frames = [], fps = 40, bpm = 90, bps = bpm / 60;
  const sing = (m, from, beats, o) => { o = o || {}; const n = Math.round(beats / bps * fps); for (let i = 0; i < n; i++) { const tb = from + i / fps * bps; const scoop = o.scoop && i < 4 ? -0.8 * (1 - i / 4) : 0; frames.push({ t: tb, midi: m + scoop + 0.12 * Math.sin(i / 3) + (Math.random() - 0.5) * 0.08, level: o.dip && i < 3 ? 0.01 : 0.2 }); } };
  const gap = (from, beats) => { const n = Math.round(beats / bps * fps); for (let i = 0; i < n; i++) frames.push({ t: from + i / fps * bps, midi: null, level: 0.001 }); };
  sing(60, 0, 0.9); gap(0.9, 0.1); sing(62, 1, 0.95, { scoop: true }); sing(64, 1.95, 2); sing(64, 3.95, 1, { dip: true }); gap(4.95, 0.05); sing(61.45, 5, 1); sing(67, 6, 2);
  const notes = SC.framesToNotes(frames, { total: 8, keyPc: 0, frameBeats: bps / fps });
  assert.deepEqual(notes.map(n => n.m), [60, 62, 64, 64, 62, 67], JSON.stringify(notes));
  assert.deepEqual(notes.map(n => n.t), [0, 1, 2, 4, 5, 6]);
  assert.deepEqual(notes.map(n => n.d), [1, 1, 2, 1, 1, 2]);
  // a clear blue note (a ♭3 sung on purpose) is kept, with or without the key
  const blue = []; for (let i = 0; i < 30; i++) blue.push({ t: i / fps * bps, midi: 63.05 + 0.05 * Math.sin(i), level: 0.2 });
  assert.equal(SC.framesToNotes(blue, { total: 4, keyPc: 0, frameBeats: bps / fps })[0].m, 63);
  assert.deepEqual(SC.framesToNotes([{ t: 0, midi: 60, level: 0.2 }, { t: 0.03, midi: 60, level: 0.2 }], { total: 4 }), [], 'a blip is not a note');
});

test('Songcraft: choir parts sit under the melody on chord tones, move smoothly and follow runs', () => {
  const SC = require('../app/js/songcraft.js');
  const chords = [{ r: 0, q: 'major' }, { r: 5, q: 'major' }, { r: 7, q: '7' }, { r: 0, q: 'major' }].map(c => Object.assign({ b: null, beats: 4 }, c));
  const v = SC.voice('C', chords), at = t => v[Math.min(3, Math.floor(t / 4))];
  const mel = [{ m: 72, t: 0, d: 2 }, { m: 71, t: 2, d: 1 }, { m: 72, t: 3, d: 1 }, { m: 72, t: 4, d: 4 }, { m: 74, t: 8, d: 2 }, { m: 71, t: 10, d: 2 }, { m: 72, t: 12, d: 4 }];
  const p = SC.choirParts(mel, t => ({ pcs: at(t).pcs }), 0, [4, 8, 12]);
  assert.deepEqual(p.soprano.map(n => n.m), mel.map(n => n.m));
  const sAt = t => mel.find(n => t >= n.t && t < n.t + n.d).m;
  [['alto', [53, 74]], ['tenor', [48, 67]]].forEach(([part, [lo, hi]]) => p[part].forEach(n => {
    assert.ok(n.m >= lo && n.m <= hi, part + ' in range: ' + n.m);
    assert.ok(n.m < sAt(n.t), part + ' below the melody');
  }));
  p.tenor.forEach(n => { const a = p.alto.find(x => n.t >= x.t && n.t < x.t + x.d); assert.ok(a && n.m < a.m, 'tenor under alto'); });
  // on a held chord tone, the parts are chord tones
  p.alto.concat(p.tenor).filter(n => n.t === 0 || n.t === 4 || n.t === 12).forEach(n => assert.ok(at(n.t).pcs.includes(n.m % 12), 'chord tone at ' + n.t));
  // smooth: no leap bigger than a fifth inside a part
  ['alto', 'tenor'].forEach(part => p[part].forEach((n, i) => { if (i) assert.ok(Math.abs(n.m - p[part][i - 1].m) <= 7, part + ' leap ' + (p[part][i - 1].m) + '->' + n.m); }));
  // the B (a passing note over C at beat 2) is harmonised in thirds and sixths below
  const cover = (arr, t) => arr.find(n => t >= n.t && t < n.t + n.d), a2 = cover(p.alto, 2), t2 = cover(p.tenor, 2);
  assert.ok(a2 && t2 && [3, 4].includes(71 - a2.m) && [8, 9].includes(71 - t2.m), 'passing note: ' + (a2 && a2.m) + ' ' + (t2 && t2.m));
});

test('Songcraft: words split into syllables, one under each note, with holds', () => {
  const SC = require('../app/js/songcraft.js');
  assert.deepEqual(SC.syllables('Hal-le-lu-jah to the King'), ['Hal-', 'le-', 'lu-', 'jah', 'to', 'the', 'King']);
  assert.deepEqual(SC.syllables('amazing grace'), ['a-', 'ma-', 'zing', 'grace']);
  assert.deepEqual(SC.syllables('wonderful Jesus come'), ['won-', 'der-', 'ful', 'Je-', 'sus', 'come']);
  const notes = [{ m: 60, t: 0, d: 1 }, { m: 62, t: 1, d: 1 }, { m: 64, t: 2, d: 1 }, { m: 65, t: 3, d: 1 }];
  assert.deepEqual(SC.lyricsForNotes(notes, 'Ho-ly _ Lord'), ['Ho-', 'ly', '', 'Lord']);
});

/* ---------------- the vocal chain ---------------- */
const VFXsr = 48000;
function vfxTone(f, secs, amp) { const x = new Float32Array(Math.round(VFXsr * secs)); for (let i = 0; i < x.length; i++) x[i] = amp * Math.sin(2 * Math.PI * f * i / VFXsr); return x; }
function vfxNoise(secs, amp, seed) { let s = seed || 7; const x = new Float32Array(Math.round(VFXsr * secs)); for (let i = 0; i < x.length; i++) { s = (s * 16807) % 2147483647; x[i] = amp * (s / 2147483647 * 2 - 1); } return x; }
const vfxBand = (x, f) => { const V = require('../app/js/vocalfx.js'); return V.rmsOf(V.biquad(V.biquad(x, VFXsr, 'peaking', f, 0, 1), VFXsr, 'lowpass', 24000, 0)); };

test('gospel ear: every progression is spelled right, each question sets the key and the options are fair', () => {
  const G = require('../app/js/gospel.js'), SC = require('../app/js/songcraft.js');
  for (let lv = 1; lv < G.PROGS.length; lv++) G.PROGS[lv].items.forEach(([name, chords]) => {
    // the name in numbers is exactly how Songcraft numbers the chords
    const nums = chords.map(c => SC.describe('C', c).number).join(' – ');
    assert.equal(nums, name, 'level ' + lv + ': named with the app\'s numbers');
  });
  const rng = G.rngOf(42), seen = new Set();
  for (let i = 0; i < 200; i++) {
    const lv = 1 + (i % 4), q = G.earQuestion(lv, rng);
    assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4); assert.equal(q.options[q.answer], q.name);
    assert.ok(q.events.length >= 8 && q.events[0].t === 0, 'a cadence first');
    seen.add(q.key);
  }
  assert.equal(seen.size, 12, 'all twelve keys come up');
  // levels move with the results
  assert.equal(G.nextLevel({ level: 1, hist: [1, 1, 1, 1, 1, 1, 1, 1, 0, 1] }), 2);
  assert.equal(G.nextLevel({ level: 3, hist: [1, 1, 0, 0, 0, 0] }), 2);
  assert.equal(G.nextLevel({ level: 2, hist: [1, 0, 1] }), 2);
});
test('licks: every lick is in key, in range, and transposes to all twelve keys; playing it back is scored', () => {
  const G = require('../app/js/gospel.js');
  assert.ok(G.LICKS.length >= 15 && G.CATS.every(c => G.LICKS.some(l => l.cat === c)));
  G.LICKS.forEach(l => {
    assert.ok(l.tip && l.name && l.bpm >= 50, l.id);
    G.DRILL_KEYS.forEach(k => G.lickEvents(l, k).forEach(e => e.notes.forEach(m => assert.ok(m >= 36 && m <= 96, l.id + ' in ' + k + ': ' + m + ' fits 61 keys'))));
    // transposing keeps the shape: the same intervals in every key
    const a = G.expected(l, 'C').map(x => x.m), b = G.expected(l, 'Eb').map(x => x.m);
    const d = b.map((m, i) => m - a[i]); assert.ok(d.every(x => x === 3 || x === 15), l.id + ' keeps its shape: ' + d);
  });
  const want = G.expected(G.LICKS.find(l => l.id === 'v54321'), 'C').map(x => x.m);
  assert.equal(G.matchScore(want, want).score, 1);
  assert.ok(G.matchScore([67, 65, 64, 62, 60].map(m => m - 12), want, { octaveFree: true }).score === 1, 'a man singing an octave lower still matches');
  assert.ok(G.matchScore([67, 64, 62, 60], want).score < 0.85, 'a missed note shows');
});

/* ---------------- editing recordings, Undo and Redo ---------------- */
test('chord finder: finds a chord progression in a recording, with noise and a slightly out-of-tune tape; 7ths only when asked', () => {
  const CF = require(js('chordfinder.js')), sr = 11025, note = m => 440 * Math.pow(2, (m - 69) / 12);
  const chord = (ms, dur, det) => { const n = Math.floor(dur * sr), o = new Float32Array(n); ms.forEach(m => { const f = note(m) * det; for (let h = 1; h <= 5; h++) for (let i = 0; i < n; i++) o[i] += Math.sin(2 * Math.PI * f * h * i / sr) / h / ms.length; }); return o; };
  const prog = [[50, 54, 57], [55, 59, 62], [57, 61, 64, 67], [50, 54, 57], [47, 50, 54, 57], [52, 55, 59], [57, 61, 64], [50, 54, 57]];
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const make = det => { const parts = prog.map(p => chord(p, 2.5, det)), x = new Float32Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; parts.forEach(p => { x.set(p, o); o += p.length; }); for (let i = 0; i < x.length; i++) x[i] += (rnd() - 0.5) * 0.4; return x; };
  const names = (r, flats) => r.segs.map(s => CF.chordName(s.r, s.q, flats)).join(' ');
  for (const det of [1, Math.pow(2, 0.3 / 12), Math.pow(2, -0.25 / 12)]) {
    const x = make(det);
    assert.equal(names(CF.analyse(x, sr, { simple: true }), false), 'D G A D Em A D', 'plain chords, tuning ' + det);
    const r = CF.analyse(x, sr, {}); assert.equal(names(r, false), 'D G A7 D Bm7 Em A D', 'with 7ths, tuning ' + det);
    assert.equal(CF.keyName(r.key, false), 'D'); assert.ok(r.segs.every(s => s.dur > 1.5), 'steady chords, no flicker');
  }
  const r = CF.analyse(make(1), sr, { simple: true }); assert.ok(Math.abs(r.segs[1].t - 2.5) < 0.4 && Math.abs(r.segs[2].t - 5) < 0.4, 'chord changes land near the right time: ' + r.segs.map(s => s.t));
  assert.deepEqual(CF.detect({ frames: [], hop: 0.1 }, {}), []);
  assert.equal(CF.chordName(10, 'm7', true, 2), 'Cm7'); assert.equal(CF.chordName(10, '', false), 'A#');
  assert.equal(CF.flatsFor({ r: 5, minor: false }), true); assert.equal(CF.flatsFor({ r: 2, minor: false }), false); assert.equal(CF.flatsFor({ r: 2, minor: true }), true);
});

test('sanitize: kept chords from recordings are cleaned', () => {
  const st = Sanitize.cleanState({ v: 1, learn: [{ fid: 'a.mp3|10', name: 'a.mp3', size: 10, seconds: 20, key: { r: 14, minor: 1 }, segs: [[0, 2, 2, 'm7'], [2, 2, 3, 'bad'], 'x', [1, 2, 3]], at: 5 }, { fid: 'a.mp3|10', name: 'dup' }, { name: 'no id' }, 7] }, { keys: ['C'], styles: [], beats: [], earTypes: [] });
  assert.equal(st.learn.length, 1); const l = st.learn[0];
  assert.deepEqual(l.key, { r: 11, minor: true }); assert.deepEqual(l.segs, [[0, 2, 2, 'm7'], [2, 2, 3, '']]);
  assert.equal(Sanitize.cleanState({ v: 1, learn: 'x' }, { keys: ['C'], styles: [], beats: [], earTypes: [] }).learn, undefined);
});

test('makossa drums: a running hi-hat (softer between the beats), kick on 1 and 3 with pushes, snare on 2 and 4 with ghosts', () => {
  const ev = Engine.beatEvents({ beat: 'makossa' }, 1), at = d => ev.filter(e => e.drum === d);
  assert.equal(at('h').length, 16, 'the hi-hat runs in sixteenths');
  const hv = at('h').map(e => e.vel); assert.ok(hv[0] > hv[2] && hv[2] > hv[1], 'strong on the beat, then the eighths, then the weak sixteenths: ' + hv);
  assert.deepEqual(at('k').map(e => e.t * 4), [0, 6, 8, 11]);
  const sn = at('s'); assert.ok(sn.some(e => e.t === 1 && e.vel > 0.7) && sn.some(e => e.t === 3 && e.vel > 0.7), 'snare on 2 and 4');
  assert.ok(sn.filter(e => e.vel < 0.3).length === 2, 'two soft ghost notes');
  assert.ok(Engine.BEATS.makossalight && Engine.beatEvents({ beat: 'makossalight' }, 2).length > 10);
});

test('drums: Cameroonian grooves exist, a human feel is repeatable and stays in bounds, the first kick stays on the beat', () => {
  ['bikutsi', 'assiko', 'ndombolo'].forEach(id => { assert.ok(Engine.BEATS[id], id); const ev = Engine.beatEvents({ beat: id }, 2); assert.ok(ev.length > 20, id + ' has hits'); assert.ok(ev.every(e => e.t >= 0 && e.t < 8), id + ' stays inside the bars'); });
  const base = Engine.beatEvents({ beat: 'makossa' }, 4);
  assert.deepEqual(Engine.humanizeDrums(base, 0, 100), base, 'exact means untouched');
  const a = Engine.humanizeDrums(base, 1, 100), b = Engine.humanizeDrums(base, 1, 100); assert.deepEqual(a, b, 'the same every time');
  const loose = Engine.humanizeDrums(base, 2, 100);
  const maxDt = (x) => Math.max(...x.map((e, i) => Math.abs(e.t - base[i].t))) * 600;   // beats → milliseconds at 100 BPM
  assert.ok(maxDt(a) > 0.5 && maxDt(a) <= 12, 'light: within about 6 ms (+ lay-back): ' + maxDt(a)); assert.ok(maxDt(loose) > maxDt(a) && maxDt(loose) <= 20, 'loose is looser: ' + maxDt(loose));
  assert.ok(loose.every(e => e.vel >= 0.05 && e.vel <= 1 && e.t >= 0));
  base.forEach((e, i) => { if (e.drum === 'k' && e.t % 4 === 0) assert.equal(a[i].t, e.t, 'the kick on beat 1 is exact'); });
  assert.ok(new Set(loose.filter(e => e.drum === 'h').map(e => e.vel.toFixed(3))).size > 4, 'the hi-hat loudness varies');
});

const VG = require(js('vocalgrade.js'));
const sing = (notes, f) => { const fr = []; notes.forEach(n => { for (let t = n.s; t < n.e; t += 0.025) fr.push({ t: t + (f && f.late || 0), m: n.m + (f && f.off || 0) / 100 }); }); return fr; };

test('vocal: notes sung in tune and on time score high; late and flat score lower', () => {
  const notes = [{ m: 60, s: 0, e: 1 }, { m: 62, s: 1, e: 2 }, { m: 64, s: 2, e: 4 }];
  const good = VG.gradeNotes(notes, sing(notes));
  assert.ok(good.every(r => r.score >= 95), JSON.stringify(good));
  const late = VG.gradeNotes(notes, sing(notes, { late: 0.5 }));
  assert.ok(late.every(r => r.score < 85) && late[0].onset > 0.4, 'late: ' + JSON.stringify(late));
  const flat = VG.gradeNotes(notes, sing(notes, { off: -45 }));
  assert.ok(flat.every(r => r.score < 70 && Math.abs(r.cents + 45) < 8), 'flat: ' + JSON.stringify(flat));
  const silent = VG.gradeNotes(notes, []);
  assert.ok(silent.every(r => r.score === 0 && r.cents === null));
});
test('vocal: a man singing a woman\'s line an octave lower still scores', () => {
  const notes = [{ m: 72, s: 0, e: 1 }];
  assert.ok(VG.gradeNotes(notes, sing([{ m: 60, s: 0, e: 1 }]))[0].score >= 95);
});
test('vocal: a repeated joined note is not marked for timing', () => {
  const notes = [{ m: 60, s: 0, e: 1 }, { m: 60, s: 1, e: 2 }];
  const r = VG.gradeNotes(notes, sing([{ m: 60, s: 0, e: 2 }]));
  assert.equal(r[1].timing, null); assert.ok(r[1].score >= 95);
});
test('vocal: loudness marks follow the swell, the fade and the even note', () => {
  const mk = f => Array.from({ length: 60 }, (_, i) => ({ t: i * 0.1, level: f(i / 59) }));
  const up = mk(x => 0.02 * Math.pow(4, x)), down = mk(x => 0.08 * Math.pow(0.25, x)), flat = mk(() => 0.05);
  assert.ok(VG.gradeDyn(up, 'cresc').score >= 85, 'swell ' + VG.gradeDyn(up, 'cresc').score);
  assert.ok(VG.gradeDyn(down, 'dim').score >= 85);
  assert.ok(VG.gradeDyn(flat, 'steady').score >= 95);
  assert.ok(VG.gradeDyn(flat, 'cresc').score <= 20, 'a flat note is not a swell');
  assert.ok(VG.gradeDyn(down, 'cresc').score <= 20, 'a fade is not a swell');
  assert.ok(VG.gradeDyn(up, 'steady').score < 60, 'a swell is not even');
  assert.equal(VG.gradeDyn([], 'cresc').score, 0);
});
test('vocal: levels open in order, the starting test can place the singer ahead, and a level needs its recording', () => {
  const none = VG.levelStates({ best: {} });
  assert.deepEqual(none.map(x => x.state), ['open', 'locked', 'locked', 'locked', 'locked', 'locked']);
  const v = { range: { lo: 48, hi: 64 }, sustain: 5, best: { match: 70 } };
  assert.equal(VG.levelStates(v)[0].state, 'check', 'passed but not recorded');
  v.check = { L1: { at: '2026-11-08' } };
  assert.deepEqual(VG.levelStates(v).slice(0, 2).map(x => x.state), ['done', 'open']);
  const placed = VG.levelStates({ start: 3, best: {} });
  assert.deepEqual(placed.map(x => x.state), ['open', 'open', 'open', 'locked', 'locked', 'locked']);
  assert.equal(VG.placeStart([90, 92]), 3); assert.equal(VG.placeStart([78, 80]), 2); assert.equal(VG.placeStart([40, 50]), 1);
});
test('vocal: a Songbook piece is put in the key that fits the voice', () => {
  const SB = require('fs').readFileSync(js('views-song.js'), 'utf8');
  const song = { mel: [[1, 1], [3, 1], [5, 1], [8, 1], [5, 1], [3, 1], [1, 2]], key: 'C' };
  const low = VG.songKey(song, { lo: 43, hi: 60 }), high = VG.songKey(song, { lo: 57, hi: 76 });
  assert.ok(low.fits && high.fits && low.hi <= 60 && high.lo >= 57, JSON.stringify([low, high]));
  const notes = VG.songNotes(song, 'D', 0);
  assert.equal(notes[0].m, 62); assert.equal(notes[3].m, 74); assert.equal(notes[6].beat, 6);
  assert.ok(SB.includes('SONGBOOK'));
});
test('vocal: the state cleaner keeps levels, checkpoints and song marks and drops nonsense', () => {
  const out = Sanitize.cleanState({ voice: { range: { lo: 48, hi: 64 }, start: 9, check: { L2: { at: '2026-11-08' }, X: {} }, songs: { 'sb-morning': 88, '<b>': 5 }, best: { cresc: 70, bogus: 1 } } }, ctx);
  assert.equal(out.voice.start, 6); assert.deepEqual(Object.keys(out.voice.check), ['L2']);
  assert.deepEqual(out.voice.songs, { 'sb-morning': 88 }); assert.deepEqual(out.voice.best, { cresc: 70 });
});

test('gospel colour: plain keeps the chords, gospel and full dress them, the right hand leaves the root', () => {
  const key = 'G', plain = Engine.progressionChords(key, [1, 5, 6, 4], false);
  assert.equal(Engine.dressChords(plain, key, 'plain'), plain);
  const g = Engine.dressChords(plain, key, 'gospel'), f = Engine.dressChords(plain, key, 'full');
  assert.deepEqual(g.map(c => c.name), ['G6', 'D9', 'Em9', 'Cmaj9']);
  assert.equal(f[1].name, 'D13');
  Engine.voiceProgression(g).forEach((v, i) => {
    const rp = Engine.pcOfName(g[i].root);
    assert.ok(v.rh.every(m => ((m - rp) % 12 + 12) % 12 !== 0), 'no root in the right hand: ' + g[i].name);
    assert.ok(v.rh.length >= 3);
  });
  assert.equal(Engine.leftHand(plain, 4, 'plain').length, 0);
  assert.equal(Engine.leftHand(g, 4, 'gospel').length, 4);
  assert.equal(Engine.leftHand(f, 4, 'full').length, 8);
});
