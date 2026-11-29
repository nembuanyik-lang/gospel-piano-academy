const T = require('./tabs').auto;
// Browser tests: `npm run e2e` (needs the playwright package and its Chromium: `npx playwright install chromium`).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./serve');

const ROOT = path.join(__dirname, '..', '..', 'app');
const PORT = 8790;
let srv, browser;
test.before(async () => { srv = serve(ROOT, PORT); browser = await chromium.launch(); });
test.after(async () => { await browser.close(); srv.close(); });

async function open(opts) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, opts));
  const page = T(await ctx.newPage());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:' + PORT + '/');
  return { page, errors, ctx };
}
const onboard = page => page.evaluate(() => { const g = window.__gpa; g.S().profile.onboarded = true; g.S().profile.name = 'Tester'; g.go('home'); });

test('every screen, lesson step and guitar lesson opens without errors', async () => {
  const { page, errors } = await open();
  await onboard(page);
  for (const v of ['home', 'course', 'lab', 'practice', 'song', 'progress', 'profile']) await page.evaluate(v => window.__gpa.go(v), v);
  for (const tab of ['settings', 'data', 'about']) await page.evaluate(t => window.__gpa.go('profile', { tab: t }), tab);
  const n = await page.evaluate(() => { const g = window.__gpa; let c = 0; for (const L of window.Curriculum.LESSONS) { g.ACTIONS.openlesson({ dataset: { id: L.id } }); for (let i = 0; i < 12; i++) g.ACTIONS.lnext(); c++; } return c; });
  assert.ok(n >= 125);
  await page.evaluate(() => { window.__gpa.ui.courseTab = 'guitar'; window.__gpa.go('course'); });
  const gids = await page.evaluate(() => Array.from(document.querySelectorAll('[data-act=gopen]')).map(e => e.dataset.id));
  assert.ok(gids.length >= 50);
  for (const id of gids) await page.evaluate(id => window.__gpa.go('guitar', { lid: id }), id);
  for (const pv of [{ view: 'ear', type: 'note' }, { view: 'sight' }, { view: 'songbook' }, { view: 'metro' }, { view: 'sprint', kind: 'note' }, { view: 'review' }]) await page.evaluate(pv => window.__gpa.go('practice', pv), pv);
  assert.deepEqual(errors, []);
});

test('a hostile backup cannot run code, and the import can be undone', async () => {
  const { page, errors } = await open();
  await onboard(page);
  await page.evaluate(() => { window.__gpa.S().xp = 777; window.__gpa.go('profile', { tab: 'data' }); });
  await page.setInputFiles('#pimportfile', path.join(__dirname, '..', 'fixtures', 'hostile-backup.json'));
  await page.click('[data-act=pimportapply]');
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__gpa.go('song'));
  await page.waitForTimeout(200);
  assert.notEqual(await page.title(), 'PWNED');
  assert.equal(await page.evaluate(() => window.__gpa.S().xp), 10);
  await page.evaluate(() => window.__gpa.go('home'));
  await page.click('[data-act=undoimport]');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__gpa.S().xp), 777, 'undo brings back the progress from before the import');
  assert.deepEqual(errors, []);
});

test('back navigation returns to the previous screen', async () => {
  const { page } = await open();
  await onboard(page);
  await page.evaluate(() => window.__gpa.go('practice'));
  await page.evaluate(() => window.__gpa.go('lab'));
  await page.goBack();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.__gpa.route().name), 'practice');
});

test('a failed save shows the warning banner', async () => {
  const { page } = await open();
  await onboard(page);
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; window.__gpa.S().xp += 1; });
  await page.evaluate(() => window.__gpa.Store && window.__gpa.Store.ok);
  await page.evaluate(() => { const g = window.__gpa; g.render(); });
  await page.evaluate(() => new Promise(r => setTimeout(r, 50)));
  await page.evaluate(() => window.saveNow ? window.saveNow() : null);
  await page.waitForTimeout(100);
  assert.equal(await page.isVisible('#savebanner'), true);
});

test('settings change the theme and text size, and survive a reload', async () => {
  const { page, errors } = await open();
  await onboard(page);
  await page.evaluate(() => window.__gpa.go('profile', { tab: 'settings' }));
  await page.click('[data-act=ptheme][data-v=dark]');
  await page.click('[data-act=ptext][data-v="130"]');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  assert.equal(await page.evaluate(() => document.documentElement.style.zoom), '1.3');
  await page.waitForTimeout(700);
  await page.reload();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  assert.deepEqual(errors, []);
});

test('progress report and class summary are produced', async () => {
  const { page, errors } = await open({ acceptDownloads: true });
  await onboard(page);
  await page.evaluate(() => window.__gpa.go('profile', { tab: 'data' }));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=preport]')]);
  assert.match(dl.suggestedFilename(), /^progress-report-tester-\d{4}-\d{2}-\d{2}\.html$/);
  const html = require('fs').readFileSync(await dl.path(), 'utf8');
  assert.match(html, /Progress report: Tester/);
  await page.setInputFiles('#classfiles', [path.join(__dirname, '..', 'fixtures', 'hostile-backup.json')]);
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.dtable tr').count(), 2, 'header row plus one learner');
  assert.notEqual(await page.title(), 'PWNED');
  assert.deepEqual(errors, []);
});

test('timing calibration and the guitar course lock open without errors', async () => {
  const { page, errors } = await open();
  await onboard(page);
  await page.evaluate(() => window.__gpa.go('practice', { view: 'calib' }));
  assert.equal(await page.isVisible('.tap-pad'), true);
  await page.evaluate(() => { window.__gpa.ui.courseTab = 'guitar'; window.__gpa.go('course'); });
  const locked = await page.locator('[data-act=gopen][disabled]').count();
  assert.ok(locked > 40, 'later guitar lessons start locked');
  await page.fill('#csearch', 'barre');
  const shown = await page.locator('#cresults [data-act=gopen]').count();
  assert.ok(shown >= 1 && shown < 10, 'search narrows the list');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'csearch', 'typing keeps focus in the search box');
  assert.deepEqual(errors, []);
});

test('a timed performance test scores chords played on the beat, in every key', async () => {
  const { page, errors } = await open();
  await onboard(page);
  const result = await page.evaluate(async () => {
    const g = window.__gpa;
    g.go('practice');                                     // any screen; mount the exercise into a test box
    const host = document.createElement('div'); document.getElementById('main').appendChild(host);
    let doneInfo = null, meta = null;
    const realMetro = g.Snd.metro;
    g.Snd.metro = o => { meta = realMetro(o); return meta; };
    const prog = [{ name: 'Dm9', notes: ['D3', 'F4', 'A4', 'C5', 'E5'], low: true }, { name: 'G13', notes: ['G2', 'F4', 'A4', 'B4', 'E5'], low: true }, { name: 'Cmaj9', notes: ['C3', 'E4', 'G4', 'B4', 'D5'], low: true }];
    const ex = { type: 'perf', id: 'test-251', title: 'Test', prog, base: 'C', keys: ['C', 'F'], beats: 1, ladder: [120], hints: true, prompt: 'test' };
    g.mountExercise(host, ex, { onDone: info => { doneInfo = info; } });
    const seq = window.perfSequence(ex);                  // the same transposition the test uses
    host.querySelector('[data-perf=go]').click();
    const spb = 0.5;
    for (let i = 0; i < seq.length; i++) {
      const at = meta.t0 + (4 + i) * spb;
      while (g.Snd.now() < at - 0.02) await new Promise(r => setTimeout(r, 5));
      const ms = seq[i].notes.map(n => window.Engine.midiOf(n));
      ms.forEach(m => g.Input.noteOn(m, 'test', 0.8));
      await new Promise(r => setTimeout(r, 60));
      ms.forEach(m => g.Input.noteOff(m));
    }
    const t0 = Date.now(); while (!doneInfo && Date.now() - t0 < 3000) await new Promise(r => setTimeout(r, 50));
    g.Snd.metro = realMetro;
    return { done: !!doneInfo, acc: doneInfo && doneInfo.accuracy, names: seq.map(s => s.name), rec: g.S().perf && g.S().perf['test-251'] };
  });
  assert.deepEqual(result.names, ['Dm9', 'G13', 'Cmaj9', 'Gm9', 'C13', 'Fmaj9'], 'chord names follow the key');
  assert.equal(result.done, true, 'all chords on the beat passes the test');
  assert.equal(result.acc, 100);
  assert.equal(result.rec.passedAll, true);
  assert.equal(result.rec.best, 120);
  assert.deepEqual(errors, []);
});

test('wrong or late chords fail the performance test', async () => {
  const { page } = await open();
  await onboard(page);
  const r = await page.evaluate(async () => {
    const g = window.__gpa; g.go('practice');
    const host = document.createElement('div'); document.getElementById('main').appendChild(host);
    let doneInfo = null, meta = null; const realMetro = g.Snd.metro; g.Snd.metro = o => { meta = realMetro(o); return meta; };
    const ex = { type: 'perf', id: 'test-fail', prog: [{ root: 'C', quality: 'major' }, { root: 'F', quality: 'major' }, { root: 'G', quality: 'major' }, { root: 'C', quality: 'major' }], beats: 1, ladder: [120], prompt: 't' };
    g.mountExercise(host, ex, { onDone: info => { doneInfo = info; } });
    host.querySelector('[data-perf=go]').click();
    const plays = [[60, 64, 67], [60, 63, 67], null, [60, 64, 67]];   // right, wrong (C minor), nothing, right
    for (let i = 0; i < 4; i++) {
      const at = meta.t0 + (4 + i) * 0.5;
      while (g.Snd.now() < at - 0.02) await new Promise(res => setTimeout(res, 5));
      if (plays[i]) plays[i].forEach(m => g.Input.noteOn(m, 'test', 0.8));
      await new Promise(res => setTimeout(res, 60));
      if (plays[i]) plays[i].forEach(m => g.Input.noteOff(m));
    }
    await new Promise(res => setTimeout(res, 1200));
    g.Snd.metro = realMetro;
    return { done: !!doneInfo, fb: host.querySelector('.ex-fb').textContent };
  });
  assert.equal(r.done, false);
  assert.match(r.fb, /2 of 4 on time/);
});

test('daily technique and play it back open and run', async () => {
  const { page, errors } = await open();
  await onboard(page);
  await page.evaluate(() => { const s = window.__gpa.S(); s.lessons['g-turnaround'] = { status: 'done' }; window.__gpa.go('practice'); });
  assert.equal(await page.locator('[data-view=technique]').count() > 0, true, 'technique appears once the learner is ready');
  await page.evaluate(() => window.__gpa.go('practice', { view: 'technique' }));
  assert.equal(await page.isVisible('[data-perf=go]'), true);
  for (const i of [1, 2]) { await page.click('[data-act=techstep][data-i="' + i + '"]'); assert.equal(await page.isVisible('[data-perf=go]'), true); }
  await page.evaluate(() => window.__gpa.go('practice', { view: 'byear' }));
  await page.click('[data-act=byreveal]');
  assert.match(await page.textContent('.callout'), /It was:/);
  assert.deepEqual(errors, []);
});

test('every performance test in the course transposes to playable chords in every key', async () => {
  const { page } = await open();
  const bad = await page.evaluate(() => {
    const out = [], E = window.Engine;
    window.Curriculum.LESSONS.forEach(L => [L.play].concat(L.practice || [], [L.challenge]).forEach(ex => {
      if (!ex || ex.type !== 'perf') return;
      const range = window.perfRange(ex), seq = window.perfSequence(ex), per = ex.prog.length;
      seq.forEach((t, i) => {
        const src = ex.prog[i % per];
        if (t.notes) {
          const ms = t.notes.map(n => E.midiOf(n)), sm = src.notes.map(n => E.midiOf(n));
          if (ms.some(m => m === null || m < range[0] || m > range[1])) out.push(L.id + ': ' + t.name + ' out of range ' + t.notes.join(' '));
          const shape = a => a.map(m => m - a[0]).join(',');
          if (shape(ms) !== shape(sm)) out.push(L.id + ': ' + t.name + ' changed shape');
          if (!/^[A-G][#b]?/.test(t.name) && /^[A-G]/.test(src.name)) out.push(L.id + ': bad name ' + t.name);
        } else if (E.pcOfName(t.root) === null || !E.QUALITIES[t.quality]) out.push(L.id + ': bad chord ' + t.root + t.quality);
      });
    }));
    return out;
  });
  assert.deepEqual(bad, []);
});

test('daily technique builds correct, playable exercises in all 12 keys', async () => {
  const { page } = await open();
  const bad = await page.evaluate(() => {
    const out = [], E = window.Engine;
    DAY_KEYS.forEach(k => techniqueSpecs(k).forEach(s => {
      const seq = perfSequence(s.ex), r = perfRange(s.ex);
      seq.forEach(t => { if (typeof t.name !== 'string' || !t.name) out.push(k + ' ' + s.label + ': bad name'); t.notes.forEach(n => { const m = E.midiOf(n); if (m < r[0] || m > r[1]) out.push(k + ' ' + s.label + ': ' + n + ' out of range'); }); });
      if (s.label === 'Scale') { const ms = seq.slice(0, 8).map(t => E.midiOf(t.notes[0])); if (!ms.every((x, i) => i === 0 || x > ms[i - 1])) out.push(k + ' scale does not rise'); }
    }));
    return out;
  });
  assert.deepEqual(bad, []);
});

/* ---------------- Song Lab studio ---------------- */
async function makeSong(page) {
  return page.evaluate(() => {
    const g = window.__gpa; g.S().profile.onboarded = true; g.go('song'); g.ACTIONS.slnew();
    const P = g.S().songs[g.S().songs.length - 1];
    P.title = 'Studio Test'; P.key = 'G'; P.bpm = 120; P.beat = 'ballad'; P.style = 'groove'; P.bassStyle = 'walking';
    P.sections.Verse = { degs: [6, 4, 1, 5], len: 1 }; P.sections.Chorus = { degs: [1, 5, 6, 4, 1, 5, 4, 1], len: 1 }; P.sections.Bridge = { degs: [4, 5], len: 2 };
    P.structure = ['Verse', 'Chorus', 'Bridge', 'Chorus'];
    P.melodies.Chorus = { notes: [{ m: 67, t: 0, d: 2 }, { m: 71, t: 2, d: 2 }, { m: 74, t: 4, d: 4 }] };
    g.go('song', { pid: P.id }); return P.id;
  });
}
function parseMidi(buf) {
  const d = buf, u32 = o => d.readUInt32BE(o), u16 = o => d.readUInt16BE(o);
  if (d.toString('latin1', 0, 4) !== 'MThd') throw new Error('not midi');
  const n = u16(10), tracks = []; let pos = 14;
  const vlq = i => { let v = 0, c; do { c = d[i++]; v = (v << 7) | (c & 127); } while (c & 128); return [v, i]; };
  for (let k = 0; k < n; k++) {
    const len = u32(pos + 4); let i = pos + 8; const end = i + len; let run = 0, tick = 0; const t = { name: '', notes: 0, markers: [], ts: null };
    while (i < end) {
      let dt; [dt, i] = vlq(i); tick += dt;
      if (d[i] === 0xFF) { const type = d[i + 1]; let l, j; [l, j] = vlq(i + 2); const data = d.slice(j, j + l); i = j + l; if (type === 3) t.name = data.toString(); if (type === 6) t.markers.push(data.toString()); if (type === 0x58) t.ts = data[0] + '/' + (1 << data[1]); continue; }
      if (d[i] & 0x80) run = d[i++];
      const typ = run & 0xF0; if (typ === 0x90 && d[i + 1] > 0) t.notes++; i += (typ === 0xC0 || typ === 0xD0) ? 1 : 2;
    }
    tracks.push(t); pos = end;
  }
  return tracks;
}

test('every chord, performance and note exercise fits on the drawn keyboard, and every lesson diagram shows all its keys', async () => {
  const { page, errors } = await open();
  await onboard(page);
  const bad = await page.evaluate(() => {
    const g = window.__gpa, out = [];
    const host = document.createElement('div'); document.body.appendChild(host);
    for (const L of window.Curriculum.LESSONS) {
      const exs = [].concat(L.practice || [], L.challenge ? [L.challenge] : []).map(x => x.ex || x).filter(x => x && ['chord', 'perf', 'seq', 'kbd'].includes(x.type));
      for (const ex of exs) {
        const api = g.mountExercise(host, ex, { hints: true });
        const keys = new Set([...host.querySelectorAll('.ex-piano [data-m]')].map(k => +k.dataset.m));
        const lo0 = ex.range ? ex.range[0] : 60;
        const need = exerciseMidis(ex, Math.min(lo0, Math.min.apply(null, [...keys])));
        const miss = need.filter(m => !keys.has(m));
        if (miss.length) out.push(L.id + ' ' + ex.type + ' misses ' + miss.join(','));
        const lit = host.querySelectorAll('.ex-piano .hint').length;
        if (ex.type === 'chord' && !lit) out.push(L.id + ' chord shows no hint');
        api.destroy();
      }
      if (L.visual && L.visual.steps) {
        const api = mountVisual(host, L);
        const keys = new Set([...host.querySelectorAll('.vpiano [data-m]')].map(k => +k.dataset.m));
        L.visual.steps.forEach((st, i) => {
          const ms = st.chord ? chordHint({ root: st.chord.root, quality: st.chord.quality, inv: st.chord.inv || 0 }, Math.min.apply(null, [...keys])).midis : (st.hi || []).map(t => E.parseToken(t).midi).filter(m => m !== undefined);
          const miss = ms.filter(m => !keys.has(m)); if (miss.length) out.push(L.id + ' diagram step ' + (i + 1) + ' misses ' + miss.join(','));
        });
        if (api && api.destroy) api.destroy();
      }
    }
    host.remove(); return out;
  });
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
});

test('every piano lesson has a 20-minute routine at the piano, and finishing it is saved and shown on Home', async () => {
  const { page, errors } = await open();
  await onboard(page);
  const info = await page.evaluate(() => {
    const ids = window.Curriculum.LESSONS.map(L => L.id);
    return { missing: ids.filter(id => !pianoRoutine(id)), wrong: ids.filter(id => routineMinutes(window.__gpa.C.byId[id]) !== 20) };
  });
  assert.deepEqual(info.missing, []); assert.deepEqual(info.wrong, []);
  const first = await page.evaluate(() => nextLesson());
  await page.waitForSelector('[data-act=openroutine]');
  await page.click('[data-act=openroutine]');
  await page.waitForSelector('.routine #rtgo');
  assert.match(await page.textContent('.steplabel'), /At your piano/);
  assert.equal(await page.$$eval('.rt-blocks li', l => l.length), 6);
  await page.click('#rtgo');
  assert.match(await page.textContent('#rtstate'), /Block 1 of 6/);
  for (let i = 0; i < 5; i++) await page.click('#rtnext');
  assert.match(await page.textContent('#rtstate'), /Block 6 of 6/);
  // the last block ends: fast-forward its clock
  await page.evaluate(() => { RT.endAt = Date.now() - 1; });
  await page.waitForFunction(id => window.__gpa.S().routines[id] && window.__gpa.S().routines[id].n === 1, first, { timeout: 5000 });
  assert.equal(await page.evaluate(() => window.__gpa.S().today.items.piano), true);
  await page.waitForSelector('.routine .tag.ok');
  // logging by hand counts too, and survives the backup cleaner
  await page.click('#rtlog');
  const kept = await page.evaluate(id => { const st = JSON.parse(JSON.stringify(window.__gpa.S())); st.routines['<bad>'] = { n: 5 }; st.routines[id].n = 'x'; return window.Sanitize.cleanState(st, {}).routines; }, first);
  assert.equal(kept['<bad>'], undefined); assert.equal(kept[first].n, 0);
  assert.deepEqual(errors, []);
});

test('Level 0 (Yamaha YPT-240): the app hears voice changes, left-hand chords, style start and stop, the pedal and tempo', async () => {
  const { page, errors } = await open();
  await onboard(page);
  const r = await page.evaluate(async () => {
    const g = window.__gpa, C = g.C, out = {};
    out.first = C.order[0]; out.next = nextLesson(); out.level1Open = isUnlocked('keyboard-layout');
    out.levels = C.LEVELS.map(l => l.id).slice(0, 2);
    Midi.status = 'ready';
    const send = (...b) => Midi.handle({ data: b });
    const host = document.createElement('div'); document.body.appendChild(host);
    const wait = ms => new Promise(res => setTimeout(res, ms));
    const run = (ex) => new Promise(res => { const api = g.mountExercise(host, ex, { hints: true, onDone: r2 => res({ api, r: r2 }) }); out.api = api; });
    const clickSelf = () => { const b = host.querySelector('[data-kbd=self]'); if (b) b.click(); };
    const chord = async (...ms) => { ms.forEach(m => send(0x90, m, 100)); await wait(30); ms.forEach(m => send(0x80, m, 0)); await wait(30); };

    // 1. voice families: a wrong family is explained, the right ones pass
    let p = run(C.byId['k-voices'].challenge);
    send(0xB0, 0, 0); send(0xB0, 32, 0); send(0xC0, 24); await wait(20);
    out.wrongFamilyMsg = host.querySelector('.ex-fb').textContent;
    send(0xC0, 19); send(0xC0, 48); send(0xC0, 52); send(0xC0, 0);
    let res = await p; out.voices = res.r; res.api.destroy();

    // 2. ACMP: self step, left-hand chord starts the style (start arrives with the chord), changes, stop
    p = run(C.byId['k-acmp'].play);
    clickSelf(); await wait(10);
    send(0x90, 36, 100); send(0x90, 40, 100); send(0x90, 43, 100); send(0xFA); await wait(40); [36, 40, 43].forEach(m => send(0x80, m, 0));
    await wait(40);
    out.acmpAfterStart = host.querySelectorAll('.kbd-tasks li.ok').length;
    await chord(41, 45, 48); await chord(43, 47, 50); await chord(36, 40, 43);
    send(0xFC);
    res = await p; out.acmp = res.r; res.api.destroy();

    // 3. legato pedalling: chord, then pedal up and down shortly after
    p = run(C.byId['k-pedal'].challenge);
    for (let i = 0; i < 6; i++) { send(0x90, 60 + i, 100); await wait(60); send(0xB0, 64, 0); await wait(80); send(0xB0, 64, 127); await wait(60); send(0x80, 60 + i, 0); }
    res = await p; out.legato = res.r; res.api.destroy();
    p = run({ type: 'kbd', prompt: 'l', tasks: [{ k: 'legato', text: 'two changes', n: 2 }] });
    send(0xB0, 64, 0); await wait(20);                                                                         // start with the pedal up
    send(0x90, 60, 100); await wait(50); send(0xB0, 64, 127); await wait(50); send(0x80, 60, 0);            // first catch
    send(0xB0, 64, 0); await wait(50); send(0x90, 65, 100); await wait(50); send(0xB0, 64, 127); await wait(30); // lifted too early
    out.earlyLiftMsg = host.querySelector('.ex-fb').textContent;
    send(0x90, 67, 100); await wait(50); send(0xB0, 64, 0); await wait(60); send(0xB0, 64, 127);              // clean
    res = await p; out.legato2 = res.r; res.api.destroy();

    // 4. tempo from the keyboard's clock (24 ticks per beat at 72 BPM)
    const ex4 = { type: 'kbd', prompt: 't', tasks: [{ k: 'tempo', text: 'Play on each click', bpm: 72, tol: 2 }] };
    p = run(ex4);
    const per = 60000 / 72 / 24, now = performance.now(); Midi.clocks = []; for (let i = 0; i < 40; i++) Midi.clocks.push(now - (39 - i) * per);
    res = await p; out.clockTempo = res.r; out.clockBpm = Midi.clockBpm(); res.api.destroy();

    // 5. with no keyboard connected, a listening step can be ticked by hand and is reported as not checked
    Midi.status = 'idle';
    p = run({ type: 'kbd', prompt: 'x', tasks: [{ k: 'voice', text: 'Change voice' }] });
    await wait(10); out.connectBtn = !!host.querySelector('[data-act=midiconnect]'); clickSelf();
    res = await p; out.offline = res.r; out.offlineMsg = host.querySelector('.ex-fb').textContent; res.api.destroy();
    host.remove();
    return out;
  });
  assert.equal(r.first, 'k-setup'); assert.equal(r.next, 'k-setup'); assert.equal(r.level1Open, true);
  assert.deepEqual(r.levels, ['0', '1']);
  assert.match(r.wrongFamilyMsg, /guitar sound/);
  assert.equal(r.voices.success, true); assert.equal(r.voices.accuracy, 100);
  assert.ok(r.acmpAfterStart >= 3, 'the chord and the style start that came with it are both ticked');
  assert.equal(r.acmp.success, true);
  assert.equal(r.legato.success, true);
  assert.match(r.earlyLiftMsg, /came up before the new chord/); assert.equal(r.legato2.success, true);
  assert.equal(r.clockBpm, 72); assert.equal(r.clockTempo.success, true);
  assert.equal(r.connectBtn, true); assert.equal(r.offline.accuracy, 0); assert.match(r.offlineMsg, /ticked by you/);
  assert.deepEqual(errors, []);
});

test('the piano sound starts loading when the app opens, before the first note', async () => {
  const { page, errors } = await open();
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => window.__gpa.Snd.info().state);
  assert.notEqual(state, 'idle', 'samples began loading without a key press (no sample files in tests: "none")');
  assert.deepEqual(errors, []);
});

test('Piano Lab: 61 keys, no sheet music, and the chord detector follows the chord you are holding', async () => {
  const { page, errors } = await open();
  await onboard(page);
  const r = await page.evaluate(async () => {
    const g = window.__gpa, wait = ms => new Promise(res => setTimeout(res, ms)), out = {};
    g.go('lab'); await wait(100);
    const keys = [...document.querySelectorAll('#labkb [data-m]')].map(k => +k.dataset.m);
    out.lo = Math.min(...keys); out.hi = Math.max(...keys); out.count = keys.length;
    out.staff = !!document.querySelector('#labstaff, .vstaff');
    out.howto = !!document.querySelector('details.howto');
    const on = ms => ms.forEach(m => g.Input.noteOn(m, 'midi', 0.8)), off = ms => ms.forEach(m => g.Input.noteOff(m));
    const name = () => document.querySelector('#dchord').textContent;
    on([60, 64, 67]); out.c = name();
    off([60, 64, 67]); await wait(500); out.kept = name();
    on([57, 60, 64]); out.am = name();                            // a new chord straight after: no old notes mixed in
    off([57, 60, 64]); await wait(500);
    on([43]); on([65, 69, 72]); out.fg = name(); out.alt = document.querySelector('#dalt').textContent;
    off([43, 65, 69, 72]); await wait(500);
    on([96]); out.top = document.querySelector('#labkb [data-m="96"]').classList.contains('on');
    off([96]); await wait(500);
    // Hold notes: clicked keys stay until clicked again
    const hold = document.querySelector('#labhold'); hold.checked = true; hold.dispatchEvent(new Event('change'));
    for (const m of [62, 65, 69]) { g.Input.noteOn(m, 'mouse', 0.8); g.Input.noteOff(m); await wait(600); }
    out.held = name();
    return out;
  });
  assert.deepEqual([r.lo, r.hi, r.count], [36, 96, 61]);
  assert.equal(r.staff, false); assert.equal(r.howto, true);
  assert.equal(r.c, 'C'); assert.equal(r.kept, 'C'); assert.equal(r.am, 'Am'); assert.equal(r.fg, 'F/G'); assert.match(r.alt, /G9sus4/);
  assert.equal(r.top, true); assert.equal(r.held, 'Dm');
  assert.deepEqual(errors, []);
});

test('stage mode: one button makes everything bigger and black and white, and it is saved and switched off again', async () => {
  const { page, errors } = await open();
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; window.__gpa.go('song'); });
  await page.click('#hst');
  const on = await page.evaluate(() => [document.documentElement.dataset.stage, document.documentElement.style.zoom, getComputedStyle(document.body).backgroundColor, window.__gpa.S().prefs.stage]);
  assert.deepEqual([on[0], on[1], on[2], on[3]], ['1', '1.2', 'rgb(0, 0, 0)', true]);
  await page.evaluate(() => window.__gpa.go('profile', { tab: 'settings' }));
  assert.ok(await page.locator('input[data-bind=pstage]').isChecked(), 'the setting shows it is on');
  await page.click('#hst');
  const off = await page.evaluate(() => [document.documentElement.dataset.stage || null, document.documentElement.style.zoom, window.__gpa.S().prefs.stage]);
  assert.deepEqual(off, [null, '', false]);
  assert.deepEqual(errors, []);
});

test('home: the lesson path shows where you are and what comes next', async () => {
  const { page, errors } = await open();
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; window.__gpa.go('home'); });
  await page.waitForSelector('.lpath');
  assert.equal(await page.locator('.lpath li.now').count(), 1);
  assert.ok(await page.locator('.lpath li').count() >= 3);
  assert.ok(await page.locator('.lpath li.locked button[disabled]').count() >= 1, 'lessons not yet unlocked cannot be opened');
  assert.deepEqual(errors, []);
});
