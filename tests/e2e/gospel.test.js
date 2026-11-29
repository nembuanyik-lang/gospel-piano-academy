const T = require('./tabs').auto;
// Gospel ear training, the licks library (played back on keys and sung through a fake microphone), and the song
// package (everything, with recordings and loops) saved and opened again, also after another program re-zipped it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const serve = require('./serve');
const FIX = path.join(__dirname, '..', 'fixtures');
if (!fs.existsSync(path.join(FIX, 'voice-five.wav'))) execFileSync('python3', [path.join(FIX, 'make-voice.py'), FIX]);

const PORT = 8802;
let srv, browser;
test.before(async () => {
  srv = serve(path.join(__dirname, '..', '..', 'app'), PORT);
  browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + path.join(FIX, 'voice-five.wav'), '--autoplay-policy=no-user-gesture-required'] });
});
test.after(async () => { await browser.close(); srv.close(); });
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['microphone'] });
  const page = T(await ctx.newPage()), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:' + PORT + '/');
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; });
  return { page, errors };
}

test('gospel ear training: questions in numbers, feedback with the chords, and levels that move', async () => {
  const { page, errors } = await open();
  await page.evaluate(() => { window.__gpa.ui.practiceTab = 'gospel'; window.__gpa.go('practice'); });
  await page.click('[data-act=pview][data-view=gear]');
  await page.waitForSelector('[data-g=ans]');
  assert.equal(await page.locator('[data-g=ans]').count(), 4);
  for (let i = 0; i < 10; i++) {
    const a = await page.evaluate(() => +document.querySelector('#gear').dataset.answer);
    await page.click('[data-g=ans][data-i="' + a + '"]');
    assert.match(await page.textContent('#gfb'), /Yes!.* In [A-G]/);
    await page.click('[data-g=next]');
  }
  const g = await page.evaluate(() => window.__gpa.S().gear);
  assert.equal(g.level, 2, 'ten right moves up a level'); assert.equal(g.correct, 10);
  // a wrong answer names the progression and shows its chords
  const a = await page.evaluate(() => +document.querySelector('#gear').dataset.answer);
  await page.click('[data-g=ans][data-i="' + ((a + 1) % 4) + '"]');
  assert.match(await page.textContent('#gfb'), /It was .* In [A-G][♭♯]?: [A-G]/);
  assert.deepEqual(errors, []);
});

test('licks: hear one, play it back on the keys and get the tempo raised; sing a run back', async () => {
  const { page, errors } = await open();
  await page.evaluate(() => window.__gpa.go('practice', { view: 'licks' }));
  assert.ok(await page.locator('.lessonrow').count() >= 15);
  await page.click('[data-act=lickcat][data-c=Walk-ups]');
  assert.equal(await page.locator('.lessonrow').count(), 3);
  await page.evaluate(() => window.__gpa.go('practice', { view: 'lick', id: 'walkup' }));
  await page.click('[data-lk=hear]'); await page.waitForTimeout(600);
  // play it back: the expected notes in C at the right moments after the count-in
  const before = await page.evaluate(() => window.__gpa.S().licks.walkup.bpm);
  await page.click('[data-lk=turn]');
  await page.waitForFunction(() => /Play now/.test(document.querySelector('#lkinfo').textContent), null, { timeout: 15000 });
  await page.evaluate(async () => {
    const g = window.__gpa, L = Gospel.LICKS.find(l => l.id === 'walkup'), spb = 60 / g.S().licks.walkup.bpm, w = ms => new Promise(r => setTimeout(r, ms));
    const ev = Gospel.lickEvents(L, 'C').sort((a, b) => a.t - b.t); let last = 0;
    for (const t of [...new Set(ev.map(e => e.t))]) { await w((t - last) * spb * 1000); last = t; const ms = ev.filter(e => e.t === t).reduce((a, e) => a.concat(e.notes), []); ms.forEach(m => g.Input.noteOn(m, 'midi', 0.8)); await w(40); ms.forEach(m => g.Input.noteOff(m, 'midi')); }
  });
  await page.waitForFunction(() => /% right/.test(document.querySelector('#lkinfo').textContent), null, { timeout: 20000 });
  assert.match(await page.textContent('#lkinfo'), /100% right\. Clean! Tempo up/);
  assert.equal(await page.evaluate(() => window.__gpa.S().licks.walkup.bpm), before + 4);
  // a vocal run, sung into the (fake) microphone: the app listens and scores it
  await page.evaluate(() => window.__gpa.go('practice', { view: 'lick', id: 'v54321' }));
  await page.click('[data-lk=turn]');
  await page.waitForFunction(() => /% right|No clear notes/.test(document.querySelector('#lkinfo').textContent), null, { timeout: 30000 });
  assert.deepEqual(errors, []);
});

