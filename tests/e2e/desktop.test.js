const T = require('./tabs').auto;
// The app as the desktop app serves it: the exact Content-Security-Policy, file types and nosniff header of main.js
// (read from main.js itself), so a script, worker or file the desktop app would block fails here too. Then a walk
// through every screen at desktop and narrow widths, collecting errors, blocked content, missing files and layout
// overflow; the background workers (vocal chain, mastering, loops) must load under the policy.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..', 'app');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'main.js'), 'utf8');
const CSP = eval(/const CSP = ([\s\S]*?);\n/.exec(src)[1]);
const MIME = eval('(' + /const MIME = (\{[\s\S]*?\});\n/.exec(src)[1] + ')');
const PORT = 8810;
const misses = [];
function desktopServer() {
  return http.createServer((q, r) => {
    let rel = decodeURIComponent(q.url.split('?')[0]); if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT + path.sep)) { r.writeHead(403); r.end(); return; }
    fs.readFile(file, (e, d) => {
      if (e) { misses.push(rel); r.writeHead(404); r.end('Not found'); return; }
      const h = { 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff' }, type = MIME[path.extname(file).toLowerCase()];
      if (type) h['Content-Type'] = type;   // like the desktop app: unknown types get no Content-Type
      r.writeHead(200, h); r.end(d);
    });
  }).listen(PORT);
}
let srv, browser;
test.before(async () => { srv = desktopServer(); browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); });
test.after(async () => { await browser.close(); srv.close(); });

// files the app asks for that a copy built here does not have yet (the release build adds them)
const OPTIONAL = /^\/(sounds\/|samples\/|vendor\/lame\.min\.js|fonts\/)/;
async function open(width) {
  const ctx = await browser.newContext({ viewport: { width: width || 1280, height: 900 }, acceptDownloads: true });
  const page = T(await ctx.newPage()), problems = [];
  page.on('pageerror', e => problems.push('page error: ' + e.message));
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' || /Content Security Policy|Refused to/.test(t)) && !/Failed to load resource/.test(t)) problems.push('console: ' + t); });
  await page.addInitScript(() => { document.addEventListener('securitypolicyviolation', e => { (window.__csp = window.__csp || []).push(e.violatedDirective + ' ' + e.blockedURI); }); });
  await page.goto('http://localhost:' + PORT + '/');
  await page.evaluate(() => { window.__gpa.S().profile.onboarded = true; });
  return { page, problems };
}

test('every screen opens under the desktop app\'s security policy, with no errors, blocked content or overflow', async () => {
  for (const width of [1280, 760]) {
    const { page, problems } = await open(width);
    const routes = [['home'], ['course'], ['lab'], ['practice'], ['song'], ['voice'], ['profile'], ['profile', { tab: 'settings' }], ['profile', { tab: 'data' }], ['profile', { tab: 'about' }], ['guitar'],
      ['practice', { view: 'warm' }], ['practice', { view: 'review' }], ['practice', { view: 'songbook' }], ['practice', { view: 'sight' }], ['practice', { view: 'technique' }], ['practice', { view: 'byear' }],
      ['practice', { view: 'calib' }], ['practice', { view: 'metro' }], ['practice', { view: 'sprint', kind: 'note' }], ['practice', { view: 'gear' }], ['practice', { view: 'licks' }], ['practice', { view: 'lick', id: 'tt251' }], ['practice', { view: 'lick', id: 'vyes' }],
      ['practice', { view: 'ear', type: 'progression' }], ['voice', { tab: 'exercises' }], ['voice', { tab: 'tuner' }], ['voice', { tab: 'learn' }], ['voice', { tab: 'progress' }]];
    const firstLesson = await page.evaluate(() => (typeof LESSONS !== 'undefined' ? LESSONS : []).slice(0, 3).map(l => l.id));
    firstLesson.forEach(id => routes.push(['lesson', { id }]));
    for (const tab of ['ear', 'gospel', 'read', 'more']) routes.push(['practice', { _tab: tab }]);
    const overflow = [];
    for (const [name, params] of routes) {
      await page.evaluate(([n, p]) => { const g = window.__gpa; if (p && p._tab) { g.ui.practiceTab = p._tab; g.go('practice'); } else g.go(n, p || {}); }, [name, params || null]);
      await page.waitForTimeout(150);
      const ow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (ow > 2) overflow.push(name + JSON.stringify(params || {}) + ' +' + ow + 'px');
      const h1 = await page.evaluate(() => !!document.querySelector('main h1, .screen h1'));
      if (!h1) problems.push('no heading on ' + name + JSON.stringify(params || {}));
    }
    const csp = await page.evaluate(() => window.__csp || []);
    assert.deepEqual(csp, [], 'blocked by the security policy at ' + width + 'px');
    assert.deepEqual(problems, [], 'at ' + width + 'px');
    assert.deepEqual(overflow, [], 'sideways scrolling at ' + width + 'px');
  }
  const real = misses.filter(m => !OPTIONAL.test(m));
  assert.deepEqual([...new Set(real)], [], 'files the app asked for that do not exist');
});

