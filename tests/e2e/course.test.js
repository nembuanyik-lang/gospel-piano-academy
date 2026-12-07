// Course upgrades: the three level checkpoints (timed performance) and the advanced placement check.
const T = require('./tabs').auto;
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { chromium } = require('playwright');
const serve = require('./serve');
const PORT = 8796;
let srv, browser;
test.before(async () => { srv = serve(path.join(__dirname, '..', '..', 'app'), PORT); browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); });
test.after(async () => { await browser.close(); srv.close(); });
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = T(await ctx.newPage()), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto('http://localhost:' + PORT + '/');
  return { page, errors };
}

test('each checkpoint comes last in its level, unlocks after the level, and opens as a timed performance', async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const out = {};
    for (const [id, lv] of [['cp-l1', '1'], ['cp-l2', '2'], ['cp-g', 'G']]) {
      const L = Curriculum.byId[id], inLevel = Curriculum.order.filter(i => Curriculum.byId[i].level === lv);
      out[id] = { last: inLevel[inLevel.length - 1] === id, perf: L.challenge.type === 'perf', req: L.req.length, locked: !isUnlocked(id) };
    }
    return out;
  });
  for (const id of ['cp-l1', 'cp-l2', 'cp-g']) assert.deepEqual(r[id], { last: true, perf: true, req: r[id].req, locked: true }, id + ' ' + JSON.stringify(r[id]));
  // finish the level, then open the checkpoint's challenge
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; Curriculum.byId['cp-l1'].req.forEach(i => { lessonRec(i).status = 'done'; }); });
  assert.equal(await page.evaluate(() => isUnlocked('cp-l1')), true);
  await page.evaluate(() => { openLesson('cp-l1'); const L = Curriculum.byId['cp-l1'], st = lessonSteps(L); ui.lesson.step = st.indexOf('challenge') >= 0 ? st.indexOf('challenge') : st.length - 2; render(); });
  await page.waitForSelector('.perf-head', { timeout: 8000 });
  assert.match(await page.textContent('.perf-head'), /50 BPM/);
  assert.deepEqual(errors, []);
});

test('the advanced check places a strong player higher', async () => {
  const { page, errors } = await open();
  await page.evaluate(() => { ui.onboarding = { step: 3, self: {}, goals: [], name: 'Test', instrument: 'piano' }; render(); });
  const answer = async set => {
    for (let i = 0; i < 12; i++) {
      await page.waitForSelector('#dq .qtext');
      const q = await page.textContent('#dq .qtext');
      const right = await page.evaluate(([qq, which]) => { const Q = which === 'adv' ? DIAG2 : DIAG, it = Q.find(x => x.q === qq); return it ? it.o[it.a] : null; }, [q, set]);
      assert.ok(right, 'known question: ' + q);
      await page.locator('#dq .opt', { hasText: new RegExp('^' + right.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&') + '$') }).first().click();
      const next = page.locator('#dq [data-next], #dq .btn.primary').first();
      await page.waitForTimeout(60);
      if (await next.count() && await next.isVisible()) { const t = (await next.textContent()) || ''; if (!/starting point/i.test(t)) await next.click(); }
    }
  };
  await answer('basic');
  await page.click('[data-act=obnext]');
  await page.waitForSelector('[data-act=obadv]');
  await page.click('[data-act=obadv]');
  await answer('adv');
  await page.click('[data-act=obnext]');
  await page.waitForSelector('.hero-card');
  assert.match(await page.textContent('.hero-card h2'), /start high/i);
  assert.equal(await page.locator('[data-act=obadv]').count(), 0, 'the advanced check is offered only once');
  await page.click('[data-act=obfinish]'); await page.waitForTimeout(200);
  const rec = await page.evaluate(() => ({ r: Object.keys(window.__gpa.S().recommend).sort(), d: window.__gpa.S().profile.diag.per['a-harmony'] }));
  assert.ok(rec.r.includes('sev3') && rec.r.includes('a-harmony') && rec.d === 100, JSON.stringify(rec));
  assert.deepEqual(errors, []);
});

test('every songbook piece builds, and the new ones appear in the list', async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    window.__gpa.S().profile.onboarded = true;
    const res = SONGBOOK.map(s => { try { const b = sbBuild(s); return [s.id, true, s.degs.length]; } catch (e) { return [s.id, String(e), 0]; } });
    return { res, n: SONGBOOK.length, levels: [...new Set(SONGBOOK.map(s => s.level))] };
  });
  assert.ok(r.n >= 12, 'twelve pieces: ' + r.n);
  assert.deepEqual(r.res.filter(x => x[1] !== true), []);
  await page.evaluate(() => { window.__gpa.go('practice', { view: 'songbook' }); });
  await page.waitForSelector('.sb-item');
  assert.ok((await page.locator('.sb-item').count()) >= 12);
  assert.match(await page.textContent('main, body'), /Lift Me Higher/);
  assert.deepEqual(errors, []);
});

test('the daily ear item follows the course, appears at home and in Practice, and ticks when a round is finished', async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    window.__gpa.S().profile.onboarded = true;
    const early = { stage: earStage(), type: earOfDay(), start: earStartLevel('interval') };
    ['chords-in-key'].forEach(i => { lessonRec(i).status = 'done'; });
    return Object.assign(early, { stage1: earStage(), start1: earStartLevel('interval') });
  });
  assert.equal(r.stage, 0); assert.equal(r.start, 1); assert.equal(r.stage1, 1); assert.equal(r.start1, 2);
  await page.evaluate(() => window.__gpa.go('home'));
  await page.waitForSelector('.todo');
  assert.match(await page.textContent('.todo'), /Daily ear:/);
  await page.evaluate(() => window.__gpa.go('practice', { view: 'hub' }));
  await page.waitForSelector('.hero-card .todo');
  assert.match(await page.textContent('.hero-card .todo'), /Daily ear:/);
  assert.equal(await page.evaluate(() => !!ensureToday().items.ear), false);
  await page.click('.hero-card .todo [data-view=ear]');
  await page.waitForSelector('#ear .opt, #ear [data-e=pick]', { timeout: 8000 });
  for (let i = 0; i < 8; i++) {
    await page.waitForSelector('#ear [data-e=pick], #ear .pill');
    if (await page.locator('#ear [data-e=pick]').count()) { await page.locator('#ear [data-e=pick]').first().click(); await page.click('#ear [data-e=next]'); }
    else break;
  }
  await page.waitForSelector('#ear .score', { timeout: 8000 });
  assert.equal(await page.evaluate(() => !!ensureToday().items.ear), true, 'the round ticks the daily ear item');
  assert.deepEqual(errors, []);
});

test('strict rule: the next lesson opens only after the playing test; earlier finished lessons stay open', async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const S = window.__gpa.S(), id = Curriculum.order[0], next = Curriculum.order.find(i => Curriculum.byId[i].req.includes(id));
    const out = { next: !!next };
    S.strictFrom = Date.now() - 1000;
    S.lessons[id] = { status: 'done', at: Date.now(), play: true, quiz: { best: 90 } };           // finished after the rule, no challenge yet
    out.lockedBefore = !isUnlocked(next); out.reason = lockReason(next); out.nextIsSame = nextLesson() === id;
    S.lessons[id].challenge = true;                                                               // played the timed test
    out.openAfter = isUnlocked(next);
    S.lessons[id] = { status: 'done', at: Date.now() - 5000 };                                    // finished before the rule
    out.legacyOpen = isUnlocked(next);
    S.lessons[id] = { status: 'done' };                                                           // old record without a date
    out.noDateOpen = isUnlocked(next);
    return out;
  });
  assert.equal(r.next, true);
  assert.equal(r.lockedBefore, true); assert.match(r.reason, /Pass the playing test/); assert.equal(r.nextIsSame, true);
  assert.equal(r.openAfter, true); assert.equal(r.legacyOpen, true); assert.equal(r.noDateOpen, true);
  assert.deepEqual(errors, []);
});

test('the African and Cameroonian track: every lesson opens and every step draws without errors', async () => {
  const { page, errors } = await open();
  const ids = await page.evaluate(() => Curriculum.order.filter(i => Curriculum.byId[i].level === 'F'));
  assert.equal(ids.length, 8);
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; Curriculum.order.forEach(i => { lessonRec(i).status = 'mastered'; lessonRec(i).challenge = true; }); });
  for (const id of ids) {
    const n = await page.evaluate(i => { openLesson(i); return lessonSteps(Curriculum.byId[i]).length; }, id);
    for (let s = 0; s < n; s++) {
      await page.evaluate(k => { ui.lesson.step = k; ui.lesson.pi = 0; render(); }, s);
      await page.waitForTimeout(60);
    }
  }
  assert.deepEqual(errors, []);
});

test('chord colour: the Songbook and the Song Lab loop play dressed chords and the choice is saved', async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const song = App.SONGBOOK[0], out = {};
    out.plain = sbBuild(song).chs.map(c => c.name).join(' ');
    ACTIONS.colour({ dataset: { v: 'gospel' } });
    out.gospel = sbBuild(song).chs.map(c => c.name).join(' ');
    out.saved = window.__gpa.S().prefs.colour;
    ACTIONS.colour({ dataset: { v: 'full' } });
    out.full = sbBuild(song).backing.length > sbBuild(Object.assign({}, song)).chs.length;
    ACTIONS.colour({ dataset: { v: 'bogus' } });
    out.after = window.__gpa.S().prefs.colour;
    return out;
  });
  assert.notEqual(r.plain, r.gospel); assert.match(r.gospel, /6|9/); assert.equal(r.saved, 'gospel'); assert.equal(r.full, true); assert.equal(r.after, 'full');
  assert.deepEqual(errors, []);
});
