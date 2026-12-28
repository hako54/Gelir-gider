/* Testlerin ortak altyapısı: www/ klasörünü yerel sunucudan açar, saati sabitler, dış ağı kapatır.
   Buradaki bütün veriler uydurmadır; gerçek kayıt konmaz. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const WWW = path.join(__dirname, '..', 'www');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const KEY = 'kasadefteri.v1';

let server, browser, base;
async function baslat() {
  server = http.createServer((q, r) => {
    let f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (f.endsWith(path.sep)) f += 'index.html';
    if (!f.startsWith(WWW) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
    r.end(fs.readFileSync(f));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
}
async function bitir() { await browser?.close(); await new Promise(ok => server.close(ok)); }

const bos = o => ({ version: 1, settings: { currency: 'TRY', theme: 'light', remindDays: 5, simple: true, startDone: true, ...(o?.settings || {}) }, transactions: [], plans: [], overrides: {}, debts: [], reminders: [], demo: false, ...o, ...(o?.settings ? { settings: { currency: 'TRY', theme: 'light', remindDays: 5, simple: true, startDone: true, ...o.settings } } : {}) });
const plan = o => ({ id: 'p1', name: 'Elektrik', kind: 'elektrik', dir: 'expense', category: 'Fatura', amount: 1000, variable: false, dueDay: 10, freq: 1, start: '2026-01', count: null, autopay: false, note: '', paidUntil: null, createdAt: 1, ...o });
const kayit = o => ({ id: 't' + Math.random().toString(36).slice(2), type: 'expense', amount: 100, category: 'Market', date: '2026-12-28', note: '', createdAt: 1, ...o });

// native: 'ios' | 'android' → Capacitor taklidi. ocr: fişten okunmuş gibi dönecek satırlar.
async function ac({ veri, simdi = '2026-12-28T12:00:00+03:00', en = 390, boy = 844, native, ocr, hash = '', dil, bulut = false, koyu = false, sw = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: en, height: boy }, timezoneId: 'Europe/Istanbul', locale: 'tr-TR', colorScheme: koyu ? 'dark' : 'light', serviceWorkers: sw ? 'allow' : 'block', acceptDownloads: true });
  const page = await ctx.newPage();
  page.hatalar = [];
  page.on('pageerror', e => page.hatalar.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|ERR_INTERNET|Failed to load resource/.test(m.text())) page.hatalar.push('console: ' + m.text()); });
  if (!sw) {
    await ctx.route(u => !u.href.startsWith(base) && /^https?:/.test(u.protocol), r => r.abort());
    if (!bulut) await ctx.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.KASA_CONFIG = {};' }));
    if (native) await ctx.route('**/js/capacitor.js', r => r.fulfill({ contentType: 'text/javascript', body: `
      const mem = {}; window.__cagri = [];
      const ozel = {
        Preferences: { get: async o => ({ value: mem[o.key] ?? localStorage.getItem(o.key) }), set: async o => { mem[o.key] = o.value; }, remove: async o => { delete mem[o.key]; } },
        LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: [] }) },
        ReceiptOCR: { recognize: async () => ({ items: (window.__ocr || []).map((t, i) => ({ text: t, x: 0, y: i * 20, w: 100, h: 14 })) }) },
        App: { addListener: async (ad, fn) => { if (ad === 'resume') window.__resume = fn; return {}; } },
        Biometric: { isAvailable: async () => ({ available: false }) },
      };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => '${native}', registerPlugin: ad => new Proxy(ozel[ad] || {}, { get: (t, k) => k === 'then' ? undefined : (...a) => { window.__cagri.push([ad, String(k), a[0]]); return t[k] ? t[k](...a) : Promise.resolve({}); } }) };` }));
  }
  await page.clock.setFixedTime(new Date(simdi));
  await page.addInitScript(([k, v, o, d]) => {
    if (v && !localStorage.getItem(k)) localStorage.setItem(k, v);
    if (o) window.__ocr = o;
    if (d) localStorage.setItem('moneta.lang', d);
  }, [KEY, veri ? JSON.stringify(veri) : null, ocr || null, dil || null]);
  await page.goto(base + (hash ? '#' + hash : ''));
  await page.waitForFunction(() => !!window.KasaDefteri && document.querySelector('.view:not([hidden])'));
  page.veri = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  page.sekme = t => page.evaluate(x => { location.hash = x; }, t).then(() => page.waitForSelector(`#view-${t}:not([hidden])`));
  page.komut = s => page.evaluate(x => window.KasaDefteri.parseCommand(x), s);
  page.kapat = () => ctx.close();
  return page;
}
// Görünen bölümde ekranın dışına taşan öğeler (yatay kaydırmalı tablolar hariç)
const tasanlar = page => page.evaluate(() => {
  const w = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > w) out.push('sayfa genişliği ' + document.documentElement.scrollWidth);
  const kok = document.querySelector('dialog[open]') || document.querySelector('.view:not([hidden])');
  for (const e of kok.querySelectorAll('*')) {
    if (e.closest('.scroll-x, .sw-acts, .chips, svg')) continue;
    const r = e.getBoundingClientRect();
    if (r.width && r.height && (r.right > w + 1 || r.left < -1)) out.push(`${e.tagName}.${e.className} ${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  return out.slice(0, 5);
});
const metin = (page, s) => page.locator(s).innerText().then(t => t.replace(/\u00a0/g, ' '));
module.exports = { baslat, bitir, ac, bos, plan, kayit, tasanlar, metin, KEY };
