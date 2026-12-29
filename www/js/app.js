/* Moneta — gelir, gider ve düzenli ödeme takibi.
   Tüm veriler cihazda (localStorage) tutulur. Depolama katmanı `store` nesnesinde
   toplandığı için mobil sürümde (Capacitor) kolayca SQLite/Preferences ile değiştirilebilir. */
(() => {
'use strict';

/* ================= yardımcılar ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ymOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (s, n) => { const [y, m] = s.split('-').map(Number); return ymOf(new Date(y, m - 1 + n, 1)); };
const monthDiff = (a, b) => { const [ya, ma] = a.split('-').map(Number); const [yb, mb] = b.split('-').map(Number); return (yb - ya) * 12 + (mb - ma); };
const daysIn = (y, m) => new Date(y, m, 0).getDate();
const today = () => ymd(new Date());
const thisMonth = () => ymOf(new Date());
const dayDiff = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const trUpper = s => s.toLocaleUpperCase('tr-TR');

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const MON_S = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const WDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
// Dil desteği (www/js/i18n.js): ekrandaki metinleri çevirir; burada yalnızca ay/gün adları ve sayı biçimi ayarlanır
const I18N = window.I18N || { lang: 'tr', t: s => s, cmdToTr: s => s, locale: 'tr-TR', speech: 'tr-TR', cal: null, langs: { tr: 'Türkçe' }, setLang() {}, start() {} };
const LOC = I18N.locale;
if (I18N.cal) { MONTHS.splice(0, 12, ...I18N.cal.months); MON_S.splice(0, 12, ...I18N.cal.monS); WDAYS.splice(0, 7, ...I18N.cal.wdays); }
const monthLabel = s => { const [y, m] = s.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const monShort = s => { const [y, m] = s.split('-').map(Number); return `${MON_S[m - 1]} ${String(y).slice(2)}`; };
const dateLabel = (s, withYear = true) => { const d = parseD(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ' ' + d.getFullYear() : ''}`; };
const dateShort = s => { const d = parseD(s); return `${d.getDate()} ${MON_S[d.getMonth()]}`; };
const weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };

const ICON = {
  left: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.6 3.5M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  camera: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5"/></svg>',
};

/* ================= para ================= */
const CURRENCIES = { TRY: 'Türk lirası (₺)', USD: 'ABD doları ($)', EUR: 'Euro (€)', GBP: 'İngiliz sterlini (£)', XAU: 'Gram altın' };
const SYMBOL = { TRY: '₺', USD: '$', EUR: '€', GBP: '£', XAU: 'gr' };
// Kayıt, plan ve borçlarda seçilebilen birimler (altın yalnızca bunlarda; ana para birimi olamaz)
Object.defineProperty(SYMBOL, 'XAU', { get: () => (typeof I18N !== 'undefined' && I18N.lang === 'en' ? 'g' : 'gr'), enumerable: true });
const curShort = k => (k === 'XAU' ? (I18N.lang === 'en' ? 'Gold (g)' : 'Altın (gr)') : `${SYMBOL[k]} ${k}`);
const curOpts = sel => Object.keys(CURRENCIES).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${curShort(k)}</option>`).join('');
const fmtCache = {};
// Gizlilik: "Gelirleri gizle" ya da "Tüm tutarları gizle" açıkken tutarlar yıldızla gösterilir.
// opts.inc → gelir ya da geliri ele veren bir tutar (toplam gelir, fark, gelir kaydı...).
function masked(inc) {
  const h = state.settings.hide;
  return h === 'all' || (h === 'income' && !!inc);
}
const MASK = () => (SYMBOL[state.settings.currency] || '') + '****';
// Gizliyken metin içindeki tutarları da yıldızlar ("Maaş 125.000", "68 bin TL" gibi)
const AMOUNT_RE = /(?:[₺$€£]\s*)?\d[\d.,]*(?:\s*(?:bin|milyon|mn|tl|lira|₺|\$|€|£)\b)?/gi;
function maskTxt(str, inc) { return masked(inc) ? String(str ?? '').replace(AMOUNT_RE, '****') : String(str ?? ''); }
const planName = p => maskTxt(p.name, p.dir === 'income');
function money(n, opts = {}) {
  if (masked(opts.inc)) return MASK();
  const cur = state.settings.currency;
  const a = Math.abs(n);
  const dec = opts.dec ?? (Math.round(a * 100) % 100 ? 2 : 0);
  const k = cur + dec;
  const f = fmtCache[k] || (fmtCache[k] = new Intl.NumberFormat(LOC, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: dec, maximumFractionDigits: dec }));
  let s = f.format(a);
  if (n < 0 && a >= 0.005) s = '−' + s; else if (opts.sign && n > 0) s = '+' + s;
  return s;
}
const trNum = (n, d) => n.toLocaleString(LOC, { maximumFractionDigits: d });
/* ---- döviz: kayıt başka para biriminde girilebilir; toplamlara o günün kuruyla ana para biriminde girer ---- */
const baseCur = () => state.settings.currency || 'TRY';
function fmtCur(n, cur, dec) {
  if (cur === 'XAU') return `${trNum(n, 2)} ${I18N.lang === 'en' ? 'g gold' : 'gr altın'}`;
  const d = dec ?? (Math.round(Math.abs(n) * 100) % 100 ? 2 : 0);
  try { return new Intl.NumberFormat(LOC, { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d }).format(n); }
  catch { return (SYMBOL[cur] || cur + ' ') + trNum(n, 2); }
}
const fmtRate = r => trNum(r, r >= 10 ? 2 : 4);
// Kurlar: Avrupa Merkez Bankası (frankfurter), yedek olarak open.er-api. Tarih bazında önbelleğe alınır.
const FX_KEY = 'moneta.fx';
let fxCache = null;
function fxStore() { if (!fxCache) { try { fxCache = JSON.parse(localStorage.getItem(FX_KEY) || '{}'); } catch { fxCache = {}; } } return fxCache; }
function fxSave() { try { const c = fxStore(), ks = Object.keys(c); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete c[k]); localStorage.setItem(FX_KEY, JSON.stringify(c)); } catch { /* yoksay */ } }
async function fxJson(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 7000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
// → { rate, date (kurun ait olduğu gün), src: 'live' | 'cache' | 'old' } ya da null
// Gram altın: uluslararası ons fiyatı (USD) / 31,1035 × dolar kuru
const OZ = 31.1034768;
async function goldRate(to) {
  const c = fxStore(), key = `XAU${to}|${today()}`;
  if (c[key] && Date.now() - (c[key].at || 0) < 3 * 3600e3) return { ...c[key], src: 'cache' };
  try {
    const j = await fxJson('https://api.gold-api.com/price/XAU');
    const usd = to === 'USD' ? { rate: 1 } : await fxRate('USD', to, today());
    if (+j.price > 0 && usd?.rate > 0) {
      c[key] = { rate: +j.price / OZ * usd.rate, date: today(), at: Date.now() }; fxSave();
      return { ...c[key], src: 'live' };
    }
  } catch { /* aşağıda bilinen son fiyat */ }
  return null;
}
async function fxRate(from, to, date) {
  if (from === to) return { rate: 1, date, src: 'live' };
  if (from === 'XAU') {
    const g = await goldRate(to);
    if (g) return g;
  }
  const c = fxStore(), key = `${from}${to}|${date}`;
  if (c[key]) return { ...c[key], src: 'cache' };
  const day = date >= today() ? 'latest' : date;
  const tries = [
    async () => { if (from === 'XAU') throw new Error('gold'); const j = await fxJson(`https://api.frankfurter.dev/v1/${day}?base=${from}&symbols=${to}`); return { rate: +j.rates[to], date: j.date }; },
    async () => { if (from === 'XAU') throw new Error('gold'); const j = await fxJson(`https://api.frankfurter.app/${day}?from=${from}&to=${to}`); return { rate: +j.rates[to], date: j.date }; },
    async () => { if (day !== 'latest' || from === 'XAU') throw new Error('only latest'); const j = await fxJson(`https://open.er-api.com/v6/latest/${from}`); return { rate: +j.rates[to], date: today() }; },
  ];
  for (const f of tries) {
    try { const r = await f(); if (r.rate > 0) { c[key] = { rate: r.rate, date: r.date || date }; fxSave(); return { ...c[key], src: 'live' }; } } catch { /* sıradaki kaynak */ }
  }
  // İnternet yoksa bu para birimi için bilinen en yakın kur
  const near = Object.entries(c).filter(([k]) => k.startsWith(`${from}${to}|`)).sort((a, b) => Math.abs(Date.parse(a[0].slice(7)) - Date.parse(date)) - Math.abs(Date.parse(b[0].slice(7)) - Date.parse(date)))[0];
  return near ? { ...near[1], src: 'old' } : null;
}
// Planlar ve borçlar için bilinen en güncel kur (yoksa kayıttaki kur)
function rateNow(cur, fallback) {
  const base = baseCur();
  if (!cur || cur === base) return 1;
  const d = fxDay();
  if (cur !== 'XAU' && d && d.base === base && d.rates[cur]) return d.rates[cur].now;
  const c = fxStore(), pre = cur + base + '|';
  let best = null;
  for (const k in c) if (k.startsWith(pre) && (!best || k > best)) best = k;
  return best ? c[best].rate : (fallback || null);
}
const ratesAsked = new Set();
function ensureRates() {
  const base = baseCur(), need = new Set();
  for (const p of state.plans) if (p.cur && p.cur !== base) need.add(p.cur);
  for (const d of state.debts) if (d.cur && d.cur !== base) need.add(d.cur);
  for (const c of need) {
    const k = c + base + today();
    if (ratesAsked.has(k) || fxStore()[`${c}${base}|${today()}`]) continue;
    ratesAsked.add(k);
    fxRate(c, base, today()).then(r => { if (r && r.src === 'live') render(); });
  }
}
/* ---- ana sayfadaki günlük kurlar: { base, at, date, rates: { USD: { now, prev } } } ---- */
const FX_SHOW = ['USD', 'EUR', 'GBP'];
let fxDayBusy = false;
function fxDay() { try { return JSON.parse(localStorage.getItem('moneta.fxday')) || null; } catch { return null; } }
async function loadFxDay(force) {
  const base = baseCur(), old = fxDay();
  if (fxDayBusy || (!force && old && old.base === base && Date.now() - old.at < 3 * 3600e3)) return;
  fxDayBusy = true;
  const syms = FX_SHOW.filter(c => c !== base), start = ymd(new Date(Date.now() - 8 * 864e5));
  let out = null;
  try {
    const j = await fxJson(`https://api.frankfurter.dev/v1/${start}..?base=${base}&symbols=${syms.join(',')}`);
    const days = Object.keys(j.rates || {}).sort(), a = j.rates[days[days.length - 1]], b = j.rates[days[days.length - 2]] || a;
    out = { base, at: Date.now(), date: days[days.length - 1], rates: Object.fromEntries(syms.filter(c => a[c]).map(c => [c, { now: 1 / a[c], prev: 1 / b[c] }])) };
  } catch {
    try {
      const rates = {};
      for (const c of syms) { const j = await fxJson(`https://open.er-api.com/v6/latest/${c}`); if (j.rates?.[base]) rates[c] = { now: +j.rates[base], prev: null }; }
      if (Object.keys(rates).length) out = { base, at: Date.now(), date: today(), rates };
    } catch { /* çevrimdışı: eski veri kalır */ }
  }
  fxDayBusy = false;
  if (!out && !fxDay()) document.querySelectorAll('.fx-strip').forEach(el => { el.hidden = true; }); // kur yoksa boşluk kalmasın
  if (out) {
    try { localStorage.setItem('moneta.fxday', JSON.stringify(out)); } catch { /* yoksay */ }
    document.querySelectorAll('.fx-strip').forEach(el => { el.outerHTML = fxStripHtml(); });
  }
}
function fxStripHtml() {
  if (state.settings.hideFx) return '';
  const d = fxDay();
  setTimeout(() => loadFxDay(), 0);
  if (!d || d.base !== baseCur() || !Object.keys(d.rates).length) return '<div class="fx-strip" aria-busy="true"></div>';
  const en = I18N.lang === 'en';
  return `<div class="fx-strip" data-noi18n>${Object.entries(d.rates).map(([c, r]) => {
    const ch = r.prev ? (r.now - r.prev) / r.prev * 100 : null;
    return `<div class="fx-item"><span class="fx-c">${SYMBOL[c] || c} ${c}</span><b>${sym()}${fmtRate(r.now)}</b>${ch == null ? '' : `<small class="${ch > 0.005 ? 'up' : ch < -0.005 ? 'down' : ''}">${ch > 0.005 ? '▲' : ch < -0.005 ? '▼' : '='} ${en ? trNum(Math.abs(ch), 2) + '%' : '%' + trNum(Math.abs(ch), 2)}</small>`}</div>`;
  }).join('')}<span class="fx-date">${dateShort(d.date)}${en ? ' rates' : ' kuru'}</span></div>`;
}
// Söylenen/yazılan metinde para birimi: "$50", "50 dolar", "20 euro", "10 sterlin", "£10", "30 pounds"
const FX_WORDS = [
  ['USD', /(?<!\p{L})(?:dolar\p{L}*|dollars?|bucks|usd)(?!\p{L})/iu], ['EUR', /(?<!\p{L})(?:euro\p{L}*|avro\p{L}*|eur)(?!\p{L})/iu],
  ['GBP', /(?<!\p{L})(?:(?:ingiliz\s+|i̇ngiliz\s+)?sterlin\p{L}*|pounds?|gbp)(?!\p{L})/iu],
  ['XAU', /(?<!\p{L})(?:(?:gram|gr|grams?(?:\s+of)?)\s+)?(?:alt[ıi]n\p{L}*|gold)(?!\p{L})/iu], ['TRY', /(?<!\p{L})(?:lira\p{L}*|tl|try)(?!\p{L})/iu],
];
const FX_SYM = { $: 'USD', '€': 'EUR', '£': 'GBP', '₺': 'TRY' };
function detectCur(text) {
  let t = String(text || ''), cur = null;
  const m = t.match(/([$€£₺])\s*(\d[\d.,]*)/) || t.match(/(\d[\d.,]*)\s*([$€£₺])/);
  if (m) {
    const sy = /[$€£₺]/.test(m[1]) ? m[1] : m[2], num = sy === m[1] ? m[2] : m[1];
    cur = FX_SYM[sy]; t = t.replace(m[0], `${num} lira`);
  } else {
    for (const [c, re] of FX_WORDS) { if (re.test(t)) { if (c === 'TRY' && cur) continue; cur = cur || c; t = t.replace(re, 'lira'); if (c !== 'TRY') break; } }
  }
  return { cur, text: t };
}
function compact(n, inc) {
  if (masked(inc)) return MASK();
  const a = Math.abs(n), sg = n < 0 ? '−' : '', sym = SYMBOL[state.settings.currency] || '';
  const en = I18N.lang === 'en';
  if (a >= 1e6) return `${sg}${sym}${trNum(a / 1e6, 1)}${en ? 'M' : ' mn'}`;
  if (a >= 1e3) return `${sg}${sym}${trNum(a / 1e3, a < 1e4 ? 1 : 0)}${en ? 'k' : ' bin'}`;
  return `${sg}${sym}${trNum(a, 0)}`;
}
function parseAmount(v) {
  let s = String(v ?? '').replace(/[^\d.,]/g, '');
  if (!s) return NaN;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc > -1) s = s.replace(/,/g, (m, i) => (i === lc ? '.' : ''));
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (I18N.lang !== 'tr' && /^\d{1,3}(,\d{3})+$/.test(String(v ?? '').replace(/[^\d.,]/g, ''))) s = String(v).replace(/[^\d]/g, ''); // 1,250 = bin iki yüz elli
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
const amountInputValue = n => (n ? n.toLocaleString(LOC, { maximumFractionDigits: 2 }) : '');

/* ================= ödeme türleri ================= */
const KINDS = {
  kredi:    { label: 'Kredi taksiti', cat: 'Kredi' },
  kart:     { label: 'Kredi kartı', cat: 'Kredi kartı', variable: true },
  kira:     { label: 'Kira', cat: 'Kira' },
  aidat:    { label: 'Aidat', cat: 'Aidat' },
  elektrik: { label: 'Elektrik', cat: 'Fatura', variable: true },
  su:       { label: 'Su', cat: 'Fatura', variable: true },
  dogalgaz: { label: 'Doğalgaz', cat: 'Fatura', variable: true },
  internet: { label: 'İnternet', cat: 'Fatura' },
  telefon:  { label: 'Telefon', cat: 'Fatura' },
  abonelik: { label: 'Abonelik', cat: 'Abonelik' },
  sigorta:  { label: 'Sigorta / kasko', cat: 'Sigorta' },
  vergi:    { label: 'Vergi / harç', cat: 'Vergi' },
  egitim:   { label: 'Okul / kurs', cat: 'Eğitim' },
  diger:    { label: 'Diğer ödeme', cat: 'Diğer' },
  maas:     { label: 'Maaş', cat: 'Maaş', dir: 'income' },
  gelir:    { label: 'Düzenli gelir', cat: 'Ek gelir', dir: 'income' },
};
const kindsFor = dir => Object.entries(KINDS).filter(([, k]) => (k.dir || 'expense') === dir);
const FREQS = { 1: 'Her ay', 2: 'İki ayda bir', 3: 'Üç ayda bir', 6: 'Altı ayda bir', 12: 'Yılda bir' };
const STATUS = {
  paid:     { label: 'Ödendi', inc: 'Alındı' },
  prepaid:  { label: 'Ödendi sayıldı', inc: 'Alındı sayıldı' },
  overdue:  { label: 'Gecikti', inc: 'Bekleniyor' },
  soon:     { label: 'Yaklaşıyor', inc: 'Yaklaşıyor' },
  upcoming: { label: 'Bekliyor', inc: 'Bekliyor' },
  skipped:  { label: 'Atlandı', inc: 'Atlandı' },
};
const statusLabel = (st, dir) => (dir === 'income' ? STATUS[st].inc : STATUS[st].label);
function initials(name) {
  const w = String(I18N.t(name)).replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toLocaleUpperCase(LOC);
}

/* ================= mobil (Capacitor) ================= */
// Uygulama Android/iOS içinde çalışırken Capacitor eklentileri kullanılır; tarayıcıda bu nesneler null kalır.
const Cap = window.Capacitor;
const isNative = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
const plugin = name => (isNative && Cap.registerPlugin ? Cap.registerPlugin(name) : null);
const Prefs = plugin('Preferences'), Notif = plugin('LocalNotifications'), AppP = plugin('App');
const FS = plugin('Filesystem'), ShareP = plugin('Share');
// Ana ekran widget'ı için yerel köprü (ios/App/App/WidgetBridgePlugin.swift, android/.../WidgetBridgePlugin.java)
const WidgetP = isNative ? plugin('WidgetBridge') : null;
// Fiş/fatura yazıları cihaz üzerinde okunur: iOS'ta Apple Vision (ios/App/App/ReceiptOCRPlugin.swift),
// Android'de Google ML Kit (android/.../ReceiptOCRPlugin.java). Web'de Tesseract.js kullanılır.
const OcrP = isNative ? plugin('ReceiptOCR') : null;
// Face ID / Touch ID / parmak izi ile kilit açma (ios/App/App/BiometricPlugin.swift, android/.../BiometricPlugin.java)
const BioP = isNative ? plugin('Biometric') : null;
if (isNative) document.documentElement.classList.add('native');

/* ================= depolama ================= */
// Telefonda veriler Preferences'ta (Android SharedPreferences / iOS UserDefaults) kalıcı tutulur,
// localStorage yalnızca yedek kopya olarak yazılır. Tarayıcıda yalnızca localStorage kullanılır.
const STORE_KEY = 'kasadefteri.v1';
const store = {
  async read() {
    if (Prefs) { try { const { value } = await Prefs.get({ key: STORE_KEY }); if (value) return value; } catch { /* localStorage'a düş */ } }
    try { return localStorage.getItem(STORE_KEY); } catch { return null; }
  },
  write(v) {
    let ok = true;
    try { localStorage.setItem(STORE_KEY, v); } catch { ok = !!Prefs; }
    if (Prefs) Prefs.set({ key: STORE_KEY, value: v }).catch(() => toast('Kaydedilemedi: cihaz depolamasına yazılamadı.'));
    return ok;
  },
};
const DEFAULT_CATS = {
  expense: ['Market', 'Kira', 'Fatura', 'Kredi', 'Kredi kartı', 'Aidat', 'Yeme-içme', 'Ulaşım', 'Sağlık', 'Eğitim', 'Giyim', 'Eğlence', 'Abonelik', 'Sigorta', 'Vergi', 'Diğer'],
  income: ['Maaş', 'Ek gelir', 'Kira geliri', 'Yatırım', 'Prim / ikramiye', 'Diğer'],
};
function emptyState(settings) {
  return {
    version: 1,
    settings: { currency: 'TRY', theme: 'system', remindDays: 5, notify: true, notifyHour: 9, hide: 'none', simple: true, ...(settings || {}) },
    categories: JSON.parse(JSON.stringify(DEFAULT_CATS)),
    transactions: [], plans: [], overrides: {}, debts: [], reminders: [], demo: false,
  };
}
function normalize(s) {
  const b = emptyState();
  if (!s || typeof s !== 'object') return b;
  return {
    ...b,
    settings: { ...b.settings, ...(s.settings || {}) },
    categories: {
      expense: Array.isArray(s.categories?.expense) && s.categories.expense.length ? s.categories.expense : b.categories.expense,
      income: Array.isArray(s.categories?.income) && s.categories.income.length ? s.categories.income : b.categories.income,
    },
    transactions: Array.isArray(s.transactions) ? s.transactions.filter(t => t && t.date && Number.isFinite(+t.amount)).map(t => ({ ...t, amount: +t.amount })) : [],
    plans: Array.isArray(s.plans) ? s.plans.filter(p => p && p.id && p.start) : [],
    overrides: s.overrides && typeof s.overrides === 'object' ? s.overrides : {},
    debts: Array.isArray(s.debts) ? s.debts.filter(d => d && d.id && d.person && Number.isFinite(+d.amount)).map(d => ({ ...d, amount: +d.amount, payments: Array.isArray(d.payments) ? d.payments : [] })) : [],
    reminders: Array.isArray(s.reminders) ? s.reminders.filter(r => r && r.id && r.title && r.date) : [],
    demo: !!s.demo,
  };
}
let state;
function save() {
  if (!store.write(JSON.stringify(state))) toast('Kaydedilemedi: tarayıcı depolaması kapalı ya da dolu.');
  scheduleReminders();
  trackChanges();
}

/* ================= örnek veri ================= */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function seedDemo(s) {
  const r = rng(7), cur = thisMonth(), M = k => addMonths(cur, k), t0 = today();
  const P = o => ({ id: uid(), dir: 'expense', variable: !!KINDS[o.kind].variable, freq: 1, count: null, autopay: false, note: '', paidUntil: M(-6), createdAt: Date.now(), ...o, category: KINDS[o.kind].cat });
  const plans = [
    P({ name: 'Maaş', kind: 'maas', dir: 'income', amount: 68000, dueDay: 1, start: M(-30) }),
    P({ name: 'Konut kredisi', kind: 'kredi', amount: 12450, dueDay: 5, start: M(-30), count: 120, autopay: true }),
    P({ name: 'İhtiyaç kredisi', kind: 'kredi', amount: 3280, dueDay: 12, start: M(-9), count: 24 }),
    P({ name: 'Kredi kartı ekstresi', kind: 'kart', amount: 16000, dueDay: 20, start: M(-30) }),
    P({ name: 'Site aidatı', kind: 'aidat', amount: 1850, dueDay: 10, start: M(-30) }),
    P({ name: 'Elektrik', kind: 'elektrik', amount: 980, dueDay: 18, start: M(-30) }),
    P({ name: 'Su', kind: 'su', amount: 430, dueDay: 22, start: M(-30) }),
    P({ name: 'Doğalgaz', kind: 'dogalgaz', amount: 1400, dueDay: 25, start: M(-30) }),
    P({ name: 'Ev interneti', kind: 'internet', amount: 549, dueDay: 14, start: M(-30), autopay: true }),
    P({ name: 'Kasko', kind: 'sigorta', amount: 14200, dueDay: 15, freq: 12, start: M(-7) }),
  ];
  s.plans = plans;
  const tx = [];
  const add = (type, amount, category, date, note, planId, period) => tx.push({ id: uid(), type, amount: Math.round(amount), category, date, note, planId, period, createdAt: Date.now() });
  for (let k = -5; k <= 0; k++) {
    const m = M(k);
    for (const p of plans) {
      const o = occBase(p, m);
      if (!o || o.due >= t0) continue;
      if (p.name === 'Su' && k === -1) continue; // örnek gecikmiş fatura
      if (p.name === 'İhtiyaç kredisi' && k === 0) continue;
      const amt = p.variable ? p.amount * (0.75 + r() * 0.5) : p.amount;
      add(p.dir, amt, p.category, o.due, planTitle(p, o.index), p.id, m);
    }
    const [y, mm] = m.split('-').map(Number);
    for (let d = 1; d <= daysIn(y, mm); d++) {
      const date = `${m}-${pad(d)}`;
      if (date > t0) break;
      if (r() < 0.32) add('expense', 250 + r() * 1600, 'Market', date, r() < 0.5 ? 'Haftalık alışveriş' : '');
      if (r() < 0.22) add('expense', 120 + r() * 700, 'Yeme-içme', date, '');
      if (r() < 0.18) add('expense', 60 + r() * 500, 'Ulaşım', date, r() < 0.4 ? 'Akaryakıt' : '');
      if (r() < 0.05) add('expense', 300 + r() * 1500, 'Eğlence', date, '');
      if (r() < 0.04) add('expense', 600 + r() * 2500, 'Giyim', date, '');
      if (r() < 0.025) add('expense', 200 + r() * 1200, 'Sağlık', date, 'Eczane');
    }
    if (k === -2) add('income', 7500, 'Ek gelir', `${m}-16`, 'Serbest iş');
  }
  s.transactions = tx;
  const D = n => ymd(addDays(new Date(), n));
  s.debts = [
    { id: uid(), person: 'Ahmet', dir: 'lent', amount: 2500, date: D(-20), due: D(10), note: 'Araba tamiri için', payments: [{ id: uid(), amount: 1000, date: D(-5) }], createdAt: Date.now() },
    { id: uid(), person: 'Ayşe Hanım', dir: 'borrowed', amount: 1500, date: D(-40), due: D(-2), note: '', payments: [], createdAt: Date.now() },
  ];
  s.reminders = [
    { id: uid(), title: 'Su ve elektrik sayacını oku', date: ymd(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)), time: '10:00', repeat: 'monthly', day: 1, done: false, note: '', createdAt: Date.now() },
    { id: uid(), title: 'Araç muayenesi randevusu al', date: D(12), time: '11:00', repeat: 'none', day: +D(12).slice(8), done: false, note: '', createdAt: Date.now() },
  ];
  s.demo = true;
}

/* ================= ödeme planı hesapları ================= */
const planTitle = (p, i) => p.name + (p.count ? ` (${i}/${p.count})` : '');
function occIndex(p, m) {
  const d = monthDiff(p.start, m);
  const f = +p.freq || 1;
  if (d < 0 || d % f) return 0;
  const i = d / f + 1;
  if (p.count && i > p.count) return 0;
  return i;
}
function occBase(p, m) {
  const i = occIndex(p, m);
  if (!i) return null;
  const [y, mm] = m.split('-').map(Number);
  return { index: i, due: `${m}-${pad(Math.min(+p.dueDay || 1, daysIn(y, mm)))}` };
}
let txIdx = new Map();
function rebuildIdx() {
  txIdx = new Map();
  for (const t of state.transactions) if (t.planId && t.period) txIdx.set(t.planId + '|' + t.period, t);
}
function occ(p, m) {
  const b = occBase(p, m);
  if (!b) return null;
  const key = p.id + '|' + m;
  const ov = state.overrides[key] || {};
  const tx = txIdx.get(key);
  const t0 = today();
  let status;
  if (tx) status = 'paid';
  else if (p.paidUntil && m <= p.paidUntil) status = 'prepaid';
  else if (ov.skip) status = 'skipped';
  else if (b.due < t0) status = 'overdue';
  else if (dayDiff(t0, b.due) <= state.settings.remindDays) status = 'soon';
  else status = 'upcoming';
  const native = ov.amount ?? +p.amount, fc = p.cur && p.cur !== baseCur() ? p.cur : null;
  const amount = tx ? tx.amount : fc ? Math.round(native * (rateNow(fc, p.xr) || 1) * 100) / 100 : native;
  return { plan: p, month: m, index: b.index, due: b.due, key, tx, status, amount, estimated: !tx && p.variable && ov.amount == null,
    cur: fc, orig: fc ? (tx?.cur === fc ? tx.orig : native) : null };
}
const planById = id => state.plans.find(p => p.id === id);
function occByKey(key) {
  const [id, m] = key.split('|');
  const p = planById(id);
  return p ? occ(p, m) : null;
}
const occsInMonth = m => state.plans.map(p => occ(p, m)).filter(Boolean).sort((a, b) => a.due.localeCompare(b.due) || a.plan.name.localeCompare(b.plan.name, 'tr'));
function overdueBefore(m, back = 36) {
  const out = [];
  for (let k = 1; k <= back; k++) for (const o of occsInMonth(addMonths(m, -k))) if (o.status === 'overdue') out.push(o);
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
const isOpen = o => o.status === 'overdue' || o.status === 'soon' || o.status === 'upcoming';
const isDone = o => o.status === 'paid' || o.status === 'prepaid';
function planStats(p) {
  let paid = 0, paidAmt = 0, remaining = 0, remAmt = 0, next = null;
  if (p.count) {
    for (let i = 1; i <= p.count; i++) {
      const o = occ(p, addMonths(p.start, (i - 1) * (+p.freq || 1)));
      if (!o) continue;
      if (isDone(o)) { paid++; paidAmt += o.amount; }
      else if (o.status !== 'skipped') { remaining++; remAmt += o.amount; if (!next) next = o; }
    }
  } else {
    const cm = thisMonth();
    for (let k = -36; k <= 24 && !next; k++) {
      const o = occ(p, addMonths(cm, k));
      if (o && isOpen(o)) next = o;
    }
  }
  return { paid, paidAmt, remaining, remAmt, next };
}

/* ================= borçlar ve hatırlatıcılar ================= */
// Borç: { id, person, dir: 'lent' (bana borçlu) | 'borrowed' (ben borçluyum), amount, date, due, note, payments: [{ id, amount, date }] }
// Borçlar gelir/gider toplamlarına girmez; ayrı takip edilir.
const debtPaid = d => (d.payments || []).reduce((s, p) => s + p.amount, 0);
const debtLeft = d => Math.max(0, Math.round((d.amount - debtPaid(d)) * 100) / 100);
const debtById = id => state.debts.find(d => d.id === id);
// Döviz/altın borçlarında tutar ve geri ödemeler o birimde tutulur; toplamlara güncel kurla girer
const dCur = d => (d.cur && d.cur !== baseCur() ? d.cur : null);
const dRate = d => (dCur(d) ? rateNow(d.cur, d.xr) || 0 : 1);
const debtLeftB = d => debtLeft(d) * dRate(d);
function dMoney(d, n, full) {
  if (!dCur(d)) return money(n);
  if (masked(false)) return MASK();
  const r = dRate(d);
  return full && r ? `${fmtCur(n, d.cur)} (≈ ${money(Math.round(n * r))})` : fmtCur(n, d.cur);
}
function debtStatus(d) {
  if (debtLeft(d) <= 0) return 'paid';
  if (!d.due) return 'upcoming';
  if (d.due < today()) return 'overdue';
  return dayDiff(today(), d.due) <= state.settings.remindDays ? 'soon' : 'upcoming';
}
const DEBT_STATUS = { paid: 'Kapandı', overdue: 'Vadesi geçti', soon: 'Vadesi yaklaşıyor', upcoming: 'Devam ediyor' };
// Hatırlatıcı: { id, title, date, time: 'SS:DD', repeat: none|daily|weekly|monthly|yearly, day, done, note }
const REPEATS = { none: 'Tekrar yok', daily: 'Her gün', weekly: 'Her hafta', monthly: 'Her ay', yearly: 'Her yıl' };
const remById = id => state.reminders.find(r => r.id === id);
function nextRepeatDate(date, repeat, day) {
  const d = parseD(date);
  if (repeat === 'daily') return ymd(addDays(d, 1));
  if (repeat === 'weekly') return ymd(addDays(d, 7));
  if (repeat === 'monthly') { const y = d.getFullYear(), m = d.getMonth() + 1; return ymd(new Date(y, m, Math.min(day || d.getDate(), daysIn(y, m + 1)))); }
  if (repeat === 'yearly') return ymd(new Date(d.getFullYear() + 1, d.getMonth(), Math.min(day || d.getDate(), daysIn(d.getFullYear() + 1, d.getMonth() + 1))));
  return null;
}
const remAt = (date, time) => { const x = parseD(date); const [h, m] = String(time || '09:00').split(':').map(Number); x.setHours(h || 0, m || 0, 0, 0); return x; };
function remStatus(r) {
  if (r.done) return 'paid';
  const at = remAt(r.date, r.time), now = new Date();
  if (at < now) return 'overdue';
  return dayDiff(today(), r.date) <= state.settings.remindDays ? 'soon' : 'upcoming';
}
const REM_STATUS = { paid: 'Tamamlandı', overdue: 'Zamanı geçti', soon: 'Yaklaşıyor', upcoming: 'Bekliyor' };
function remWhenText(r) {
  const d = dayDiff(today(), r.date);
  const day = d === 0 ? 'Bugün' : d === 1 ? 'Yarın' : d === -1 ? 'Dün' : dateLabel(r.date, parseD(r.date).getFullYear() !== new Date().getFullYear());
  return `${day} ${r.time}${r.repeat !== 'none' ? ' · ' + REPEATS[r.repeat] : ''}`;
}
// Tamamlanan tekrarlı hatırlatıcı bir sonraki tarihe geçer
function completeReminder(r) {
  if (r.repeat === 'none') { r.done = true; return; }
  let n = nextRepeatDate(r.date, r.repeat, r.day);
  while (n && remAt(n, r.time) < new Date()) n = nextRepeatDate(n, r.repeat, r.day);
  r.date = n;
}
// Bildirimlerde kullanılan 32 bitlik sabit kimlik
const hashId = str => { let h = 0; for (const c of str) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return 1e9 + (Math.abs(h) % 1e9); };

/* ================= hatırlatma bildirimleri ================= */
// Her kayıttan sonra önümüzdeki 60 günün bildirimleri baştan kurulur. Aynı güne düşen ödemeler tek
// bildirimde toplanır (iOS en fazla 64 bekleyen bildirime izin verir).
let remindTimer;
function scheduleReminders() {
  if (!Notif) return;
  clearTimeout(remindTimer);
  remindTimer = setTimeout(() => syncReminders().catch(() => {}), 800);
}
async function syncReminders() {
  const pending = await Notif.getPending();
  if (pending.notifications.length) await Notif.cancel({ notifications: pending.notifications.map(n => ({ id: n.id })) });
  if (!state.settings.notify) return;
  const perm = await Notif.checkPermissions();
  if (perm.display !== 'granted') return;
  rebuildIdx();
  const hour = +state.settings.notifyHour || 9, lead = +state.settings.remindDays || 0;
  const now = new Date(), horizon = ymd(addDays(now, 60)), cm = thisMonth();
  const days = new Map(); // tarih -> { due: [], soon: [] }
  const bucket = d => { if (!days.has(d)) days.set(d, { due: [], soon: [] }); return days.get(d); };
  for (let k = 0; k <= 2; k++) for (const o of occsInMonth(addMonths(cm, k))) {
    if (o.plan.dir !== 'expense' || !isOpen(o) || o.due > horizon) continue;
    bucket(o.due).due.push(o);
    if (lead > 0) bucket(ymd(addDays(parseD(o.due), -lead))).soon.push(o);
  }
  const list = (arr) => arr.map(o => `${planName(o.plan)} ${o.estimated ? '≈' : ''}${money(o.amount, { inc: o.plan.dir === 'income' })}`).join(', ');
  const at = d => { const x = parseD(d); x.setHours(hour, 0, 0, 0); return x; };
  const out = [];
  for (const [d, v] of [...days].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (at(d) <= now) continue;
    const lines = [];
    if (v.due.length) lines.push(`Bugün son gün: ${list(v.due)}`);
    if (v.soon.length) lines.push(`${lead} gün sonra: ${list(v.soon)}`);
    const n = v.due.length + v.soon.length;
    out.push({
      id: +d.replace(/-/g, ''), schedule: { at: at(d), allowWhileIdle: true },
      title: I18N.t(v.due.length ? (v.due.length > 1 ? `${v.due.length} ödemenin son günü` : `${v.due[0].plan.name} için son gün`) : `Yaklaşan ${n > 1 ? n + ' ödeme' : 'ödeme'}`),
      body: I18N.t(lines.join('\n')), smallIcon: 'ic_stat_kasa', extra: { tab: 'odemeler' },
    });
    if (out.length >= 36) break;
  }
  const late = overdueBefore(addMonths(cm, 1)).filter(o => o.plan.dir === 'expense');
  if (late.length) {
    const t = new Date(now); t.setHours(hour, 0, 0, 0); if (t <= now) t.setDate(t.getDate() + 1);
    out.push({ id: 1, schedule: { at: t, allowWhileIdle: true }, title: I18N.t(`${late.length} gecikmiş ödemen var`), body: I18N.t(list(late.slice(0, 4))), smallIcon: 'ic_stat_kasa', extra: { tab: 'odemeler' } });
  }
  // Serbest hatırlatıcılar (kendi saatinde) ve borç vadeleri
  for (const r of state.reminders.filter(x => !x.done)) {
    let d = r.date;
    for (let i = 0; d && i < 8 && d <= horizon; i++, d = nextRepeatDate(d, r.repeat, r.day)) {
      const when = remAt(d, r.time);
      if (when <= now) continue;
      out.push({ id: hashId(r.id + d), schedule: { at: when, allowWhileIdle: true }, title: r.title, body: r.note || 'Hatırlatıcı', smallIcon: 'ic_stat_kasa', extra: { tab: 'odemeler' } });
    }
  }
  for (const db of state.debts.filter(x => debtLeft(x) > 0 && x.due && x.due <= horizon)) {
    if (at(db.due) <= now) continue;
    out.push({ id: hashId('debt' + db.id + db.due), schedule: { at: at(db.due), allowWhileIdle: true }, title: db.dir === 'lent' ? `${db.person} bugün ödemeli` : `${db.person} borcunun vadesi bugün`, body: `Kalan ${dMoney(db, debtLeft(db))}`, smallIcon: 'ic_stat_kasa', extra: { tab: 'borclar' } });
  }
  out.sort((a, b) => a.schedule.at - b.schedule.at);
  if (out.length) await Notif.schedule({ notifications: out.slice(0, 62).map(n => ({ ...n, title: I18N.t(n.title), body: I18N.t(n.body) })) });
}
async function enableReminders() {
  if (!Notif) return false;
  let perm = await Notif.checkPermissions();
  if (perm.display !== 'granted') perm = await Notif.requestPermissions();
  return perm.display === 'granted';
}

/* ================= arayüz durumu ================= */
const ui = {
  tab: 'ozet', period: 'month', anchor: today(), type: 'all', cat: 'all', showTable: false,
  payMonth: thisMonth(), payView: 'list', payYear: new Date().getFullYear(), yearMode: (() => { try { return localStorage.getItem('moneta.yearMode') || 'month'; } catch { return 'month'; } })(),
  txScope: 'month', txMonth: thisMonth(), txType: 'all', txCat: 'all', txQ: '', debtView: 'open',
  user: null, sync: null,
};

/* ================= dönem hesapları ================= */
function periodRange(period, anchor) {
  const d = parseD(anchor);
  if (period === 'day') return { start: anchor, end: anchor, label: `${dateLabel(anchor)}, ${WDAYS[d.getDay()]}`, short: dateShort(anchor) };
  if (period === 'week') {
    const s = weekStart(d), e = addDays(s, 6);
    const lbl = s.getMonth() === e.getMonth() ? `${s.getDate()}–${e.getDate()} ${MONTHS[e.getMonth()]} ${e.getFullYear()}` : `${dateShort(ymd(s))} – ${dateShort(ymd(e))} ${e.getFullYear()}`;
    return { start: ymd(s), end: ymd(e), label: lbl, short: dateShort(ymd(s)) };
  }
  if (period === 'year') return { start: `${d.getFullYear()}-01-01`, end: `${d.getFullYear()}-12-31`, label: String(d.getFullYear()), short: String(d.getFullYear()) };
  const m = ymOf(d);
  return { start: `${m}-01`, end: `${m}-${pad(daysIn(d.getFullYear(), d.getMonth() + 1))}`, label: monthLabel(m), short: monShort(m) };
}
function shiftAnchor(period, anchor, n) {
  const d = parseD(anchor);
  if (period === 'day') return ymd(addDays(d, n));
  if (period === 'week') return ymd(addDays(d, 7 * n));
  if (period === 'year') return `${d.getFullYear() + n}-01-01`;
  return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1));
}
const TREND_N = { day: 14, week: 12, month: 12, year: 5 };
const TREND_TITLE = { day: 'Son 14 gün', week: 'Son 12 hafta', month: 'Son 12 ay', year: 'Son 5 yıl' };
function sumRange(list, s, e) {
  let inc = 0, exp = 0, n = 0;
  for (const t of list) if (t.date >= s && t.date <= e) { n++; if (t.type === 'income') inc += t.amount; else exp += t.amount; }
  return { inc, exp, n };
}
function filteredTx() {
  return state.transactions.filter(t => (ui.type === 'all' || t.type === ui.type) && (ui.cat === 'all' || t.category === ui.cat));
}
function allCategories(type) {
  if (type === 'income') return state.categories.income;
  if (type === 'expense') return state.categories.expense;
  return [...new Set([...state.categories.expense, ...state.categories.income])];
}

/* ================= ortak parçalar ================= */
function segHtml(act, options, current, extra = '') {
  return `<div class="seg ${extra}" role="group">${Object.entries(options).map(([v, l]) =>
    `<button type="button" class="${String(v) === String(current) ? 'on' : ''}" aria-pressed="${String(v) === String(current)}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
}
function navHtml(act, label, opts = {}) {
  return `<div class="period-nav">
    <button type="button" class="icon-btn" data-act="${act}" data-v="-1" aria-label="Önceki">${ICON.left}</button>
    <strong>${esc(label)}</strong>
    <button type="button" class="icon-btn" data-act="${act}" data-v="1" aria-label="Sonraki" ${opts.nextDisabled ? 'disabled' : ''}>${ICON.right}</button>
  </div>`;
}
function catSelect(id, type, current) {
  return `<select id="${id}" class="auto" data-change="${id}" aria-label="Kategori">
    <option value="all">Tüm kategoriler</option>
    ${allCategories(type).map(c => `<option ${c === current ? 'selected' : ''}>${esc(c)}</option>`).join('')}
  </select>`;
}
function dueText(o) {
  if (o.status === 'paid') return `${o.plan.dir === 'income' ? 'Alındı' : 'Ödendi'} · ${dateShort(o.tx.date)}`;
  if (o.status === 'prepaid') return `Son gün ${dateShort(o.due)}`;
  if (o.status === 'skipped') return `${dateShort(o.due)} · bu dönem atlandı`;
  const d = dayDiff(today(), o.due);
  if (d === 0) return `Bugün son gün`;
  if (d < 0) return `${dateShort(o.due)} · ${-d} gün gecikti`;
  return `${dateShort(o.due)} · ${d} gün kaldı`;
}
function occRow(o, opts = {}) {
  const p = o.plan;
  const bits = [dueText(o)];
  if (opts.showMonth) bits.unshift(monthLabel(o.month));
  if (p.count) bits.push(`Taksit ${o.index}/${p.count}`);
  if (p.autopay && !isDone(o)) bits.push('Talimatlı');
  const action = isDone(o)
    ? `<span class="pay-done" title="${statusLabel(o.status, p.dir)}">${ICON.check}</span>`
    : o.status === 'skipped'
      ? `<span class="pay-done"></span>`
      : `<button type="button" class="btn sm pay-btn ${o.status === 'overdue' ? 'primary' : ''}" data-act="quickpay" data-key="${o.key}">${p.dir === 'income' ? 'Alındı' : 'Öde'}</button>`;
  return `<li class="row">
    <button type="button" class="row-main" data-act="occ" data-key="${o.key}">
      <span class="mono ${p.dir === 'income' ? 'income' : ''}">${esc(initials(p.name))}</span>
      <span class="row-text"><b data-noi18n>${esc(planName(p))}</b><small>${esc(bits.join(' · '))}</small></span>
      <span class="row-amt"><b class="${o.estimated ? 'est' : ''}">${o.estimated ? '≈ ' : ''}${money(o.amount, { inc: p.dir === 'income' })}</b>${o.cur && !masked(p.dir === 'income') ? `<small class="fx-orig" data-noi18n>${fmtCur(o.orig, o.cur)}</small>` : ''}
        <span class="pill ${o.status}">${statusLabel(o.status, p.dir)}</span></span>
    </button>${action}</li>`;
}

/* ================= ÖZET ================= */
/* ---- gecikme uyarısı ---- */
function lateSummary() {
  const t0 = today(), cm = thisMonth();
  const pays = [...overdueBefore(cm), ...occsInMonth(cm).filter(o => isOpen(o) && o.status === 'overdue')];
  const debts = state.debts.filter(d => debtStatus(d) === 'overdue');
  const rems = state.reminders.filter(r => !r.done && remStatus(r) === 'overdue');
  const amt = pays.filter(o => o.plan.dir === 'expense').reduce((s, o) => s + o.amount, 0) + debts.filter(d => d.dir === 'borrowed').reduce((s, d) => s + debtLeftB(d), 0);
  return { n: pays.length + debts.length + rems.length, pays, debts, rems, amt, t0 };
}
function lateAlertHtml(tab = 'odemeler') {
  const L = lateSummary();
  if (!L.n) return '';
  const parts = [];
  if (L.pays.length) parts.push(`${L.pays.length} ödeme`);
  if (L.debts.length) parts.push(`${L.debts.length} borç`);
  if (L.rems.length) parts.push(`${L.rems.length} hatırlatıcı`);
  const names = [...new Set(L.pays.map(o => planName(o.plan)))].slice(0, 3).join(', ');
  return `<button type="button" class="alert-late" data-act="tab" data-tab="${tab}"><span class="bang" aria-hidden="true">!</span>
    <span><b>Gecikme var: ${parts.join(', ')}</b><small>${names ? esc(names) + ' · ' : ''}${L.amt ? 'toplam ' + money(L.amt) : 'hemen kontrol et'}</small></span><i aria-hidden="true">›</i></button>`;
}
/* ---- sade ana ekran ---- */
function dayWord(d) {
  const n = dayDiff(d, today());
  return n === 0 ? 'bugün' : n === 1 ? 'dün' : n === -1 ? 'yarın' : dateShort(d);
}
function renderAna() {
  const el = $('#view-ana');
  const cm = thisMonth(), r = periodRange('month', today());
  const cur = sumRange(state.transactions, r.start, r.end), net = cur.inc - cur.exp;
  const recent = state.transactions.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 6);
  const openDebts = state.debts.filter(d => debtLeft(d) > 0);
  const lent = openDebts.filter(d => d.dir === 'lent').reduce((s, d) => s + debtLeftB(d), 0);
  const borrowed = openDebts.filter(d => d.dir === 'borrowed').reduce((s, d) => s + debtLeftB(d), 0);
  const instTotal = installmentDebts().reduce((s, x) => s + x.st.remAmt, 0);
  const [y, m] = cm.split('-').map(Number);
  // Bu ay henüz kayıt yoksa "kalan ₺0" yerine bu ay (gecikenler dahil) ödenecek tutar gösterilir
  const dueOpen = [...overdueBefore(cm), ...occsInMonth(cm).filter(isOpen)].filter(o => o.plan.dir === 'expense');
  const dueSum = dueOpen.reduce((s2, o) => s2 + o.amount, 0);
  const hero = cur.n || !dueOpen.length
    ? `<div class="card hero ${net < 0 ? 'neg' : ''}">
      <div class="eyebrow">${MONTHS[m - 1]} ${y} · kalan</div>
      <div class="hero-val">${money(net, { sign: true, inc: true })}</div>
      <div class="hero-sub"><span><i class="dot inc"></i>Gelir <b>${money(cur.inc, { inc: true })}</b></span><span><i class="dot exp"></i>Gider <b>${money(cur.exp)}</b></span></div>
    </div>`
    : `<div class="card hero due">
      <div class="eyebrow">${MONTHS[m - 1]} ${y} · ödenecek</div>
      <div class="hero-val">${money(dueSum)}</div>
      <div class="hero-sub"><span>${dueOpen.length} ödeme bekliyor · gelir ve giderlerini ekledikçe kalan tutar burada hesaplanır</span></div>
    </div>`;
  el.innerHTML = `${lateAlertHtml()}${hero}${fxStripHtml()}
    <div class="big-add">
      <button type="button" class="big-btn inc" data-act="addType" data-type="income"><span>+</span>Gelir ekle</button>
      <button type="button" class="big-btn exp" data-act="addType" data-type="expense"><span>−</span>Gider ekle</button>
    </div>
    <div class="quick-row">
      <button type="button" class="say-hint" data-act="quick" data-listen="1">${ICON.mic}<span>ya da söyle: <i>“markete 450 lira harcadım”</i></span></button>
      <button type="button" class="say-hint scan-btn" data-act="scan">${ICON.camera}<span>Fiş / fatura</span></button>
    </div>
    ${startCardHtml()}
    ${budgetHtml(true)}
    <div class="card">
      <div class="list-head"><h2>Yaklaşan ödemeler</h2><button type="button" class="linkbtn" data-act="tab" data-tab="odemeler">Tümü ›</button></div>
      ${payAttentionHtml(4)}${extraAttentionHtml(2, 3)}
    </div>
    <div class="card">
      <div class="list-head"><h2>Son kayıtlar</h2><button type="button" class="linkbtn" data-act="tab" data-tab="kayitlar">Tümü ›</button></div>
      ${recent.length ? `<ul class="list">${recent.map(t => txRow(t, dayWord(t.date))).join('')}</ul><p class="muted small swipe-tip">İpucu: bir kaydı sola kaydırarak düzenleyebilir ya da silebilirsin.</p>`
        : '<div class="empty"><b>Henüz kayıt yok</b>Yukarıdaki düğmelerle ilk gelirini ya da giderini ekle.</div>'}
    </div>
    <div class="more-links">
      <button type="button" class="more-link" data-act="tab" data-tab="borclar"><span>Borçlar</span><small>${openDebts.length || instTotal ? `${lent ? `Alacağın ${money(lent)} · ` : ''}Toplam borcun ${money(borrowed + instTotal)}` : 'Kime borç verdin, kimden aldın'}</small><b>›</b></button>
      <button type="button" class="more-link" data-act="tab" data-tab="ozet"><span>Grafikler ve ayrıntılı özet</span><small>Kategoriler, son 12 ay, gelecek tahmini</small><b>›</b></button>
    </div>`;
}
function renderOzet() {
  const el = $('#view-ozet');
  const r = periodRange(ui.period, ui.anchor);
  const pr = periodRange(ui.period, shiftAnchor(ui.period, ui.anchor, -1));
  const list = filteredTx();
  const cur = sumRange(list, r.start, r.end), prev = sumRange(list, pr.start, pr.end);
  const net = cur.inc - cur.exp;
  const rate = cur.inc > 0 ? net / cur.inc : null;
  const delta = (a, b) => {
    if (!b) return '';
    const p = Math.round((a - b) / b * 100);
    return `${p > 0 ? '▲' : p < 0 ? '▼' : '='} %${Math.abs(p)} önceki döneme göre`;
  };
  const days = dayDiff(r.start, r.end) + 1;
  const avgTxt = ui.period === 'year' ? `aylık ort. ${money(Math.round(cur.exp / 12))}` : ui.period === 'day' ? `${cur.n} kayıt` : `günlük ort. ${money(Math.round(cur.exp / days))}`;
  let hint = '';
  if (!cur.n) hint = 'Bu dönemde kayıt yok. Sağ alttaki “+” ile ya da “Yeni kayıt” düğmesiyle ilk kaydını ekle.';
  else if (ui.type === 'all' && cur.inc === 0 && cur.exp > 0) hint = 'Bu dönemde yalnızca gider kaydı var. Dengeyi görmek için gelirini de ekle.';

  el.innerHTML = `
  <div class="page-title">
    <div><div class="eyebrow">Genel durum</div><h1>Paranın nereye gittiğini gör.</h1>
      <p>Gelir ve giderlerini günlük, haftalık, aylık ya da yıllık izle.</p></div>
  </div>
  ${fxStripHtml()}
  <div class="card">
    <div class="toolbar">
      ${segHtml('period', { day: 'Günlük', week: 'Haftalık', month: 'Aylık', year: 'Yıllık' }, ui.period)}
      ${segHtml('type', { all: 'Hepsi', income: 'Gelir', expense: 'Gider' }, ui.type)}
      ${catSelect('f-cat', ui.type, ui.cat)}
      <span class="spacer"></span>
      ${navHtml('shift', r.label)}
    </div>
    <div class="kpis">
      <div class="kpi"><div class="eyebrow"><i class="dot inc"></i>Gelir</div><div class="kpi-val">${money(cur.inc, { inc: true })}</div><small>${masked(true) ? 'Gizli' : delta(cur.inc, prev.inc) || 'Seçili dönem'}</small></div>
      <div class="kpi"><div class="eyebrow"><i class="dot exp"></i>Gider</div><div class="kpi-val">${money(cur.exp)}</div><small>${delta(cur.exp, prev.exp) || avgTxt}</small></div>
      <div class="kpi ${net < 0 ? 'neg' : net > 0 ? 'pos' : ''}"><div class="eyebrow">Fark</div><div class="kpi-val">${money(net, { sign: true, inc: true })}</div><small>Gelir eksi gider</small></div>
      <div class="kpi"><div class="eyebrow">Birikim oranı</div><div class="kpi-val">${rate == null ? '–' : masked(true) ? '%**' : '%' + trNum(rate * 100, 0)}</div><small>Farkın gelire oranı</small></div>
    </div>
    ${hint ? `<div class="hint">${hint}</div>` : ''}
  </div>

  <div class="grid2">
    <div class="card">
      <div class="card-head">
        <div><h2>${TREND_TITLE[ui.period]}: gelir ve gider</h2><p>Son dönem seçili dönemdir. Çubuğun üzerine gel ya da dokun.</p></div>
        <div class="legend">
          ${ui.type !== 'expense' ? '<span><i class="dot inc"></i>Gelir</span>' : ''}
          ${ui.type !== 'income' ? '<span><i class="dot exp"></i>Gider</span>' : ''}
          ${ui.type === 'all' ? '<span><i class="dot net"></i>Fark</span>' : ''}
          <button type="button" class="btn ghost sm" data-act="toggleTable">${ui.showTable ? 'Grafik' : 'Tablo'}</button>
        </div>
      </div>
      <div id="trend" class="chart"></div>
    </div>
    <div class="card">
      <div class="card-head"><div><h2>Yaklaşanlar</h2><p>Önümüzdeki 14 gün: ödemeler, hatırlatıcılar ve borç vadeleri</p></div>
        <button type="button" class="btn ghost sm" data-act="tab" data-tab="odemeler">Tümü</button></div>
      ${attentionHtml()}
    </div>
  </div>

  <div class="grid2">
    <div class="card">
      <div class="card-head"><div><h2>${ui.type === 'income' ? 'Gelir kaynakları' : 'Paranın gittiği yerler'}</h2><p>${esc(r.label)} · kategoriye dokunarak filtrele</p></div>
        ${ui.cat !== 'all' ? `<button type="button" class="btn ghost sm" data-act="clearCat">Filtreyi kaldır</button>` : ''}</div>
      ${categoryHtml(r)}
    </div>
    ${budgetHtml(false)}
    <div class="card">
      <div class="card-head"><div><h2>Nakit akışı</h2><p>Gelirler, taksitler, faturalar ve ortalama harcamana göre önümüzdeki aylar</p></div></div>
      ${forecastHtml()}
    </div>
  </div>`;
  drawTrend();
}

function trendBuckets() {
  const n = TREND_N[ui.period], list = filteredTx(), out = [];
  for (let k = n - 1; k >= 0; k--) {
    const r = periodRange(ui.period, shiftAnchor(ui.period, ui.anchor, -k));
    const s = sumRange(list, r.start, r.end);
    out.push({ label: r.short, full: r.label, inc: s.inc, exp: s.exp, sel: k === 0 });
  }
  return out;
}
function niceStep(range, ticks = 4) {
  const raw = range / ticks, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}
function barPath(x, y0, y1, w) {
  const h = Math.abs(y0 - y1);
  if (h < 0.5) return '';
  const r = Math.min(4, w / 2, h);
  if (y1 < y0) return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
  return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`;
}
function drawTrend() {
  const el = $('#trend');
  if (!el) return;
  const B = trendBuckets(), mode = ui.type;
  const showInc = mode !== 'expense', showExp = mode !== 'income', showNet = mode === 'all';
  if (ui.showTable) {
    el.innerHTML = `<div class="scroll-x"><table class="tbl"><thead><tr><th>Dönem</th>${showInc ? '<th>Gelir</th>' : ''}${showExp ? '<th>Gider</th>' : ''}${showNet ? '<th>Fark</th>' : ''}</tr></thead><tbody>
      ${B.slice().reverse().map(b => `<tr><td>${esc(b.full)}</td>${showInc ? `<td>${money(b.inc, { inc: true })}</td>` : ''}${showExp ? `<td>${money(b.exp)}</td>` : ''}${showNet ? `<td class="${b.inc - b.exp < 0 ? 'neg' : ''}">${money(b.inc - b.exp, { sign: true, inc: true })}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>`;
    return;
  }
  if (!B.some(b => b.inc || b.exp)) { el.innerHTML = '<div class="empty-chart">Bu aralıkta gösterilecek kayıt yok.</div>'; return; }
  const W = Math.max(300, el.clientWidth || 600), H = W < 480 ? 230 : 270;
  const m = { t: 14, r: 6, b: 28, l: 58 };
  const vals = [0];
  B.forEach(b => { if (showInc) vals.push(b.inc); if (showExp) vals.push(b.exp); if (showNet) vals.push(b.inc - b.exp); });
  let max = Math.max(...vals), min = Math.min(...vals);
  if (max === min) max = min + 1;
  const step = niceStep(max - min);
  const yMax = Math.ceil(max / step) * step, yMin = Math.floor(min / step) * step;
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const y = v => m.t + ih * (1 - (v - yMin) / (yMax - yMin));
  const gw = iw / B.length, nb = (showInc ? 1 : 0) + (showExp ? 1 : 0);
  const bw = Math.max(3, Math.min(22, (gw * 0.72 - 2 * (nb - 1)) / nb));
  const y0 = y(0);
  let svg = '';
  for (let v = yMin; v <= yMax + step / 2; v += step) {
    const yy = y(v).toFixed(1);
    svg += `<line class="${Math.abs(v) < step / 2 ? 'zero' : 'grid'}" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
    svg += `<text x="${m.l - 8}" y="${+yy + 4}" text-anchor="end">${compact(v, showInc || showNet)}</text>`;
  }
  const every = Math.ceil(36 / gw);
  B.forEach((b, i) => {
    const gx = m.l + gw * i, cx = gx + gw / 2;
    let x = cx - (nb * bw + (nb - 1) * 2) / 2;
    svg += `<rect class="hit" data-i="${i}" x="${gx}" y="${m.t}" width="${gw}" height="${ih}"/><rect class="hover-band" data-band="${i}" x="${gx + 1}" y="${m.t}" width="${gw - 2}" height="${ih}" rx="6" pointer-events="none"/>`;
    if (showInc) { svg += `<path class="b-inc" pointer-events="none" d="${barPath(x, y0, y(b.inc), bw)}"/>`; x += bw + 2; }
    if (showExp) svg += `<path class="b-exp" pointer-events="none" d="${barPath(x, y0, y(b.exp), bw)}"/>`;
    if ((B.length - 1 - i) % every === 0) svg += `<text class="${b.sel ? 'sel' : ''}" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(b.label)}</text>`;
  });
  if (showNet) {
    const pts = B.map((b, i) => [m.l + gw * i + gw / 2, y(b.inc - b.exp)]);
    svg += `<polyline class="net" pointer-events="none" points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    svg += pts.map(p => `<circle class="net-dot" pointer-events="none" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/>`).join('');
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${TREND_TITLE[ui.period]} gelir ve gider grafiği">${svg}</svg><div class="tip" hidden></div>`;
  const tip = $('.tip', el);
  const show = e => {
    const r = e.target.closest('.hit');
    if (!r) return;
    const i = +r.dataset.i, b = B[i];
    $$('.hover-band', el).forEach(h => h.classList.toggle('on', +h.dataset.band === i));
    tip.innerHTML = `<b>${esc(b.full)}</b>${showInc ? `<div><span><i class="dot inc"></i>Gelir</span><span>${money(b.inc, { inc: true })}</span></div>` : ''}${showExp ? `<div><span><i class="dot exp"></i>Gider</span><span>${money(b.exp)}</span></div>` : ''}${showNet ? `<div><span><i class="dot net"></i>Fark</span><span>${money(b.inc - b.exp, { sign: true, inc: true })}</span></div>` : ''}`;
    tip.hidden = false;
    const scale = el.clientWidth / W;
    const cx = (m.l + gw * i + gw / 2) * scale;
    const half = tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(cx, half), el.clientWidth - half) + 'px';
    tip.style.top = (m.t * scale + 4) + 'px';
  };
  const svgEl = $('svg', el);
  svgEl.addEventListener('pointermove', show);
  svgEl.addEventListener('pointerdown', show);
  svgEl.addEventListener('pointerleave', () => { tip.hidden = true; $$('.hover-band', el).forEach(h => h.classList.remove('on')); });
}
function attentionHtml() {
  return payAttentionHtml() + extraAttentionHtml();
}
// Önümüzdeki 14 gündeki hatırlatıcılar ve vadesi gelen borçlar
function extraAttentionHtml(max = 4, days = 14) {
  const lim = ymd(addDays(new Date(), days));
  const rems = state.reminders.filter(r => !r.done && r.date <= lim).sort((a, b) => remAt(a.date, a.time) - remAt(b.date, b.time));
  const debts = state.debts.filter(d => debtLeft(d) > 0 && d.due && d.due <= lim).sort((a, b) => a.due.localeCompare(b.due));
  if (!rems.length && !debts.length) return '';
  return `${rems.length ? `<div class="list-head"><h2 style="font-size:14px">Hatırlatıcılar</h2><span>${rems.length}</span></div><ul class="list">${rems.slice(0, max).map(remRow).join('')}</ul>` : ''}
    ${debts.length ? `<div class="list-head"><h2 style="font-size:14px">Vadesi gelen borçlar</h2><span>${debts.length}</span></div><ul class="list">${debts.slice(0, max).map(debtRow).join('')}</ul>` : ''}`;
}
function payAttentionHtml(max = 7) {
  const t0 = today(), lim = ymd(addDays(new Date(), 14)), cm = thisMonth();
  const items = [...overdueBefore(cm)];
  for (const m of [cm, addMonths(cm, 1)]) for (const o of occsInMonth(m)) if (isOpen(o) && (o.status === 'overdue' || o.due <= lim)) items.push(o);
  items.sort((a, b) => a.due.localeCompare(b.due));
  if (!state.plans.length) return `<div class="empty"><b>Henüz ödeme planı yok</b>Kredi, kart, aidat ve faturalarını ekle; tarihi yaklaşınca burada görünsün.<br><button type="button" class="btn primary" data-act="newPlan">Ödeme planı ekle</button></div>`;
  if (!items.length) return `<div class="empty"><b>Her şey yolunda</b>Önümüzdeki 14 günde bekleyen ödeme yok.</div>`;
  const shown = items.slice(0, max);
  const total = items.filter(o => o.plan.dir === 'expense').reduce((s, o) => s + o.amount, 0);
  return `<ul class="list">${shown.map(o => occRow(o, { showMonth: o.month !== cm && o.due < t0 })).join('')}</ul>
    <p class="muted small" style="margin:10px 6px 0">${items.length > shown.length ? `+${items.length - shown.length} ödeme daha · ` : ''}Toplam ödenecek: <b>${money(total)}</b></p>`;
}
/* ---- kategori bütçeleri: state.settings.budgets = { Market: 8000, ... } (aylık, gider kategorileri) ---- */
const budgets = () => state.settings.budgets || {};
function catSpent(cat, m) {
  let s = 0;
  for (const t of state.transactions) if (t.type === 'expense' && t.category === cat && t.date.startsWith(m)) s += t.amount;
  return s;
}
function budgetRows(m) {
  return Object.entries(budgets()).filter(([, v]) => v > 0).map(([cat, lim]) => { const sp = catSpent(cat, m); return { cat, lim, sp, p: sp / lim }; })
    .sort((a, b) => b.p - a.p);
}
// Kayıt eklendikten sonra uyarı: %80'i geçince ve bütçe aşılınca
function budgetNote(t, before) {
  if (t.type !== 'expense') return '';
  const lim = budgets()[t.category];
  if (!(lim > 0)) return '';
  const sp = catSpent(t.category, t.date.slice(0, 7)), en = I18N.lang === 'en', cn = I18N.t(t.category);
  if (sp > lim && before <= lim) return en ? ` · ${cn} budget exceeded by ${money(sp - lim)}` : ` · ${cn} bütçesi ${money(sp - lim)} aşıldı`;
  if (sp > lim) return en ? ` · ${cn} is over budget` : ` · ${cn} bütçesinin üzerindesin`;
  if (sp >= lim * 0.8) return en ? ` · ${Math.round(sp / lim * 100)}% of ${cn} budget used` : ` · ${cn} bütçesinin %${Math.round(sp / lim * 100)}'i kullanıldı`;
  return '';
}
function budgetHtml(compact) {
  const m = thisMonth(), rows = budgetRows(m), en = I18N.lang === 'en';
  if (!rows.length) return compact ? '' : `<div class="card"><div class="list-head"><h2>Aylık bütçeler</h2></div>
    <p class="muted small" style="margin:0 6px 10px">Market, yeme-içme gibi kategorilere aylık sınır koy; yaklaşınca ve aşınca uyarayım.</p>
    <button type="button" class="btn" data-act="budgets">Bütçe belirle</button></div>`;
  const day = new Date().getDate(), dim = daysIn(...m.split('-').map(Number));
  const list = (compact ? rows.slice(0, 4) : rows).map(r => {
    const tone = r.p > 1 ? 'over' : r.p >= 0.8 ? 'warn' : 'ok';
    const left = r.lim - r.sp, pace = r.sp / day * dim;
    const sub = left < 0 ? (en ? `${money(-left)} over` : `${money(-left)} aşıldı`)
      : (en ? `${money(left)} left` : `${money(left)} kaldı`) + (pace > r.lim * 1.05 && day < dim ? (en ? ` · on pace for ${money(Math.round(pace))}` : ` · bu gidişle ${money(Math.round(pace))}`) : '');
    return `<li class="bud ${tone}"><button type="button" data-act="budgetCat" data-v="${esc(r.cat)}">
      <span class="bud-top"><b>${esc(r.cat)}</b><span class="num">${money(r.sp)} <small>/ ${money(r.lim)}</small></span></span>
      <span class="track"><span class="fill" style="width:${Math.min(100, Math.max(1.5, r.p * 100)).toFixed(1)}%"></span></span>
      <small class="bud-sub" data-noi18n>${sub}</small></button></li>`;
  }).join('');
  return `<div class="card"><div class="list-head"><h2>Aylık bütçeler</h2><button type="button" class="linkbtn" data-act="budgets">Düzenle</button></div>
    <ul class="buds">${list}</ul></div>`;
}
function budgetSheet() {
  const cats = state.categories.expense, b = budgets(), m = thisMonth();
  // öneri: son 3 tam ayın ortalaması
  const avg = c => { let s2 = 0; for (let k = 1; k <= 3; k++) s2 += catSpent(c, addMonths(m, -k)); return Math.round(s2 / 3 / 100) * 100; };
  openSheet(`<form class="form" id="budForm" novalidate>
    <div class="sheet-head"><div><h3>Aylık bütçeler</h3><p>Boş bırakılan kategori için bütçe tutulmaz. Gri sayı son 3 ayın ortalaması.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <div class="bud-form">${cats.map(c => { const a = avg(c); return `<label class="bud-in"><span>${esc(c)}</span>
      <span class="amount-field sm"><span class="cur">${esc(sym())}</span><input inputmode="decimal" autocomplete="off" data-cat="${esc(c)}" placeholder="${a ? amountInputValue(a) : '0'}" value="${b[c] ? amountInputValue(b[c]) : ''}"></span></label>`; }).join('')}</div>
    <div class="sheet-actions"><button type="submit" class="btn primary block">Kaydet</button></div></form>`, el => {
    $$('[data-cat]', el).forEach(i => bindAmount(i));
    $('#budForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const out = {};
      $$('[data-cat]', el).forEach(i => { const v = parseAmount(i.value); if (v > 0) out[i.dataset.cat] = v; });
      state.settings.budgets = out;
      commit(Object.keys(out).length ? 'Bütçeler kaydedildi' : 'Bütçeler kaldırıldı');
    });
  });
}
function categoryHtml(r) {
  const type = ui.type === 'income' ? 'income' : 'expense';
  const by = {};
  for (const t of state.transactions) if (t.type === type && t.date >= r.start && t.date <= r.end) by[t.category] = (by[t.category] || 0) + t.amount;
  let rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return `<div class="empty"><b>Bu dönemde ${type === 'income' ? 'gelir' : 'gider'} yok</b>Kayıt ekledikçe kategorilere göre dağılım burada görünür.</div>`;
  const total = rows.reduce((s, x) => s + x[1], 0), max = rows[0][1];
  if (rows.length > 9) { const rest = rows.slice(8).reduce((s, x) => s + x[1], 0); rows = [...rows.slice(0, 8), ['Diğer kategoriler', rest]]; }
  return `<ul class="catbars ${type}">${rows.map(([c, v]) => `<li><button type="button" ${c === 'Diğer kategoriler' ? 'disabled' : `data-act="setCat" data-v="${esc(c)}"`} aria-pressed="${ui.cat === c}">
    <span class="lbl">${esc(c)}</span><span class="val num">${money(v, { inc: type === 'income' })}<small>%${trNum(v / total * 100, 0)}</small></span>
    <span class="track"><span class="fill" style="width:${Math.max(1.5, v / max * 100).toFixed(1)}%"></span></span></button></li>`).join('')}</ul>`;
}
// Nakit akışı: plan gelir/giderleri + son 3 tam ayın plan dışı harcama ortalaması + borç kapatma bütçesi
function cashflowRows(n) {
  const cm = thisMonth(), rows = [];
  let spend = 0;
  for (let k = 1; k <= 3; k++) {
    const m = addMonths(cm, -k);
    for (const t of state.transactions) if (t.type === 'expense' && !t.planId && t.date.startsWith(m)) spend += t.amount;
  }
  spend = Math.round(spend / 3);
  const st = payoffSettings(), po = st.budget ? simulatePayoff(st.budget, st.strategy, st.roll) : null;
  let cum = 0;
  for (let k = 0; k < n; k++) {
    const m = addMonths(cm, k);
    let inc = 0, exp = 0;
    for (const o of occsInMonth(m)) { if (o.status === 'skipped' || (k === 0 && isDone(o))) continue; if (o.plan.dir === 'income') inc += o.amount; else exp += o.amount; }
    const daily = k === 0 ? Math.round(spend * Math.max(0, daysIn(...m.split('-').map(Number)) - new Date().getDate() + 1) / daysIn(...m.split('-').map(Number))) : spend;
    const pay = po && k > 0 && (!po.revEnd || m <= po.revEnd) ? st.budget : 0;
    const net = inc - exp - daily - pay;
    cum += net;
    rows.push({ m, inc, exp, daily, pay, net, cum });
  }
  return { rows, spend, hasIncome: state.plans.some(p => p.dir === 'income'), hasPo: !!po };
}
function forecastHtml() {
  if (!state.plans.length) return `<div class="empty"><b>Tahmin için plan gerekli</b>Maaşını ve düzenli ödemelerini eklediğinde önümüzdeki ayların dengesi burada görünür.</div>`;
  const n = ui.fcN || 6, { rows, spend, hasIncome, hasPo } = cashflowRows(n);
  const neg = rows.filter(r => r.net < 0), en = I18N.lang === 'en';
  const msg = !hasIncome ? `<p class="note-box warn">${en ? 'No regular income is entered, so every month shows a deficit. Add your salary as an income plan.' : 'Düzenli gelir girilmemiş; bu yüzden her ay açık görünüyor. Maaşını gelir planı olarak ekle.'} <button type="button" class="linkbtn" data-act="newIncome">${en ? 'Add income' : 'Gelir ekle'}</button></p>`
    : neg.length ? `<p class="note-box warn" data-noi18n>${en ? `${neg.length} of the next ${n} months run a deficit; the first is <b>${monthLabel(neg[0].m)}</b> (${money(neg[0].net, { sign: true })}).` : `Önümüzdeki ${n} ayın <b>${neg.length}</b> tanesinde açık var; ilki <b>${monthLabel(neg[0].m)}</b> (${money(neg[0].net, { sign: true })}).`}</p>`
    : `<p class="note-box" data-noi18n>${en ? `No deficit in the next ${n} months. Expected savings: <b>${money(rows[rows.length - 1].cum)}</b>.` : `Önümüzdeki ${n} ayda açık görünmüyor. Beklenen birikim: <b>${money(rows[rows.length - 1].cum)}</b>.`}</p>`;
  return `${segHtml('fcN', { 6: '6 ay', 12: '12 ay' }, String(n))}${msg}
  <div class="scroll-x"><table class="tbl fc"><thead><tr><th>Ay</th><th>Gelir</th><th>Ödemeler</th><th>Harcama</th>${hasPo ? '<th>Borç planı</th>' : ''}<th>Kalan</th><th>Birikimli</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="${r.net < 0 ? 'fc-neg' : ''}"><td>${monShort(r.m)}</td><td>${money(r.inc, { inc: true })}</td><td>${money(r.exp)}</td><td>${money(r.daily)}</td>${hasPo ? `<td>${money(r.pay)}</td>` : ''}<td class="${r.net < 0 ? 'neg' : 'pos'}">${money(r.net, { sign: true, inc: true })}</td><td class="${r.cum < 0 ? 'neg' : ''}">${money(r.cum, { sign: true, inc: true })}</td></tr>`).join('')}
  </tbody></table></div><p class="muted small" style="margin:10px 0 0" data-noi18n>${en ? `Spending: average of non-plan expenses over the last 3 months (${money(spend)}/mo). This month counts only unpaid items and the remaining days. Variable bills (≈) use the last amount.` : `Harcama: son 3 ayın plan dışı giderlerinin ortalaması (${money(spend)}/ay). Bu ay için yalnızca ödenmemiş kalemler ve kalan günler sayılır. Değişken faturalar (≈) son tutarla hesaplanır.`}</p>`;
}

/* ================= ÖDEMELER ================= */
function renderOdemeler() {
  const el = $('#view-odemeler');
  const head = `<div class="page-title">
    <div><div class="eyebrow">Düzenli ödemeler</div><h1>Ödemeler</h1><p>Kredi, kart, aidat ve faturaların; geçmiş ve gelecek aylarıyla.</p></div>
    <button type="button" class="btn primary" data-act="newPlan">${ICON.plus.replace('<svg', '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"')}Ödeme planı ekle</button>
  </div>
  <div class="toolbar">${segHtml('payView', { list: 'Aylık liste', year: 'Yıllık tablo', plans: 'Planlar', reminders: 'Hatırlatıcılar' }, ui.payView)}</div>`;
  let body;
  if (ui.payView === 'year') body = payYearHtml();
  else if (ui.payView === 'plans') body = plansHtml();
  else if (ui.payView === 'reminders') body = remindersHtml();
  else body = payListHtml();
  el.innerHTML = head + body;
}
function payListHtml() {
  const m = ui.payMonth, cm = thisMonth();
  const occs = occsInMonth(m);
  const exp = occs.filter(o => o.plan.dir === 'expense'), inc = occs.filter(o => o.plan.dir === 'income');
  const live = exp.filter(o => o.status !== 'skipped');
  const total = live.reduce((s, o) => s + o.amount, 0);
  const paid = live.filter(isDone).reduce((s, o) => s + o.amount, 0);
  const late = live.filter(o => o.status === 'overdue');
  const prior = m === cm ? overdueBefore(cm) : [];
  const nav = `<div class="toolbar">${navHtml('payShift', monthLabel(m))}${m !== cm ? `<button type="button" class="btn ghost sm" data-act="payToday">Bu aya dön</button>` : ''}</div>`;
  if (!state.plans.length) return `<div class="card">${nav}<div class="empty"><b>Henüz ödeme planı yok</b>Kredi taksiti, kredi kartı, aidat, kira, elektrik, su, doğalgaz, internet gibi düzenli ödemelerini bir kez ekle; her ay otomatik olarak listelensin.<br><button type="button" class="btn primary" data-act="newPlan">İlk planı ekle</button></div></div>`;
  return `<div class="card">
    <div class="card-head" style="margin-bottom:12px">${nav}</div>
    <div class="sumstrip">
      <div><span class="eyebrow">Bu ay ödenecek</span><b>${money(total)}</b></div>
      <div><span class="eyebrow">Ödenen</span><b>${money(paid)}</b></div>
      <div><span class="eyebrow">Kalan</span><b>${money(total - paid)}</b></div>
      <div><span class="eyebrow">Geciken</span><b>${late.length + prior.length} ödeme</b></div>
    </div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${total ? Math.round(paid / total * 100) : 0}" aria-label="Ödenen oran"><i style="width:${total ? (paid / total * 100).toFixed(1) : 0}%"></i></div>
  </div>
  ${prior.length ? `<div class="card"><div class="list-head"><h2>Önceki aylardan kalan</h2><span>${money(prior.reduce((s, o) => s + o.amount, 0))}</span></div><ul class="list">${prior.map(o => occRow(o, { showMonth: true })).join('')}</ul></div>` : ''}
  <div class="card">
    <div class="list-head"><h2>Ödemeler</h2><span>${exp.length} kalem</span></div>
    ${exp.length ? `<ul class="list">${exp.map(o => occRow(o)).join('')}</ul>` : '<div class="empty">Bu ay planlı ödeme yok.</div>'}
    ${inc.length ? `<div class="list-head"><h2>Gelirler</h2><span>${money(inc.reduce((s, o) => s + o.amount, 0), { inc: true })}</span></div><ul class="list">${inc.map(o => occRow(o)).join('')}</ul>` : ''}
  </div>`;
}
function payYearHtml() {
  const y = ui.payYear, cm = thisMonth();
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`);
  const plans = state.plans.filter(p => months.some(m => occIndex(p, m)))
    .sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name, 'tr') : a.dir === 'income' ? 1 : -1));
  const nav = navHtml('yearShift', String(y)) + segHtml('yearMode', { month: 'Aylık', quarter: '3 aylık' }, ui.yearMode);
  if (!plans.length) return `<div class="card"><div class="toolbar">${nav}</div><div class="empty"><b>${y} yılında plan yok</b>Ödeme planı eklediğinde her ayın durumu bu tabloda görünür.</div></div>`;
  if (ui.yearMode === 'quarter') return payQuarterHtml(y, months, plans, nav, cm);
  const totals = months.map(() => ({ all: 0, paid: 0 }));
  const rows = plans.map(p => `<tr><td><b data-noi18n>${esc(planName(p))}</b><small>${p.dir === 'income' ? 'Gelir' : esc(KINDS[p.kind]?.label || 'Ödeme')}${p.count ? ` · ${p.count} taksit` : ''}</small></td>
    ${months.map((m, i) => {
      const o = occ(p, m);
      if (!o) return '<td><span class="ycell none" aria-hidden="true"></span></td>';
      if (p.dir === 'expense' && o.status !== 'skipped') { totals[i].all += o.amount; if (isDone(o)) totals[i].paid += o.amount; }
      const mark = isDone(o) ? '✓' : o.status === 'overdue' ? '!' : o.status === 'skipped' ? '–' : '';
      return `<td><button type="button" class="ycell ${o.status}" data-act="occ" data-key="${o.key}" title="${esc(planName(p))} · ${monthLabel(m)} · ${statusLabel(o.status, p.dir)} · ${money(o.amount, { inc: p.dir === 'income' })}">${o.estimated ? '≈' : ''}${compact(o.amount, p.dir === 'income')}<i>${mark}${p.count ? ` ${o.index}/${p.count}` : ''}</i></button></td>`;
    }).join('')}</tr>`).join('');
  return `<div class="card">
    <div class="card-head"><div class="toolbar">${nav}</div><p>Hücreye dokunarak ödendi işaretle ya da tutarı düzenle.</p></div>
    <div class="scroll-x"><table class="ytable">
      <thead><tr><th>Ödeme</th>${months.map(m => `<th class="${m === cm ? 'cur' : ''}">${MON_S[+m.slice(5) - 1]}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td>Aylık ödeme toplamı</td>${totals.map(t => `<td>${t.all ? compact(t.all) : '–'}<small>${t.all ? (t.paid >= t.all ? I18N.t('tamamı ödendi') : `${I18N.t('kalan')} ${compact(t.all - t.paid)}`) : ''}</small></td>`).join('')}</tr></tfoot>
    </table></div>
    ${yKey()}
  </div>`;
}
const yKey = () => `<div class="ykey">
      <span><i style="background:var(--good-soft);border:1px solid var(--good)"></i>Ödendi</span>
      <span><i style="background:var(--crit-soft);border:1px solid var(--crit)"></i>Gecikti</span>
      <span><i style="background:var(--warn-soft);border:1px solid var(--warn)"></i>Yaklaşıyor</span>
      <span><i style="background:var(--surface-2);border:1px solid var(--line)"></i>Bekliyor</span>
      <span>≈ tahmini tutar</span>
    </div>`;
// 3 aylık görünüm: çeyrek seçilir, o çeyreğin 3 ayı ayrı sütunlarda ve yanında 3 ayın toplamı gösterilir
function payQuarterHtml(y, months, plans, nav, cm) {
  const curQ = cm.startsWith(y + '-') ? Math.floor((+cm.slice(5) - 1) / 3) : 0;
  if (ui.yearQ == null || ui.yearQ.y !== y) ui.yearQ = { y, q: curQ };
  const q = ui.yearQ.q, ms = months.slice(q * 3, q * 3 + 3);
  const qName = i => (I18N.lang === 'en' ? 'Q' + (i + 1) : (i + 1) + '. çeyrek');
  const picker = `<div class="seg q-pick" role="group">${[0, 1, 2, 3].map(i => `<button type="button" class="${i === q ? 'on' : ''}" aria-pressed="${i === q}" data-act="yearQ" data-v="${i}">${qName(i)}<small>${MON_S[i * 3]}–${MON_S[i * 3 + 2]}</small></button>`).join('')}</div>`;
  const qPlans = plans.filter(p => ms.some(m => occIndex(p, m)));
  const totals = ms.map(() => ({ all: 0, paid: 0 })), qTot = { all: 0, paid: 0 };
  const rows = qPlans.map(p => {
    let rs = 0, rp = 0;
    const cells = ms.map((m, i) => {
      const o = occ(p, m);
      if (!o) return '<td><span class="ycell none" aria-hidden="true"></span></td>';
      if (o.status !== 'skipped') { rs += o.amount; if (isDone(o)) rp += o.amount; }
      if (p.dir === 'expense' && o.status !== 'skipped') { totals[i].all += o.amount; if (isDone(o)) totals[i].paid += o.amount; }
      const mark = isDone(o) ? '✓' : o.status === 'overdue' ? '!' : o.status === 'skipped' ? '–' : '';
      return `<td><button type="button" class="ycell ${o.status}" data-act="occ" data-key="${o.key}" title="${esc(planName(p))} · ${monthLabel(m)} · ${statusLabel(o.status, p.dir)} · ${money(o.amount, { inc: p.dir === 'income' })}">${o.estimated ? '≈' : ''}${compact(o.amount, p.dir === 'income')}<i>${mark}${p.count ? ` ${o.index}/${p.count}` : ''}</i></button></td>`;
    }).join('');
    if (p.dir === 'expense') { qTot.all += rs; qTot.paid += rp; }
    return `<tr><td><b data-noi18n>${esc(planName(p))}</b><small>${p.dir === 'income' ? 'Gelir' : esc(KINDS[p.kind]?.label || 'Ödeme')}${p.count ? ` · ${p.count} taksit` : ''}</small></td>${cells}
      <td class="q-sum"><b>${compact(rs, p.dir === 'income')}</b><small>${rs && rp >= rs ? '✓' : rp ? `${I18N.t('kalan')} ${compact(rs - rp, p.dir === 'income')}` : ''}</small></td></tr>`;
  }).join('');
  const foot = t => `<td>${t.all ? compact(t.all) : '–'}<small>${t.all ? (t.paid >= t.all ? I18N.t('tamamı ödendi') : `${I18N.t('kalan')} ${compact(t.all - t.paid)}`) : ''}</small></td>`;
  return `<div class="card">
    <div class="card-head"><div class="toolbar">${nav}</div>${picker}</div>
    ${qPlans.length ? `<div class="scroll-x"><table class="ytable q">
      <thead><tr><th>Ödeme</th>${ms.map(m => `<th class="${m === cm ? 'cur' : ''}">${MONTHS[+m.slice(5) - 1]}</th>`).join('')}<th class="q-sum">3 ay</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr><td>Ödeme toplamı</td>${totals.map(foot).join('')}${foot(qTot)}</tr></tfoot>
    </table></div>` : `<div class="empty"><b>Bu çeyrekte ödeme yok</b>Başka bir çeyrek seç.</div>`}
    ${yKey()}
  </div>`;
}
function plansHtml() {
  if (!state.plans.length) return `<div class="card"><div class="empty"><b>Henüz ödeme planı yok</b>Düzenli ödeme ve gelirlerini ekle.<br><button type="button" class="btn primary" data-act="newPlan">Ödeme planı ekle</button></div></div>`;
  const sorted = state.plans.slice().sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name, 'tr') : a.dir === 'income' ? 1 : -1));
  let monthlyExp = 0, monthlyInc = 0;
  const cardOf = p => {
    const s = planStats(p);
    const finished = p.count && !s.remaining;
    const perMonth = +p.amount / (+p.freq || 1);
    if (!finished) { if (p.dir === 'income') monthlyInc += perMonth; else monthlyExp += perMonth; }
    const sched = `${FREQS[p.freq] || 'Her ay'}, ayın ${p.dueDay}. günü`;
    const left = p.count
      ? `<div><span>Kalan</span><b>${s.remaining} taksit</b></div><div><span>Kalan tutar</span><b>${money(s.remAmt, { inc: p.dir === 'income' })}</b></div>`
      : `<div><span>Yıllık tutar</span><b>${p.variable ? '≈ ' : ''}${money(perMonth * 12, { inc: p.dir === 'income' })}</b></div><div><span>Sonraki</span><b>${s.next ? dateLabel(s.next.due) : '–'}</b></div>`;
    return `<button type="button" class="plan" data-act="editPlan" data-id="${p.id}">
      <div class="plan-top"><span class="mono ${p.dir === 'income' ? 'income' : ''}">${esc(initials(p.name))}</span>
        <span class="row-text"><b data-noi18n>${esc(planName(p))}</b><small>${esc(sched)}</small></span>
        <span class="row-amt"><b>${p.variable ? '≈ ' : ''}${money(+p.amount, { inc: p.dir === 'income' })}</b>${finished ? '<span class="pill paid">Bitti</span>' : p.autopay ? '<span class="tag">Talimatlı</span>' : ''}</span></div>
      ${p.count ? `<div class="progress" style="margin:0" aria-label="${s.paid}/${p.count} taksit ödendi"><i style="width:${(s.paid / p.count * 100).toFixed(1)}%"></i></div>` : ''}
      <div class="plan-meta">${p.count ? `<div><span>Ödenen</span><b>${s.paid}/${p.count} taksit</b></div><div><span>Sonraki</span><b>${s.next ? dateLabel(s.next.due) : '–'}</b></div>` : ''}${left}</div>
    </button>`;
  };
  const PGP = { card: 'Kredi kartları', loan: 'Krediler', other: 'Faturalar ve diğer ödemeler', income: 'Düzenli gelirler' };
  const grpOf = p => (p.dir === 'income' ? 'income' : payGroup(p.name, p.kind));
  const cards = ['card', 'loan', 'other', 'income'].map(k => {
    const g = sorted.filter(p => grpOf(p) === k);
    if (!g.length) return '';
    const html = g.map(cardOf).join('');
    const mon = g.filter(p => !(p.count && !planStats(p).remaining)).reduce((a, p) => a + (+p.amount / (+p.freq || 1)), 0);
    return `<div class="plan-group"><div class="sub-head"><h3>${PGP[k]}</h3><span>${g.length} · ${I18N.t('aylık')} ${money(Math.round(mon), { inc: k === 'income' })}</span></div><div class="plans">${html}</div></div>`;
  }).join('');
  return `<div class="card"><div class="sumstrip">
      <div><span class="eyebrow">Plan sayısı</span><b>${state.plans.length}</b></div>
      <div><span class="eyebrow">Aylık ödemeler</span><b>${money(Math.round(monthlyExp))}</b></div>
      <div><span class="eyebrow">Aylık gelirler</span><b>${money(Math.round(monthlyInc), { inc: true })}</b></div>
      <div><span class="eyebrow">Aylık kalan</span><b>${money(Math.round(monthlyInc - monthlyExp), { sign: true, inc: true })}</b></div>
    </div></div>
    ${cards}`;
}

/* ================= BORÇLAR ================= */
// Sola kaydırınca "Düzenle" ve "Sil" düğmeleri çıkan satır
function swipeRow(kind, id, inner) {
  return `<li class="swipe" data-sw="${kind}" data-id="${id}">
    <div class="sw-acts" aria-hidden="true"><button type="button" class="sw-edit" data-act="swEdit" tabindex="-1">${ICON.edit}<span>Düzenle</span></button><button type="button" class="sw-del" data-act="swDel" tabindex="-1">${ICON.trash}<span>Sil</span></button></div>
    <div class="row sw-front">${inner}</div></li>`;
}
function txRow(t, when) {
  const fx = t.cur && t.orig ? (masked(t.type === 'income') ? ' · ' + (SYMBOL[t.cur] || t.cur) + '****' : ` · ${fmtCur(t.orig, t.cur)} (1 ${SYMBOL[t.cur] || t.cur} = ${sym()}${fmtRate(t.rate)})`) : '';
  const sub = maskTxt(t.note || (t.type === 'income' ? 'Gelir' : 'Gider'), t.type === 'income') + fx + (t.planId ? ' · düzenli ödeme' : '');
  return swipeRow('tx', t.id, `<button type="button" class="row-main" data-act="editTx" data-id="${t.id}">
      <span class="mono ${t.type === 'income' ? 'income' : 'exp'}">${esc(initials(t.category))}</span>
      <span class="row-text"><b>${esc(t.category)}</b><small>${esc(when ? when + ' · ' + sub : sub)}</small></span>
      <span class="row-amt"><b>${t.type === 'income' ? '+' : '−'}${money(t.amount, { inc: t.type === 'income' })}</b></span></button>`);
}
function debtRow(d) {
  const st = debtStatus(d), left = debtLeft(d), paid = debtPaid(d);
  const bits = [`${d.dir === 'lent' ? 'Verildi' : 'Alındı'} ${dateShort(d.date)}`];
  if (d.due && st !== 'paid') { const n = dayDiff(today(), d.due); bits.push(n < 0 ? `vade ${-n} gün geçti` : n === 0 ? 'vade bugün' : `vade ${dateShort(d.due)} · ${n} gün kaldı`); }
  if (paid > 0 && st !== 'paid') bits.push(`${dMoney(d, paid)} ödendi`);
  if (dCur(d) && st !== 'paid' && !masked(false) && dRate(d)) bits.push(`≈ ${money(Math.round(left * dRate(d)))}`);
  if (d.note) bits.push(d.note);
  return swipeRow('debt', d.id, `
    <button type="button" class="row-main" data-act="editDebt" data-id="${d.id}">
      <span class="mono ${d.dir === 'lent' ? 'income' : 'exp'}">${esc(initials(d.person))}</span>
      <span class="row-text"><b data-noi18n>${esc(d.person)}</b><small>${esc(bits.join(' · '))}</small></span>
      <span class="row-amt"><b>${dMoney(d, st === 'paid' ? d.amount : left)}</b><span class="pill ${st}">${DEBT_STATUS[st]}</span></span>
    </button>${st === 'paid' ? `<span class="pay-done">${ICON.check}</span>` : `<button type="button" class="btn sm pay-btn ${st === 'overdue' ? 'primary' : ''}" data-act="payDebt" data-id="${d.id}">Ödeme</button>`}`);
}
// Kredi kartı / kredi ayrımı: adında "kart" geçenler kart; kredi türü, banka, esnek hesap, KMH krediye girer
const BANK_RE = /bank|ziraat|enpara|garanti|akbank|\bteb\b|halk|vak[ıi]f|yap[ıi] ?kredi|\bing\b|qnb|denizbank|i[sş] ?bankas|kuveyt|albaraka|fibabanka|odeabank|esnek|kmh|kredi|hesap|ihtiya[cç]/i;
function payGroup(name, kind) {
  if (/kart/i.test(name || '') || kind === 'kart') return 'card';
  if (kind === 'kredi' || BANK_RE.test(name || '')) return 'loan';
  return 'other';
}
const PG_TITLE = { card: 'Kredi kartları', loan: 'Krediler', other: 'Diğer', person: 'Kişiler' };
/* ---- borç kapatma planı ----
   Faizli bakiyeler (kart, KMH/esnek hesap, kişiler) her ay faiz işler; kullanıcının ayırdığı aylık
   bütçeyle önce tüm bakiyelerin faizi, kalanıyla stratejiye göre sıradaki borç ödenir.
   Taksitli planlar kendi takviminde ödenir; biten taksitlerin tutarı istenirse bütçeye eklenir. */
const DEF_RATE = { card: 3.5, loan: 4, person: 0 };
const debtGroupOf = d => { const g = payGroup(d.person); return g === 'other' ? 'person' : g; };
const debtRate = d => (Number.isFinite(+d.rate) && d.rate !== '' && d.rate != null ? +d.rate : DEF_RATE[debtGroupOf(d)]);
function payoffSettings() {
  const ps = state.settings.payoff || {};
  return { budget: +ps.budget || 0, strategy: ps.strategy === 'snowball' ? 'snowball' : 'avalanche', roll: ps.roll !== false };
}
function payoffDebts() { return state.debts.filter(d => d.dir === 'borrowed' && debtLeft(d) > 0); }
// En az ödeme önerisi: faiz + anaparanın %3'ü (kişisel borçlarda %3)
function payoffMinBudget() { return Math.ceil(payoffDebts().reduce((a, d) => a + debtLeftB(d) * (debtRate(d) / 100 + 0.03), 0) / 100) * 100; }
function simulatePayoff(budget, strategy, roll) {
  const start = addMonths(thisMonth(), 1), MAXM = 360;
  const ds = payoffDebts().map(d => ({ id: d.id, name: d.person, bal: debtLeftB(d), r: debtRate(d) / 100, est: !(Number.isFinite(+d.rate) && d.rate !== '' && d.rate != null), start: debtLeftB(d), end: null, interest: 0 }));
  const inst = installmentDebts().map(({ p }) => ({ p, last: addMonths(p.start, (p.count - 1) * (+p.freq || 1)) }));
  const lastInst = inst.reduce((a, x) => (x.last > a ? x.last : a), '');
  const order = () => ds.filter(d => d.bal > 0.005).sort(strategy === 'snowball' ? (a, b) => a.bal - b.bal || b.r - a.r : (a, b) => b.r - a.r || a.bal - b.bal);
  const series = [];
  let totalInt = 0, grows = false, m = 0;
  for (; m < MAXM; m++) {
    const mon = addMonths(start, m);
    let instLeft = 0;
    inst.forEach(x => { for (let k = 0; ; k++) { const mm = addMonths(mon, k); if (mm > x.last) break; const o = occ(x.p, mm); if (o && !isDone(o) && o.status !== 'skipped') instLeft += o.amount; } });
    const open = ds.filter(d => d.bal > 0.005);
    series.push({ mon, rev: open.reduce((a, d) => a + d.bal, 0), inst: instLeft });
    if (!open.length) break;
    let avail = budget + (roll ? inst.filter(x => x.last < mon).reduce((a, x) => a + (+x.p.amount), 0) : 0);
    // faiz
    let monthInt = 0;
    open.forEach(d => { const i = d.bal * d.r; d.bal += i; d.interest += i; monthInt += i; });
    totalInt += monthInt;
    if (avail < monthInt - 0.5) grows = true;
    // önce her borcun faizi (bütçe yetmezse orantılı)
    const k = monthInt > 0 ? Math.min(1, avail / monthInt) : 1;
    open.forEach(d => { const pay = d.bal * d.r / (1 + d.r) * k; d.bal -= pay; avail -= pay; });
    // kalan bütçe sıradaki borca
    for (const d of order()) { if (avail <= 0.005) break; const pay = Math.min(avail, d.bal); d.bal -= pay; avail -= pay; if (d.bal <= 0.005) { d.bal = 0; d.end = mon; } }
    ds.forEach(d => { if (d.bal <= 0.005 && !d.end) { d.bal = 0; d.end = mon; } });
    if (grows && m > 24 && series[series.length - 1].rev > series[0].rev * 1.5) break;
  }
  const revEnd = ds.every(d => d.end) ? ds.reduce((a, d) => (d.end > a ? d.end : a), '') : null;
  const freeAt = revEnd ? (lastInst > revEnd ? lastInst : revEnd) : null;
  return { ds, totalInt, revEnd, freeAt, lastInst, series, grows: !revEnd };
}
function payoffSvg(series) {
  if (series.length < 2) return '';
  const W = 640, H = 170, P = 6, max = Math.max(...series.map(x => x.rev + x.inst)) || 1;
  const X = i => P + i * (W - 2 * P) / (series.length - 1), Y = v => H - 18 - v / max * (H - 30);
  const area = key => `M${X(0)},${Y(0)} ` + series.map((x, i) => `L${X(i)},${Y(key(x))}`).join(' ') + ` L${X(series.length - 1)},${Y(0)} Z`;
  const yrs = series.map((x, i) => [x.mon, i]).filter(([mo]) => mo.endsWith('-01'));
  return `<svg class="po-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Kalan borç">
    <path d="${area(x => x.rev + x.inst)}" fill="var(--accent)" opacity=".18"/><path d="${area(x => x.rev)}" fill="var(--crit)" opacity=".35"/>
    ${yrs.map(([mo, i]) => `<line x1="${X(i)}" x2="${X(i)}" y1="4" y2="${H - 18}" stroke="var(--line)"/><text x="${X(i) + 3}" y="${H - 4}" font-size="11" fill="var(--ink-3)">${mo.slice(0, 4)}</text>`).join('')}
  </svg>`;
}
function payoffCardHtml() {
  const debts = payoffDebts(), inst = installmentDebts();
  if (!debts.length && !inst.length) return '';
  const st = payoffSettings();
  if (!st.budget) return `<div class="card po-card"><div class="list-head"><h2>Borç kapatma planı</h2></div>
    <p class="muted small" style="margin:0 6px 10px">Her ay borçlara ne kadar ayırabileceğini yaz; hangi borcu önce kapatacağını, ne zaman borçsuz kalacağını ve ne kadar faiz ödeyeceğini hesaplayayım.</p>
    <button type="button" class="btn primary" data-act="payoff">Planı oluştur</button></div>`;
  const r = simulatePayoff(st.budget, st.strategy, st.roll);
  return `<div class="card po-card"><div class="list-head"><h2>Borç kapatma planı</h2><span>${I18N.lang === 'en' ? `${st.strategy === 'snowball' ? 'Snowball' : 'Avalanche'} · ${money(st.budget)}/mo` : `${st.strategy === 'snowball' ? 'Kartopu' : 'Çığ'} · aylık ${money(st.budget)}`}</span></div>
    <div class="sumstrip">
      <div><span class="eyebrow">Kartlar ve hesaplar biter</span><b>${r.revEnd ? monthLabel(r.revEnd) : 'Bitmiyor'}</b></div>
      <div><span class="eyebrow">Tamamen borçsuz</span><b>${r.freeAt ? monthLabel(r.freeAt) : '–'}</b></div>
      <div><span class="eyebrow">Ödenecek faiz (tahmini)</span><b>${money(Math.round(r.totalInt))}</b></div>
    </div>
    ${r.grows ? '<p class="note-box warn">Bu bütçe faizleri karşılamıyor; borç büyüyor. Planı açıp bütçeyi artır.</p>' : ''}
    <button type="button" class="btn" data-act="payoff" style="margin-top:10px">Planı aç</button></div>`;
}
function payoffSheet() {
  const st = payoffSettings();
  let budget = st.budget || payoffMinBudget(), strategy = st.strategy, roll = st.roll;
  openSheet(`<div class="form po">
    <div class="sheet-head"><div><h3>Borç kapatma planı</h3><p>Taksitler kendi takviminde ödenir; bu plan faizli bakiyeler (kart, esnek hesap, kişiler) içindir.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <label class="field"><span>Taksitler dışında her ay borçlara ayırabileceğin tutar</span>
      <span class="amount-field"><span class="cur">${esc(sym())}</span><input id="po-budget" inputmode="decimal" autocomplete="off" value="${amountInputValue(budget)}"></span>
      <small>En az önerilen: ${money(payoffMinBudget())} (faizler + anaparanın %3'ü)</small></label>
    <div class="seg wide" id="po-strat"><button type="button" data-v="avalanche">Çığ<small>yüksek faiz önce</small></button><button type="button" data-v="snowball">Kartopu<small>küçük borç önce</small></button></div>
    <label class="check"><input type="checkbox" id="po-roll" ${roll ? 'checked' : ''}><span>Biten taksitlerin tutarını borçlara ekle<small>Bir kredi bitince o taksit kadar para bakiyeleri kapatmaya gider.</small></span></label>
    <div id="po-out"></div>
    <div class="sheet-actions"><button type="button" class="btn primary block" id="po-save">Planı kaydet</button></div>
  </div>`, el => {
    const bIn = $('#po-budget', el); bindAmount(bIn);
    const draw = () => {
      $$('#po-strat button', el).forEach(b => b.classList.toggle('on', b.dataset.v === strategy));
      const b = parseAmount(bIn.value) || 0;
      const A = simulatePayoff(b, 'avalanche', roll), S = simulatePayoff(b, 'snowball', roll), R = strategy === 'snowball' ? S : A;
      const extra = Math.max(1000, Math.round(b * 0.1 / 1000) * 1000), E = simulatePayoff(b + extra, strategy, roll);
      const en = I18N.lang === 'en', FZ = en ? 'interest' : 'faiz';
      const better = A.totalInt <= S.totalInt ? 'avalanche' : 'snowball';
      const rows = R.ds.slice().sort((x, y) => (x.end || '9999').localeCompare(y.end || '9999')).map((d, i) => `<li class="po-row">
          <span class="po-n">${i + 1}</span>
          <span class="row-text"><b data-noi18n>${esc(d.name)}</b><small>${money(d.start)} · <label class="po-rate">%<input data-rate="${d.id}" inputmode="decimal" value="${trNum(d.r * 100, 2)}" aria-label="Aylık faiz"></label> aylık${d.est ? ' <i class="muted">(tahmini)</i>' : ''}</small></span>
          <span class="row-amt"><b>${d.end ? monthLabel(d.end) : 'Bitmiyor'}</b><small>${FZ} ${money(Math.round(d.interest))}</small></span></li>`).join('');
      $('#po-out', el).innerHTML = `
        ${R.grows ? '<p class="note-box warn">Bu tutar faizleri karşılamıyor; bakiyeler büyüyor. Tutarı artır.</p>' : ''}
        <div class="sumstrip po-sum">
          <div><span class="eyebrow">Kartlar ve hesaplar biter</span><b>${R.revEnd ? monthLabel(R.revEnd) : '–'}</b></div>
          <div><span class="eyebrow">Tamamen borçsuz</span><b>${R.freeAt ? monthLabel(R.freeAt) : '–'}</b></div>
          <div><span class="eyebrow">Toplam faiz</span><b>${money(Math.round(R.totalInt))}</b></div>
        </div>
        ${payoffSvg(R.series)}
        <p class="po-legend"><i style="background:var(--crit);opacity:.5"></i>Faizli bakiyeler <i style="background:var(--accent);opacity:.3"></i>Kalan taksitler</p>
        <div class="po-compare">
          <div class="${better === 'avalanche' ? 'best' : ''}"><b>Çığ</b><span>${A.revEnd ? monthLabel(A.revEnd) : 'Bitmiyor'}</span><small>${FZ} ${money(Math.round(A.totalInt))}</small></div>
          <div class="${better === 'snowball' ? 'best' : ''}"><b>Kartopu</b><span>${S.revEnd ? monthLabel(S.revEnd) : 'Bitmiyor'}</span><small>${FZ} ${money(Math.round(S.totalInt))}</small></div>
        </div>
        ${R.revEnd && E.revEnd ? (() => { const dm = monthDiff(E.revEnd, R.revEnd), sv = money(Math.max(0, Math.round(R.totalInt - E.totalInt))), ex = money(extra);
          return `<p class="note-box" data-noi18n>${en
            ? `Putting <b>${ex}</b> more each month ${dm > 0 ? `pays off cards and accounts <b>${dm} month${dm > 1 ? 's' : ''}</b> sooner and ` : ''}saves <b>${sv}</b> in interest.`
            : `Her ay <b>${ex}</b> fazla ayırırsan ${dm > 0 ? `kartlar ve hesaplar <b>${dm} ay</b> erken biter, ` : ''}<b>${sv}</b> daha az faiz ödersin.`}</p>`; })() : ''}
        <div class="list-head"><h2>Kapatma sırası</h2><span>faiz oranına dokunup düzeltebilirsin</span></div>
        <ul class="list po-list">${rows}</ul>`;
      $$('[data-rate]', el).forEach(inp => inp.addEventListener('change', () => {
        const d = debtById(inp.dataset.rate), v = parseAmount(inp.value);
        if (d && Number.isFinite(v) && v >= 0 && v < 100) { d.rate = v; save(); draw(); }
      }));
    };
    draw();
    let t; bIn.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 250); });
    $('#po-strat', el).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { strategy = b.dataset.v; draw(); } });
    $('#po-roll', el).addEventListener('change', e => { roll = e.target.checked; draw(); });
    $('#po-save', el).addEventListener('click', () => {
      const b = parseAmount(bIn.value);
      if (!(b > 0)) { bIn.focus(); return; }
      state.settings.payoff = { budget: b, strategy, roll };
      commit('Borç kapatma planı kaydedildi');
    });
  });
}
function installmentDebts() {
  return state.plans.filter(p => p.dir === 'expense' && p.count).map(p => ({ p, st: planStats(p) })).filter(x => x.st.remaining > 0)
    .sort((a, b) => b.st.remAmt - a.st.remAmt);
}
function renderBorclar() {
  const el = $('#view-borclar');
  const open = state.debts.filter(d => debtLeft(d) > 0);
  const lent = open.filter(d => d.dir === 'lent').reduce((s, d) => s + debtLeftB(d), 0);
  const borrowed = open.filter(d => d.dir === 'borrowed').reduce((s, d) => s + debtLeftB(d), 0);
  const inst = installmentDebts(), instAmt = inst.reduce((s, x) => s + x.st.remAmt, 0);
  const show = ui.debtView === 'closed' ? state.debts.filter(d => debtLeft(d) <= 0) : ui.debtView === 'all' ? state.debts : open;
  const sorted = show.slice().sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.date.localeCompare(a.date));
  const block = (dir, title, sub) => {
    const list = sorted.filter(d => d.dir === dir);
    if (dir === 'borrowed' && list.length) {
      const g = { card: [], loan: [], person: [] };
      list.forEach(d => { const k = payGroup(d.person); g[k === 'other' ? 'person' : k].push(d); });
      const parts = ['card', 'loan', 'person'].filter(k => g[k].length).map(k => `<div class="sub-head"><h3>${PG_TITLE[k]}</h3><span>${g[k].length} · ${money(g[k].reduce((a, d) => a + (debtLeft(d) > 0 ? debtLeft(d) : 0), 0))}</span></div><ul class="list">${g[k].map(debtRow).join('')}</ul>`).join('');
      return `<div class="list-head"><h2>${title}</h2><span>${sub}</span></div>${parts}`;
    }
    return `<div class="list-head"><h2>${title}</h2><span>${sub}</span></div>${list.length ? `<ul class="list">${list.map(debtRow).join('')}</ul>` : `<p class="muted small" style="margin:4px 6px 8px">Kayıt yok.</p>`}`;
  };
  el.innerHTML = `<div class="page-title">
    <div><div class="eyebrow">Alacak ve borç</div><h1>Borçlar</h1><p>Kime ne kadar borç verdin, kimden aldın; ne kadarı geri ödendi.</p></div>
    <button type="button" class="btn primary" data-act="newDebt">${ICON.plus.replace('<svg', '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"')}Borç ekle</button>
  </div>
  <div class="card"><div class="sumstrip">
    <div><span class="eyebrow">Bana borçlu olanlar</span><b>${money(lent)}</b></div>
    <div><span class="eyebrow">Borç bakiyelerim</span><b>${money(borrowed)}</b></div>
    <div><span class="eyebrow">Kalan taksitlerim</span><b>${money(instAmt)}</b></div>
    <div class="total"><span class="eyebrow">Toplam borcum</span><b>${money(borrowed + instAmt)}</b></div>
  </div></div>
  ${payoffCardHtml()}
  <div class="toolbar">${segHtml('debtView', { open: 'Devam eden', closed: 'Kapanan', all: 'Tümü' }, ui.debtView)}</div>
  ${state.debts.length ? `<div class="card">
    ${block('lent', 'Alacaklarım', 'bana borçlu olanlar')}
    ${block('borrowed', 'Borçlarım', 'benim ödeyeceklerim')}
  </div>` : ''}
  ${inst.length && ui.debtView !== 'closed' ? `<div class="card"><div class="list-head"><h2>Taksitli borçlarım</h2><span>${inst.length} plan · ${money(instAmt)}</span></div>
    ${['card', 'loan', 'other'].map(k => { const g = inst.filter(x => payGroup(x.p.name, x.p.kind) === k); return g.length ? `<div class="sub-head"><h3>${PG_TITLE[k]}</h3><span>${g.length} · ${money(g.reduce((a, x) => a + x.st.remAmt, 0))} · ${I18N.t('aylık')} ${money(g.reduce((a, x) => a + (+x.p.amount), 0))}</span></div>
    <ul class="list">${g.map(({ p, st }) => `<li class="row"><button type="button" class="row-main" data-act="editPlan" data-id="${p.id}">
      <span class="mono">${esc(initials(p.name))}</span>
      <span class="row-text"><b data-noi18n>${esc(planName(p))}</b><small>${st.remaining} taksit × ${money(+p.amount)}${st.next ? ' · sonraki ' + dateShort(st.next.due) : ''}</small></span>
      <span class="row-amt"><b>${money(st.remAmt)}</b>${st.next && st.next.status === 'overdue' ? '<span class="pill overdue">Gecikti</span>' : ''}</span></button></li>`).join('')}</ul>` : ''; }).join('')}
    <p class="muted small" style="margin:8px 6px 0">Ödemeler'deki taksit sayısı belli planlardan hesaplanır; taksit ödedikçe azalır.</p></div>` : ''}
  ${state.debts.length || inst.length ? '' : `<div class="card"><div class="empty"><b>Henüz borç kaydı yok</b>Birine borç verdiğinde ya da birinden aldığında buraya ekle. Mikrofonla “Ahmet'e 2 bin lira borç verdim” demen de yeterli.<br><button type="button" class="btn primary" data-act="newDebt">Borç ekle</button></div></div>`}`;
}

/* ================= HATIRLATICILAR ================= */
function remRow(r) {
  const st = remStatus(r);
  return swipeRow('rem', r.id, `
    <button type="button" class="row-main" data-act="editRem" data-id="${r.id}">
      <span class="mono">${ICON.bell}</span>
      <span class="row-text"><b>${esc(r.title)}</b><small>${esc(remWhenText(r))}${r.note ? ' · ' + esc(r.note) : ''}</small></span>
      <span class="row-amt"><span class="pill ${st}">${REM_STATUS[st]}</span></span>
    </button>${r.done ? `<span class="pay-done">${ICON.check}</span>` : `<button type="button" class="btn sm pay-btn ${st === 'overdue' ? 'primary' : ''}" data-act="doneRem" data-id="${r.id}">Tamam</button>`}`);
}
function remindersHtml() {
  const open = state.reminders.filter(r => !r.done).sort((a, b) => remAt(a.date, a.time) - remAt(b.date, b.time));
  const done = state.reminders.filter(r => r.done).slice(-10).reverse();
  return `<div class="card">
    <div class="card-head"><div><h2>Hatırlatıcılar</h2><p>${isNative ? 'Zamanı gelince bildirim gönderilir.' : 'Bildirimler mobil uygulamada gelir; burada liste olarak görünür.'}</p></div>
      <button type="button" class="btn primary sm" data-act="newRem">Hatırlatıcı ekle</button></div>
    ${open.length ? `<ul class="list">${open.map(remRow).join('')}</ul>` : `<div class="empty"><b>Bekleyen hatırlatıcı yok</b>Örneğin “her ayın 1'inde sayaç oku” ya da “yarın saat 10'da kiracıyı ara”. Mikrofonla da kurabilirsin.</div>`}
    ${done.length ? `<div class="list-head"><h2 style="font-size:14px">Tamamlananlar</h2><span>son ${done.length}</span></div><ul class="list">${done.map(remRow).join('')}</ul>` : ''}
  </div>`;
}

/* ================= KAYITLAR ================= */
function renderKayitlar() {
  const el = $('#view-kayitlar');
  el.innerHTML = `<div class="page-title">
    <div><div class="eyebrow">Hareketler</div><h1>Kayıtlar</h1><p>Tüm gelir ve gider kayıtların, gün gün.</p></div>
    <button type="button" class="btn" data-act="exportCsv">CSV olarak indir</button>
  </div>
  <div class="card">
    <div class="toolbar">
      ${segHtml('txScope', { month: 'Aylık', all: 'Tümü' }, ui.txScope)}
      ${ui.txScope === 'month' ? navHtml('txShift', monthLabel(ui.txMonth)) : ''}
      <span class="spacer"></span>
      ${segHtml('txType', { all: 'Hepsi', income: 'Gelir', expense: 'Gider' }, ui.txType)}
      ${catSelect('f-txcat', ui.txType, ui.txCat)}
      <input type="search" id="f-q" placeholder="Not veya kategori ara" value="${esc(ui.txQ)}" style="max-width:240px" aria-label="Ara">
    </div>
  </div>
  <div class="card" id="txList"></div>`;
  renderTxList();
}
function txFilter() {
  const q = ui.txQ.trim().toLocaleLowerCase('tr-TR');
  return state.transactions.filter(t =>
    (ui.txScope === 'all' || t.date.startsWith(ui.txMonth)) &&
    (ui.txType === 'all' || t.type === ui.txType) &&
    (ui.txCat === 'all' || t.category === ui.txCat) &&
    (!q || `${t.note || ''} ${t.category}`.toLocaleLowerCase('tr-TR').includes(q))
  ).sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
}
function renderTxList() {
  const el = $('#txList');
  if (!el) return;
  const list = txFilter();
  if (!list.length) { el.innerHTML = `<div class="empty"><b>Kayıt bulunamadı</b>${state.transactions.length ? 'Filtreleri değiştirmeyi dene.' : 'İlk gelir ya da giderini ekleyerek başla.'}<br><button type="button" class="btn primary" data-act="add">Yeni kayıt</button></div>`; return; }
  const inc = list.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const exp = list.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const groups = new Map();
  for (const t of list.slice(0, 600)) { if (!groups.has(t.date)) groups.set(t.date, []); groups.get(t.date).push(t); }
  let html = `<div class="sumstrip" style="margin-bottom:14px">
    <div><span class="eyebrow">Kayıt</span><b>${list.length}</b></div>
    <div><span class="eyebrow">Gelir</span><b>${money(inc, { inc: true })}</b></div>
    <div><span class="eyebrow">Gider</span><b>${money(exp)}</b></div>
    <div><span class="eyebrow">Fark</span><b>${money(inc - exp, { sign: true, inc: true })}</b></div></div>`;
  for (const [d, items] of groups) {
    const dayNet = items.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
    html += `<div class="list-head"><h2 style="font-size:14px">${dateLabel(d)} · ${WDAYS[parseD(d).getDay()]}</h2><span>${money(dayNet, { sign: true, inc: true })}</span></div><ul class="list">`;
    html += items.map(t => txRow(t)).join('');
    html += '</ul>';
  }
  if (list.length > 600) html += `<p class="muted small">İlk 600 kayıt gösteriliyor. Daha azı için ay ya da kategori seç.</p>`;
  el.innerHTML = html;
}

/* ================= AYARLAR ================= */
function renderAyarlar() {
  const el = $('#view-ayarlar');
  const s = state.settings;
  const catBlock = type => `<div class="field"><span>${type === 'income' ? 'Gelir kategorileri' : 'Gider kategorileri'}</span>
    <div class="catedit">${state.categories[type].map(c => `<span>${esc(c)}<button type="button" data-act="delCat" data-type="${type}" data-v="${esc(c)}" aria-label="${esc(c)} kategorisini sil">${ICON.close.replace('<svg', '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4"')}</button></span>`).join('')}</div>
    <form class="inline-add" data-form="addCat" data-type="${type}"><input type="text" id="newcat-${type}" placeholder="Yeni kategori" aria-label="${type === 'income' ? 'Yeni gelir kategorisi' : 'Yeni gider kategorisi'}" maxlength="30" required><button class="btn" type="submit">Ekle</button></form></div>`;
  el.innerHTML = `<div class="page-title"><div><div class="eyebrow">Tercihler</div><h1>Ayarlar</h1><p>Görünüm, kategoriler ve yedekleme.</p></div></div>
  <div class="settings">
    ${accountCard()}
    <div class="card">
      <h2>Genel</h2>
      <div class="setting"><div><b>Dil</b><p>Uygulamanın dili.</p></div>
        <select id="s-lang" data-change="s-lang" data-noi18n>${Object.entries(I18N.langs).map(([k, v]) => `<option value="${k}" ${k === I18N.lang ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="setting"><div><b>Para birimi</b><p>Tutarlar bu birimle gösterilir.</p></div>
        <select id="s-cur" data-change="s-cur">${Object.entries(CURRENCIES).filter(([k]) => k !== 'XAU').map(([k, v]) => `<option value="${k}" ${k === s.currency ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="setting"><div><b>Tema</b><p>Sistem, cihazının ayarını izler.</p></div>
        <select id="s-theme" data-change="s-theme">${Object.entries({ system: 'Sistem', light: 'Aydınlık', dark: 'Koyu' }).map(([k, v]) => `<option value="${k}" ${k === s.theme ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="setting"><div><b>Görünüm</b><p>Sade: tek ana ekran, büyük düğmeler. Ayrıntılı: grafikler ve tüm sekmeler.</p></div>
        <select id="s-simple" data-change="s-simple"><option value="1" ${s.simple ? 'selected' : ''}>Sade</option><option value="0" ${s.simple ? '' : 'selected'}>Ayrıntılı</option></select></div>
      <div class="setting"><div><b>Tutarları gizle</b><p>Yanındakiler görmesin diye tutarlar **** olarak görünür. Üstteki göz düğmesiyle tek dokunuşta açıp kapatabilirsin.</p></div>
        <select id="s-hide" data-change="s-hide">${Object.entries({ none: 'Kapalı', income: 'Maaş ve gelirler', all: 'Tüm tutarlar' }).map(([k, v]) => `<option value="${k}" ${k === (s.hide || 'none') ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="setting"><div><b>Günlük kurlar</b><p>Ana sayfada dolar, euro ve sterlinin günlük kuru.</p></div>
        <select id="s-fx" data-change="s-fx"><option value="1" ${s.hideFx ? '' : 'selected'}>Göster</option><option value="0" ${s.hideFx ? 'selected' : ''}>Gizle</option></select></div>
      <div class="setting"><div><b>Yaklaşan ödeme uyarısı</b><p>Son ödeme gününe bu kadar gün kala “Yaklaşıyor” olarak işaretlenir.</p></div>
        <select id="s-remind" data-change="s-remind">${[1, 2, 3, 5, 7, 10, 14].map(n => `<option value="${n}" ${n === +s.remindDays ? 'selected' : ''}>${n} gün önce</option>`).join('')}</select></div>
      <div class="setting"><div><b>Ödeme hatırlatmaları</b><p>${isNative ? 'Son ödeme gününde ve yukarıdaki süre kadar önce bildirim gönderilir.' : 'Bildirimler Android ve iOS uygulamasında çalışır.'}</p></div>
        <select id="s-notify" data-change="s-notify" ${isNative ? '' : 'disabled'}><option value="1" ${s.notify ? 'selected' : ''}>Açık</option><option value="0" ${s.notify ? '' : 'selected'}>Kapalı</option></select></div>
      ${isNative && s.notify ? `<div class="setting"><div><b>Bildirim saati</b><p>Hatırlatmalar bu saatte gelir.</p></div>
        <select id="s-hour" data-change="s-hour">${[7, 8, 9, 10, 11, 12, 13, 14, 17, 18, 19, 20, 21].map(h => `<option value="${h}" ${h === +s.notifyHour ? 'selected' : ''}>${pad(h)}:00</option>`).join('')}</select></div>` : ''}
    </div>
    <div class="card">
      <h2>Yedekleme</h2>
      <p class="muted small">${ui.user ? 'Kayıtların hesabınla bulutta da saklanıyor. İstersen ayrıca bir yedek dosyası alabilirsin.' : 'Verilerin yalnızca bu cihazda saklanır. Düzenli olarak yedek al ya da hesap oluşturup buluta eşitle.'}</p>
      <div class="btn-col">
        <button type="button" class="btn" data-act="exportJson">Yedeği indir (JSON)</button>
        <button type="button" class="btn" data-act="showBackup">Yedeği metin olarak göster / kopyala</button>
        <button type="button" class="btn" data-act="importJson">Yedekten geri yükle / liste ekle</button>
        <button type="button" class="btn" data-act="exportCsv">Kayıtları CSV olarak indir (Excel)</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </div>
    <div class="card">
      <h2>Kategoriler</h2>
      ${catBlock('expense')}
      ${catBlock('income')}
    </div>
    <div class="card">
      <h2>Veriler</h2>
      <p class="muted small">${state.transactions.length} kayıt · ${state.plans.length} ödeme planı${state.demo ? ' · örnek veriler yüklü' : ''}</p>
      <div class="btn-col">
        ${ui.user ? '' : '<button type="button" class="btn" data-act="loadDemo">Örnek verileri yükle</button>'}
        <button type="button" class="btn danger" data-act="wipe">Tüm verileri sil</button>
      </div>
      <p class="muted small" style="margin-top:16px">Moneta 1.11.0 · ${ui.user ? 'Kayıtların cihazında ve hesabına bağlı bulutta tutulur.' : 'Veriler cihazında kalır, hiçbir sunucuya gönderilmez.'}</p>
      <p class="muted small"><a href="https://hako54.github.io/Gelir-gider/gizlilik.html" target="_blank" rel="noopener">Gizlilik politikası</a> · <a href="https://hako54.github.io/Gelir-gider/destek.html" target="_blank" rel="noopener">Destek</a></p>
    </div>
  </div>`;
}

/* ================= pencereler ================= */
const sheet = $('#sheet');
function openSheet(html, onMount) {
  if (ui.locked) return;
  sheet.innerHTML = `<div class="sheet-inner">${html}</div>`;
  if (!sheet.open) { try { sheet.showModal(); } catch { sheet.setAttribute('open', ''); } }
  onMount && onMount(sheet);
}
function closeSheet() { if (sheet.open) sheet.close(); }
sheet.addEventListener('click', e => {
  if (e.target === sheet) closeSheet();
  if (e.target.closest('[data-close]')) closeSheet();
});
function ask(title, msg, ok = 'Sil', danger = true) {
  return new Promise(res => {
    let done = false;
    const fin = v => { if (!done) { done = true; res(v); } };
    openSheet(`<div class="sheet-head"><h3>${esc(title)}</h3></div><div class="ask-msg">${msg}</div>
      <div class="sheet-actions"><button type="button" class="btn ghost" data-r="0">Vazgeç</button><button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div>`,
    el => $$('[data-r]', el).forEach(b => b.addEventListener('click', () => { fin(b.dataset.r === '1'); closeSheet(); })));
    sheet.addEventListener('close', () => fin(false), { once: true });
  });
}
let toastTimer;
function toast(msg, actionLabel, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${actionLabel ? `<button type="button">${esc(actionLabel)}</button>` : ''}`;
  if (actionLabel) $('button', t).onclick = () => { t.classList.remove('show'); fn(); };
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), actionLabel ? 6000 : 2600);
}
function bindAmount(input) {
  input.addEventListener('blur', () => { const n = parseAmount(input.value); if (n > 0) input.value = amountInputValue(n); });
}
const sym = () => SYMBOL[state.settings.currency] || '';

/* ---- ilk açılış: karşılama ve hızlı kurulum ---- */
const hasOwnData = () => !state.demo && (state.transactions.length + state.plans.length + state.debts.length + state.reminders.length) > 0;
function welcomeSheet() {
  openSheet(`<div class="welcome">
    <div class="welcome-logo" aria-hidden="true"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 21.5h14M10.5 18V12M16 18V9M21.5 18v-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></div>
    <h3>Moneta’ya hoş geldin</h3>
    <p>Gelirini, giderini, kredi ve faturalarını tek yerde takip et. Ödemesi geçen her şey seni uyarır.</p>
    <ul class="welcome-points">
      <li><b>1 dakikada kurulum</b><span>Maaşını ve düzenli ödemelerini gir, gerisi kendiliğinden listelenir.</span></li>
      <li><b>Hızlı kayıt</b><span>“Gider ekle”ye dokun ya da söyle: “markete 450 lira harcadım”.</span></li>
      <li><b>Gizli kalır</b><span>Kayıtlarını yalnızca sen görürsün. Göz simgesiyle tutarları yıldızla.</span></li>
    </ul>
    ${SB ? `<div class="welcome-sync">
      <div><b>Hesap açarsan</b><span>Kayıtların telefon, tablet ve bilgisayarında aynı olur; her yerden ulaşırsın. Cihazın kaybolsa da kayıtların kaybolmaz.</span></div>
      <div><b>Hesapsız devam edersen</b><span>Kayıtların yalnızca bu cihazda durur. Başka cihazdan göremezsin.</span></div>
    </div>
    <button type="button" class="btn primary block" id="w-signup">Hesap oluştur</button>
    <button type="button" class="btn block" id="w-start">Hesapsız devam et</button>
    <button type="button" class="btn ghost block" id="w-signin">Zaten hesabım var, giriş yap</button>
    <button type="button" class="linkbtn w-demo" id="w-demo">Önce örneklerle gez</button>` : `<button type="button" class="btn primary block" id="w-start">Kendi bilgilerimle başla</button>
    <button type="button" class="btn ghost block" id="w-demo">Önce örneklerle gez</button>`}
    <div class="lang-row" role="group" aria-label="Dil" data-noi18n>${Object.entries(I18N.langs).map(([k, v]) => `<button type="button" class="chip${k === I18N.lang ? ' on' : ''}" data-lang="${k}" aria-pressed="${k === I18N.lang}">${v}</button>`).join('')}</div>
  </div>`, el => {
    $$('[data-lang]', el).forEach(b => b.addEventListener('click', () => I18N.setLang(b.dataset.lang)));
    $('#w-signin', el)?.addEventListener('click', () => authSheet('in'));
    $('#w-signup', el)?.addEventListener('click', () => authSheet('up'));
    $('#w-start', el).addEventListener('click', () => (hasOwnData() ? closeSheet() : setupSheet()));
    $('#w-demo', el).addEventListener('click', () => { if (state.demo) return closeSheet(); state = emptyState(state.settings); seedDemo(state); commit('Örnek veriler yüklendi. Hazır olunca üstteki düğmeyle temizleyebilirsin.'); });
  });
}
const SETUP_KINDS = [['kira', 1], ['aidat', 5], ['elektrik', 20], ['su', 20], ['dogalgaz', 20], ['internet', 15], ['telefon', 15], ['kart', 15], ['kredi', 15]];
function setupSheet() {
  const row = (k, day, label) => `<div class="setup-row" data-k="${k}"><span>${esc(label || KINDS[k].label)}</span>
      <input class="s-amt" inputmode="decimal" autocomplete="off" placeholder="${esc(sym())} tutar" aria-label="${esc(label || KINDS[k].label)} tutarı">
      <input class="s-day" type="number" min="1" max="31" placeholder="${day}" aria-label="Ödeme günü"></div>`;
  openSheet(`<form class="form" id="setupForm" novalidate>
    <div class="sheet-head"><div><h3>Hızlı kurulum</h3><p>Sadece bildiklerini doldur; gerisini sonra eklersin. Gün boşsa gri yazan gün kullanılır.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <div class="setup-head"><span>Aylık gelirin</span><small>Tutar</small><small>Gün</small></div>
    ${row('maas', 1)}
    <div class="setup-head"><span>Düzenli ödemelerin</span><small>Tutar</small><small>Gün</small></div>
    ${SETUP_KINDS.map(([k, d]) => row(k, d)).join('')}
    <p class="muted small">Faturalar ve kart ekstresi her ay değişir; yazdığın tutar tahmin olarak kullanılır. Günü bu ay geçmiş olanlar bu ay için ödenmiş sayılır.</p>
    <div class="sheet-actions">
      <button type="button" class="btn ghost" id="s-skip">Şimdilik atla</button>
      <button type="submit" class="btn primary" style="flex:1">Kaydet ve başla</button>
    </div></form>`, el => {
    $$('.s-amt', el).forEach(bindAmount);
    $('#s-skip', el).addEventListener('click', () => { if (state.demo) state = emptyState(state.settings); commit('Hazırsın. İlk kaydını ekleyebilirsin.'); });
    $('#setupForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const cm = thisMonth(), todayD = new Date().getDate(), plans = [];
      $$('.setup-row', el).forEach(r => {
        const amount = parseAmount($('.s-amt', r).value);
        if (!(amount > 0)) return;
        const k = r.dataset.k, K = KINDS[k];
        const day = Math.min(31, Math.max(1, Math.round(+$('.s-day', r).value || +$('.s-day', r).placeholder)));
        plans.push({ id: uid(), name: K.label, kind: k, dir: K.dir || 'expense', category: K.cat, amount, variable: !!K.variable,
          dueDay: day, freq: 1, start: cm, count: null, autopay: false, note: '', paidUntil: day < todayD ? cm : null, createdAt: Date.now() });
      });
      if (state.demo) state = emptyState(state.settings);
      state.plans.push(...plans);
      ui.tab = homeTab();
      commit(plans.length ? `${plans.length} düzenli ödeme eklendi. Takvimin hazır!` : 'Hazırsın. İlk kaydını ekleyebilirsin.');
    });
  });
}
/* ---- başlarken kartı (ana sayfa) ---- */
function startCardHtml() {
  if (state.demo || state.settings.startDone) return '';
  const hasInc = state.plans.some(p => p.dir === 'income') || state.transactions.some(t => t.type === 'income');
  const hasPlan = state.plans.some(p => p.dir === 'expense');
  const hasTx = state.transactions.some(t => t.type === 'expense');
  if (hasInc && hasPlan && hasTx) return '';
  const step = (done, title, act, extra = '') => `<li class="${done ? 'done' : ''}"><button type="button" ${done ? 'disabled' : `data-act="${act}" ${extra}`}>
      <i aria-hidden="true">${done ? '✓' : ''}</i><span>${title}</span>${done ? '' : '<b aria-hidden="true">›</b>'}</button></li>`;
  const n = [hasInc, hasPlan, hasTx].filter(Boolean).length;
  return `<div class="card start-card"><div class="list-head"><h2>Başlarken</h2><span>${n}/3</span></div>
    <ul class="start-steps">
      ${step(hasInc, 'Gelirini ekle (maaş vb.)', 'setup')}
      ${step(hasPlan, 'Düzenli ödemelerini ekle (kira, fatura, kredi)', 'setup')}
      ${step(hasTx, 'İlk harcamanı gir', 'addType', 'data-type="expense"')}
    </ul>
    <button type="button" class="linkbtn" data-act="startDone">Bunu gizle</button></div>`;
}

/* ---- kayıt formu (yeni / düzenle) ---- */
function txSheet(tx, draft) {
  const edit = !!tx;
  const dv = tx || draft || {};
  let type = dv.type || 'expense';
  let cat = dv.category || null;
  const dOcc = !edit && draft?.occKey ? occByKey(draft.occKey) : null;
  const plan = tx?.planId ? planById(tx.planId) : null;
  const cur0 = tx?.cur || draft?.cur || baseCur();
  const amt0 = tx?.cur ? tx.orig : dv.amount;
  openSheet(`<form class="form" id="txForm" novalidate>
    <div class="sheet-head"><div><h3>${edit ? 'Kaydı düzenle' : 'Yeni kayıt'}</h3><p>${edit ? '' : 'Enter ile kaydet'}</p></div>
      <div style="display:flex;gap:8px">${edit ? '' : `<button type="button" class="icon-btn" data-act="quick" data-listen="1" aria-label="Sesle ya da yazarak ekle" title="Sesle ekle">${ICON.mic.replace('width="22" height="22"', 'width="17" height="17"')}</button>`}
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div></div>
    ${draft?.heard ? `<p class="note-box">Duyduğum: “${esc(draft.heard)}”. Kontrol edip kaydet.</p>` : ''}
    ${draft?.scanned ? `<p class="note-box">${esc(draft.scanned)}</p>` : ''}
    <div class="seg wide" id="f-type">
      <button type="button" data-v="expense"><i class="dot exp"></i>Gider</button>
      <button type="button" data-v="income"><i class="dot inc"></i>Gelir</button></div>
    <label class="amount-field"><select id="f-cur" class="cur-sel" aria-label="Para birimi" data-noi18n>${curOpts(cur0)}</select><input id="f-amount" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Tutar" value="${amt0 ? amountInputValue(+amt0) : ''}"></label>
    <div class="fx-box" id="f-fx" hidden>
      <label class="fx-rate"><span id="f-fx-l"></span><input id="f-rate" inputmode="decimal" autocomplete="off" aria-label="Kur" value="${tx?.rate ? fmtRate(tx.rate) : ''}"><span>${esc(sym())}</span></label>
      <div class="fx-info"><b id="f-fx-sum"></b><small id="f-fx-src"></small></div>
    </div>
    <div class="field"><span>Kategori</span><div class="chips" id="f-cats"></div></div>
    <div class="row2">
      <label class="field"><span>Tarih</span><input type="date" id="f-date" value="${dv.date || today()}" required></label>
      <label class="field"><span>Not</span><input type="text" id="f-note" placeholder="İsteğe bağlı" maxlength="80" value="${esc(dv.note || '')}"></label>
    </div>
    ${plan ? `<p class="note-box">Bu kayıt <b>${esc(plan.name)}</b> planının ${monthLabel(tx.period)} ödemesidir. Silersen o ay “ödenmedi” görünür.</p>` : ''}
    ${dOcc ? `<label class="check"><input type="checkbox" id="f-occ" checked><span>${esc(dOcc.plan.name)} planının ${monthLabel(dOcc.month)} ödemesi olarak işaretle<small>Ödemeler listesinde “${dOcc.plan.dir === 'income' ? 'Alındı' : 'Ödendi'}” görünür.</small></span></label>` : ''}
    ${edit ? '' : `<label class="check"><input type="checkbox" id="f-rec"><span>Her ay tekrarlar<small>Maaş, kira, abonelik gibi. Ödeme planı olarak eklenir; sonraki aylarda Ödemeler’de görünür.</small></span></label>`}
    <p class="err" id="f-err" hidden></p>
    <div class="sheet-actions">
      ${edit ? '<button type="button" class="btn ghost grow" id="f-del" style="color:var(--crit)">Sil</button>' : ''}
      <button type="submit" class="btn primary block" style="flex:1">${edit ? 'Değişiklikleri kaydet' : 'Kaydet'}</button>
    </div></form>`, el => {
    const amt = $('#f-amount', el);
    bindAmount(amt);
    // döviz: kur seçilen tarihe göre otomatik gelir, elle de değiştirilebilir
    const curSel = $('#f-cur', el), rateIn = $('#f-rate', el), fxBox = $('#f-fx', el);
    let rateManual = !!tx?.rate, fxReq = 0;
    const fxPaint = () => {
      const c = curSel.value, foreign = c !== baseCur();
      fxBox.hidden = !foreign;
      if (!foreign) return;
      $('#f-fx-l', el).textContent = `1 ${SYMBOL[c]} =`;
      const a = parseAmount(amt.value), r = parseAmount(rateIn.value);
      $('#f-fx-sum', el).textContent = a > 0 && r > 0 ? `≈ ${money(Math.round(a * r * 100) / 100, { inc: type === 'income' })}` : '';
    };
    const fxLoad = async () => {
      const c = curSel.value; fxPaint();
      if (c === baseCur() || rateManual) return;
      const my = ++fxReq, src = $('#f-fx-src', el), d = $('#f-date', el).value || today();
      src.textContent = I18N.t('Kur alınıyor…');
      const r = await fxRate(c, baseCur(), d);
      if (my !== fxReq || rateManual) return;
      if (!r) { src.textContent = I18N.t('Kur alınamadı; elle yaz.'); return; }
      rateIn.value = fmtRate(r.rate);
      src.textContent = (r.src === 'old' ? I18N.t('İnternet yok; bilinen son kur:') + ' ' : '') + `${dateShort(r.date)} ${I18N.t('kuru')} · ${I18N.t(c === 'XAU' ? 'Uluslararası altın fiyatı' : 'Avrupa Merkez Bankası')}`;
      fxPaint();
    };
    curSel.addEventListener('change', () => { rateManual = false; fxLoad(); });
    $('#f-date', el).addEventListener('change', () => { rateManual = false; fxLoad(); });
    rateIn.addEventListener('input', () => { rateManual = true; $('#f-fx-src', el).textContent = I18N.t('Elle girilen kur'); fxPaint(); });
    amt.addEventListener('input', fxPaint);
    if (tx?.rate) { $('#f-fx-src', el).textContent = I18N.t('Kayıttaki kur'); fxPaint(); } else fxLoad();
    const drawType = () => $$('#f-type button', el).forEach(b => b.classList.toggle('on', b.dataset.v === type));
    const drawCats = () => {
      const cats = state.categories[type].slice();
      if (tx && tx.type === type && !cats.includes(tx.category)) cats.push(tx.category);
      if (!cats.includes(cat)) cat = type === 'expense' ? (cats.includes('Market') ? 'Market' : cats[0]) : cats[0];
      $('#f-cats', el).innerHTML = cats.map(c => `<button type="button" class="chip ${c === cat ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
    };
    drawType(); drawCats();
    $('#f-type', el).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.v; drawType(); drawCats(); fxPaint(); });
    $('#f-cats', el).addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; drawCats(); });
    if (!draft) setTimeout(() => amt.focus(), 50);
    if (edit) $('#f-del', el).addEventListener('click', async () => {
      if (!(await ask('Kayıt silinsin mi?', `${esc(tx.category)} · ${money(tx.amount, { inc: tx.type === 'income' })} kalıcı olarak silinecek.`))) { txSheet(tx); return; }
      state.transactions = state.transactions.filter(t => t.id !== tx.id);
      commit('Kayıt silindi');
    });
    $('#txForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const orig = parseAmount(amt.value), cur = curSel.value, foreign = cur !== baseCur();
      const rate = foreign ? parseAmount(rateIn.value) : 1;
      const date = $('#f-date', el).value;
      const err = $('#f-err', el);
      if (!(orig > 0)) { err.textContent = 'Tutarı gir (ör. 1.250 ya da 1250,50).'; err.hidden = false; amt.focus(); return; }
      if (foreign && !(rate > 0)) { err.textContent = 'Kuru gir.'; err.hidden = false; rateIn.focus(); return; }
      const amount = Math.round(orig * rate * 100) / 100;
      const fx = foreign ? { cur, orig, rate } : null;
      const setFx = o => { if (fx) Object.assign(o, fx); else { delete o.cur; delete o.orig; delete o.rate; } return o; };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Geçerli bir tarih seç.'; err.hidden = false; return; }
      const note = $('#f-note', el).value.trim();
      if (edit) {
        setFx(Object.assign(tx, { type, amount, category: cat, date, note }));
        commit('Kayıt güncellendi');
        return;
      }
      if (dOcc && $('#f-occ', el)?.checked) { markPaid(dOcc, amount, date, note); return; }
      const t = setFx({ id: uid(), type, amount, category: cat, date, note, createdAt: Date.now() });
      if ($('#f-rec', el).checked) {
        const kind = Object.entries(KINDS).find(([, k]) => k.cat === cat && (k.dir || 'expense') === type)?.[0] || (type === 'income' ? 'gelir' : 'diger');
        const p = { id: uid(), name: note || cat, kind, dir: type, category: cat, amount, variable: false, dueDay: +date.slice(8), freq: 1, start: date.slice(0, 7), count: null, autopay: false, note: '', paidUntil: null, createdAt: Date.now() };
        state.plans.push(p);
        Object.assign(t, { planId: p.id, period: date.slice(0, 7), note: note || cat });
      }
      const before = t.type === 'expense' ? catSpent(t.category, t.date.slice(0, 7)) : 0;
      state.transactions.push(t);
      commit(I18N.t('Kaydedildi') + budgetNote(t, before), 'Geri al', () => { state.transactions = state.transactions.filter(x => x.id !== t.id); if (t.planId) state.plans = state.plans.filter(p => p.id !== t.planId); commit('Geri alındı'); });
    });
  });
}

/* ---- ödeme planı formu ---- */
function planSheet(p) {
  const edit = !!p;
  const cm = thisMonth();
  // Geçmiş dönemler geçen aya kadar ödenmiş sayılıyor mu? Kutuya dokunulmadan kaydedilirse plandaki değer aynen korunur;
  // yoksa yalnız tutarı düzeltmek geciken bir dönemi sessizce ödenmiş (ya da ödenmişi gecikmiş) yapardı.
  const past0 = !p || !!(p.paidUntil && p.paidUntil >= addMonths(cm, -1));
  const d = p ? { ...p } : { dir: 'expense', kind: 'kredi', name: '', amount: '', variable: false, dueDay: new Date().getDate(), freq: 1, start: cm, count: null, autopay: false, note: '', paidUntil: null, category: 'Kredi' };
  openSheet(`<form class="form" id="planForm" novalidate>
    <div class="sheet-head"><div><h3>${edit ? 'Ödeme planını düzenle' : 'Yeni ödeme planı'}</h3><p>Her ay (ya da seçtiğin aralıkla) otomatik listelenir.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <div class="seg wide" id="p-dir"><button type="button" data-v="expense"><i class="dot exp"></i>Ödeme</button><button type="button" data-v="income"><i class="dot inc"></i>Düzenli gelir</button></div>
    <div class="row2">
      <label class="field"><span>Tür</span><select id="p-kind"></select></label>
      <label class="field"><span>Ad</span><input type="text" id="p-name" maxlength="40" placeholder="ör. Konut kredisi" value="${esc(d.name)}"></label>
    </div>
    <label class="amount-field"><select id="p-cur" class="cur-sel" aria-label="Para birimi" data-noi18n>${curOpts(d.cur || baseCur())}</select><input id="p-amount" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Tutar" value="${d.amount ? amountInputValue(+d.amount) : ''}"></label>
    <p class="muted small" id="p-fxh" style="margin:-6px 0 0" data-noi18n hidden></p>
    <label class="check"><input type="checkbox" id="p-var" ${d.variable ? 'checked' : ''}><span>Tutar her ay değişiyor<small>Fatura ve kart ekstresi gibi. Girdiğin tutar tahmin olarak kullanılır; her ay gerçek tutarı öderken girersin.</small></span></label>
    <div class="row2">
      <label class="field"><span>Ayın kaçında ödenir?</span><input type="number" id="p-day" min="1" max="31" value="${d.dueDay}"><small>31 = ay sonu</small></label>
      <label class="field"><span>Kaç taksit kaldı?</span><input type="number" id="p-count" min="1" max="600" placeholder="Süresiz" value="${d.count || ''}"><small id="p-endtxt">Boş bırakırsan süresiz devam eder.</small></label>
    </div>
    <details class="more-opts" ${edit && (+d.freq !== 1 || d.start !== cm || d.autopay) ? 'open' : ''}><summary>Daha fazla seçenek</summary>
    <div class="row2">
      <label class="field"><span>Sıklık</span><select id="p-freq">${Object.entries(FREQS).map(([k, v]) => `<option value="${k}" ${+k === +d.freq ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>İlk ödeme ayı</span><input type="month" id="p-start" value="${d.start}" placeholder="YYYY-AA"></label>
    </div>
    <label class="field"><span>Kategori</span><select id="p-cat"></select></label>
    <label class="check" id="p-pastwrap"><input type="checkbox" id="p-past" ${past0 ? 'checked' : ''}><span>Bu aydan önceki dönemleri ödenmiş say<small>Devam eden bir krediyi sonradan ekliyorsan işaretle; geçmiş taksitler “gecikti” görünmez.</small></span></label>
    <label class="check"><input type="checkbox" id="p-auto" ${d.autopay ? 'checked' : ''}><span>Otomatik ödeme talimatı var<small>Hatırlatma amaçlı etiket.</small></span></label>
    </details>
    <p class="err" id="p-err" hidden></p>
    <div class="sheet-actions">
      ${edit ? '<button type="button" class="btn ghost grow" id="p-del" style="color:var(--crit)">Planı sil</button>' : ''}
      <button type="submit" class="btn primary block" style="flex:1">${edit ? 'Kaydet' : 'Planı ekle'}</button>
    </div></form>`, el => {
    let dir = d.dir;
    const kindSel = $('#p-kind', el), catSel = $('#p-cat', el), name = $('#p-name', el), amt = $('#p-amount', el), pCur = $('#p-cur', el);
    const pfx = async () => {
      const c = pCur.value, h = $('#p-fxh', el);
      h.hidden = c === baseCur();
      if (h.hidden) return;
      let r = rateNow(c, p?.xr);
      if (!r) { h.textContent = I18N.t('Kur alınıyor…'); const x = await fxRate(c, baseCur(), today()); r = x?.rate; }
      const a = parseAmount(amt.value);
      h.textContent = r ? `${a > 0 ? `≈ ${money(Math.round(a * r))} · ` : ''}1 ${SYMBOL[c]} = ${sym()}${fmtRate(r)} · ${I18N.t('her ay o günün kuruyla hesaplanır')}` : I18N.t('Kur alınamadı; elle yaz.');
    };
    pCur.addEventListener('change', pfx); amt.addEventListener('input', pfx); pfx();
    bindAmount(amt);
    const drawDir = () => {
      $$('#p-dir button', el).forEach(b => b.classList.toggle('on', b.dataset.v === dir));
      const ks = kindsFor(dir);
      if (!ks.some(([k]) => k === d.kind)) d.kind = ks[0][0];
      kindSel.innerHTML = ks.map(([k, v]) => `<option value="${k}" ${k === d.kind ? 'selected' : ''}>${v.label}</option>`).join('');
      const cats = state.categories[dir].slice();
      if (!cats.includes(d.category)) d.category = cats.includes(KINDS[d.kind].cat) ? KINDS[d.kind].cat : cats[cats.length - 1];
      catSel.innerHTML = cats.map(c => `<option ${c === d.category ? 'selected' : ''}>${esc(c)}</option>`).join('');
    };
    const endTxt = () => {
      const c = +$('#p-count', el).value, st = $('#p-start', el).value, f = +$('#p-freq', el).value;
      const a = parseAmount(amt.value);
      const t = $('#p-endtxt', el);
      if (c > 0 && /^\d{4}-\d{2}$/.test(st)) t.textContent = `Son ödeme: ${monthLabel(addMonths(st, (c - 1) * f))}${a > 0 ? ` · Toplam ${money(a * c)}` : ''}`;
      else t.textContent = 'Boş bırakırsan süresiz devam eder.';
      $('#p-pastwrap', el).hidden = !(/^\d{4}-\d{2}$/.test(st) && st < cm);
    };
    drawDir(); endTxt();
    $('#p-dir', el).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; dir = b.dataset.v; drawDir(); });
    kindSel.addEventListener('change', () => {
      const prevLabel = KINDS[d.kind].label;
      d.kind = kindSel.value;
      const k = KINDS[d.kind];
      if (!name.value.trim() || name.value === prevLabel) name.value = k.label;
      if (state.categories[dir].includes(k.cat)) { d.category = k.cat; catSel.value = k.cat; }
      $('#p-var', el).checked = !!k.variable;
    });
    if (!edit && !name.value) name.value = KINDS[d.kind].label;
    ['#p-count', '#p-start', '#p-freq', '#p-amount'].forEach(s => $(s, el).addEventListener('input', endTxt));
    if (edit) $('#p-del', el).addEventListener('click', async () => {
      const n = state.transactions.filter(t => t.planId === p.id).length;
      if (!(await ask('Plan silinsin mi?', `<b>${esc(p.name)}</b> planı silinecek. Daha önce yapılmış ${n} ödeme kaydı Kayıtlar’da normal gider olarak kalır.`, 'Planı sil'))) { planSheet(p); return; }
      state.plans = state.plans.filter(x => x.id !== p.id);
      state.transactions.forEach(t => { if (t.planId === p.id) { delete t.planId; delete t.period; } });
      for (const k of Object.keys(state.overrides)) if (k.startsWith(p.id + '|')) delete state.overrides[k];
      commit('Plan silindi');
    });
    $('#planForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const err = $('#p-err', el);
      const fail = m => { err.textContent = m; err.hidden = false; };
      const amount = parseAmount(amt.value);
      const nm = name.value.trim();
      const day = Math.round(+$('#p-day', el).value);
      const start = $('#p-start', el).value.trim();
      const countV = $('#p-count', el).value.trim();
      if (!nm) return fail('Plana bir ad ver.');
      if (!(amount > 0)) return fail('Tutarı gir.');
      if (!(day >= 1 && day <= 31)) return fail('Ödeme günü 1 ile 31 arasında olmalı.');
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(start)) return fail('İlk ödeme ayını YYYY-AA biçiminde gir (ör. 2026-10).');
      const count = countV ? Math.round(+countV) : null;
      if (countV && !(count >= 1)) return fail('Taksit sayısı en az 1 olmalı.');
      const pastOn = $('#p-past', el).checked, past = pastOn && start < cm;
      const obj = {
        name: nm, kind: kindSel.value, dir, category: catSel.value, amount, variable: $('#p-var', el).checked,
        dueDay: day, freq: +$('#p-freq', el).value, start, count, autopay: $('#p-auto', el).checked,
        paidUntil: edit && pastOn === past0 ? (p.paidUntil || null) : past ? addMonths(cm, -1) : null,
        cur: pCur.value !== baseCur() ? pCur.value : null, xr: pCur.value !== baseCur() ? (rateNow(pCur.value, p?.xr) || null) : null,
      };
      if (edit) { Object.assign(p, obj); commit('Plan güncellendi'); }
      else { state.plans.push({ id: uid(), note: '', createdAt: Date.now(), ...obj }); commit('Plan eklendi'); }
    });
  });
}

/* ---- tek dönem (ödeme) penceresi ---- */
function occSheet(key) {
  const o = occByKey(key);
  if (!o) return;
  const p = o.plan, inc = p.dir === 'income';
  const verb = inc ? 'Alındı' : 'Ödendi';
  const info = `<dl class="kv">
      <dt>Dönem</dt><dd>${monthLabel(o.month)}${p.count ? ` · Taksit ${o.index}/${p.count}` : ''}</dd>
      <dt>Son ödeme günü</dt><dd>${dateLabel(o.due)}</dd>
      <dt>Durum</dt><dd><span class="pill ${o.status}">${statusLabel(o.status, p.dir)}</span></dd>
      <dt>Tutar</dt><dd>${o.estimated ? '≈ ' : ''}${money(o.amount, { inc: o.plan.dir === 'income' })}${o.cur && !masked(inc) ? ` <span class="muted" data-noi18n>(${fmtCur(o.orig, o.cur)} · 1 ${SYMBOL[o.cur]} = ${sym()}${fmtRate(o.amount / o.orig)})</span>` : ''}</dd>
      ${o.tx ? `<dt>${inc ? 'Alınma' : 'Ödeme'} tarihi</dt><dd>${dateLabel(o.tx.date)}</dd>` : ''}
    </dl>`;
  let body;
  if (o.status === 'paid') {
    body = `${info}<div class="sheet-actions"><button type="button" class="btn ghost grow" data-act="editPlan" data-id="${p.id}">Planı düzenle</button>
      <button type="button" class="btn" id="o-undo">${inc ? 'Alınmadı' : 'Ödenmedi'} olarak işaretle</button></div>`;
  } else if (o.status === 'prepaid') {
    body = `${info}<p class="note-box">Bu dönem, plan eklenirken “önceki dönemleri ödenmiş say” seçildiği için ödenmiş kabul ediliyor.</p>
      <div class="sheet-actions"><button type="button" class="btn" data-act="editPlan" data-id="${p.id}">Planı düzenle</button></div>`;
  } else {
    body = `${info}<form class="form" id="o-form" novalidate>
      <label class="amount-field"><span class="cur" data-noi18n>${esc(o.cur ? SYMBOL[o.cur] : sym())}</span><input id="o-amount" inputmode="decimal" autocomplete="off" aria-label="Tutar" value="${amountInputValue(o.cur ? o.orig : o.amount)}"></label>
      ${o.cur ? `<p class="muted small" id="o-fxh" style="margin:-6px 0 0" data-noi18n></p>` : ''}
      ${o.estimated ? '<p class="muted small" style="margin:-6px 0 0">Tahmini tutar. Faturadaki gerçek tutarı yaz.</p>' : ''}
      <div class="row2">
        <label class="field"><span>${inc ? 'Alınma' : 'Ödeme'} tarihi</span><input type="date" id="o-date" value="${today()}"></label>
        <label class="field"><span>Not</span><input type="text" id="o-note" maxlength="80" placeholder="İsteğe bağlı"></label>
      </div>
      <p class="err" id="o-err" hidden></p>
      <button type="submit" class="btn primary block">${verb} olarak işaretle</button>
      <div class="sheet-actions">
        <button type="button" class="btn ghost grow" data-act="editPlan" data-id="${p.id}">Planı düzenle</button>
        <button type="button" class="btn sm" id="o-setamt">Yalnızca tutarı kaydet</button>
        <button type="button" class="btn sm" id="o-skip">${o.status === 'skipped' ? 'Atlamayı geri al' : 'Bu dönemi atla'}</button>
      </div></form>`;
  }
  openSheet(`<div class="sheet-head"><div style="display:flex;gap:12px;align-items:center"><span class="mono ${inc ? 'income' : ''}">${esc(initials(p.name))}</span><div><h3>${esc(planName(p))}</h3><p>${esc(KINDS[p.kind]?.label || '')} · ${esc(p.category)}</p></div></div>
    <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>${body}`, el => {
    const undo = $('#o-undo', el);
    if (undo) undo.addEventListener('click', () => {
      const tx = o.tx;
      state.transactions = state.transactions.filter(t => t.id !== tx.id);
      commit(`${inc ? 'Alınmadı' : 'Ödenmedi'} olarak işaretlendi`, 'Geri al', () => { state.transactions.push(tx); commit('Geri alındı'); });
    });
    const form = $('#o-form', el);
    if (!form) return;
    const amt = $('#o-amount', el);
    bindAmount(amt);
    const oRate = o.cur ? o.amount / o.orig : 1;
    const fxh = () => { const h = $('#o-fxh', el); if (h) { const a = parseAmount(amt.value); h.textContent = a > 0 ? `≈ ${money(Math.round(a * oRate * 100) / 100)} · 1 ${SYMBOL[o.cur]} = ${sym()}${fmtRate(oRate)}` : ''; } };
    amt.addEventListener('input', fxh); fxh();
    const ov = () => (state.overrides[o.key] = state.overrides[o.key] || {});
    const cleanOv = () => { const v = state.overrides[o.key]; if (v && v.amount == null && !v.skip) delete state.overrides[o.key]; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const a = parseAmount(amt.value), date = $('#o-date', el).value;
      if (!(a > 0)) { const er = $('#o-err', el); er.textContent = 'Tutarı gir.'; er.hidden = false; return; }
      const d8 = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today(), nt = $('#o-note', el).value.trim();
      if (o.cur) markPaid(o, Math.round(a * oRate * 100) / 100, d8, nt, { cur: o.cur, orig: a, rate: Math.round(oRate * 10000) / 10000 });
      else markPaid(o, a, d8, nt);
    });
    $('#o-setamt', el).addEventListener('click', () => {
      const a = parseAmount(amt.value);
      if (!(a > 0)) return;
      ov().amount = a; commit('Tutar güncellendi');
    });
    $('#o-skip', el).addEventListener('click', () => {
      if (o.status === 'skipped') { delete ov().skip; cleanOv(); commit('Dönem yeniden takipte'); }
      else { ov().skip = true; commit('Bu dönem atlandı'); }
    });
  });
}
function markPaid(o, amount, date, note, fx) {
  const p = o.plan;
  const tx = { id: uid(), type: p.dir, amount, category: p.category, date, note: note || planTitle(p, o.index), planId: p.id, period: o.month, createdAt: Date.now() };
  if (!fx && o.cur && o.orig > 0) fx = { cur: o.cur, orig: o.orig, rate: Math.round(amount / o.orig * 10000) / 10000 };
  if (fx) Object.assign(tx, fx);
  state.transactions.push(tx);
  if (state.overrides[o.key]) { delete state.overrides[o.key].amount; if (!state.overrides[o.key].skip) delete state.overrides[o.key]; }
  commit(`${p.name}: ${p.dir === 'income' ? 'alındı' : 'ödendi'}`, 'Geri al', () => { state.transactions = state.transactions.filter(t => t.id !== tx.id); commit('Geri alındı'); });
}

/* ---- yedekleme ---- */
async function download(name, text, type) {
  if (FS && ShareP) {
    try {
      const { uri } = await FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' });
      await ShareP.share({ title: name, url: uri, dialogTitle: 'Dosyayı kaydet ya da gönder' });
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast('Dosya paylaşılamadı. Yedeği metin olarak kopyalayabilirsin.'); }
    return;
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch { toast('İndirme başlatılamadı. Yedeği metin olarak kopyalayabilirsin.'); }
}
function backupText() { return JSON.stringify({ app: 'moneta', exportedAt: new Date().toISOString(), ...state }, null, 2); }
function csvText() {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Tarih', 'Tür', 'Kategori', 'Tutar', 'Not', 'Ödeme planı', 'Dönem'].join(';')];
  for (const t of state.transactions.slice().sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([t.date, t.type === 'income' ? 'Gelir' : 'Gider', q(t.category), String(t.amount).replace('.', ','), q(t.note), q(t.planId ? planById(t.planId)?.name : ''), t.period || ''].join(';'));
  }
  return '﻿' + rows.join('\r\n');
}
function importData(text) {
  let data;
  try { data = JSON.parse(text); } catch { toast('Dosya okunamadı: geçerli bir JSON yedeği değil.'); return; }
  if (data && (data.kasaEkle || data.update)) { mergeImport(data); return; }
  if (!data || !Array.isArray(data.transactions)) { toast('Bu dosya bir Moneta yedeği gibi görünmüyor.'); return; }
  ask('Yedek geri yüklensin mi?', `Yedekte ${data.transactions.length} kayıt ve ${(data.plans || []).length} ödeme planı var. Şu anki verilerin bununla değiştirilecek.`, 'Geri yükle', false).then(ok => {
    if (!ok) return;
    delete data.app; delete data.exportedAt;
    state = normalize(data);
    commit('Yedek geri yüklendi');
  });
}

// "Ekle" paketi: kayıtları mevcut verilerin üstüne ekler; aynı paketi ikinci kez açmak çift kayıt oluşturmaz.
// "update" bölümü var olan ödeme planı ve borçları günceller (ör. banka yapılandırması):
//   update: { plans: [{ id, match: "akbank kart", set: { amount, count, start, ... } }], debts: [...] }
// Kayıt önce id ile, bulunamazsa adında "match" geçen tek kayıtla eşleştirilir. Yalnızca "set" içindeki alanlar değişir.
const UPD_FIELDS = {
  plans: { name: 'Ad', amount: 'Tutar', dueDay: 'Ödeme günü', count: 'Taksit sayısı', start: 'İlk ödeme ayı', freq: 'Sıklık', category: 'Kategori', note: 'Not', variable: 'Değişken tutar', autopay: 'Otomatik ödeme', paidUntil: 'Ödendiği son ay' },
  debts: { person: 'Kişi', amount: 'Tutar', date: 'Tarih', due: 'Vade', note: 'Not' },
};
function updVal(list, k, v) {
  if (v == null || v === '') return '—';
  if (k === 'amount') return money(+v);
  if ((k === 'start' || k === 'paidUntil') && /^\d{4}-\d{2}$/.test(v)) return monthLabel(v);
  if ((k === 'date' || k === 'due') && /^\d{4}-\d{2}-\d{2}$/.test(v)) return dateShort(v) + ' ' + v.slice(0, 4);
  if (typeof v === 'boolean') return v ? 'evet' : 'hayır';
  if (k === 'freq') return FREQS[v] || String(v);
  return String(v);
}
function planUpdates(data) {
  const out = [], missing = [];
  for (const list of ['plans', 'debts']) {
    const label = list === 'plans' ? 'name' : 'person';
    for (const u of (Array.isArray(data.update?.[list]) ? data.update[list] : [])) {
      if (!u || !u.set || typeof u.set !== 'object') continue;
      let cur = u.id && state[list].find(x => x.id === u.id);
      if (!cur && u.match) {
        const hits = state[list].filter(x => asc(x[label] || '').includes(asc(u.match)));
        if (hits.length === 1) cur = hits[0];
      }
      if (!cur) { missing.push(u.match || u.id); continue; }
      const changes = Object.entries(u.set).filter(([k, v]) => UPD_FIELDS[list][k] && String(cur[k] ?? '') !== String(v ?? ''));
      if (changes.length) out.push({ list, cur, changes, title: cur[label] });
    }
  }
  return { out, missing };
}
function mergeImport(data) {
  const pick = (arr, list) => (Array.isArray(arr) ? arr : []).filter(x => x && x.id && !state[list].some(y => y.id === x.id));
  const pl = normalize({ plans: pick(data.plans, 'plans') }).plans;
  const db = normalize({ debts: pick(data.debts, 'debts') }).debts;
  const tx = normalize({ transactions: pick(data.transactions, 'transactions') }).transactions;
  const rm = normalize({ reminders: pick(data.reminders, 'reminders') }).reminders;
  const { out: upd, missing } = planUpdates(data);
  const bits = [pl.length && `${pl.length} ödeme planı`, db.length && `${db.length} borç`, tx.length && `${tx.length} kayıt`, rm.length && `${rm.length} hatırlatıcı`].filter(Boolean);
  const miss = missing.length ? `Bulunamadı: ${missing.map(esc).join(', ')}. Adı farklı olabilir; elle düzenleyebilirsin.` : '';
  if (!bits.length && !upd.length) { toast(miss || 'Bu listedeki her şey zaten defterinde var ve güncel.'); return; }
  const updHtml = upd.map(u => `<div class="upd"><b>${esc(u.title)}</b><ul>${u.changes.map(([k, v]) =>
    `<li>${UPD_FIELDS[u.list][k]}: <s>${esc(updVal(u.list, k, u.cur[k]))}</s> → <b>${esc(updVal(u.list, k, v))}</b></li>`).join('')}</ul></div>`).join('');
  const head = upd.length && !bits.length ? 'Güncellensin mi?' : upd.length ? 'Eklensin ve güncellensin mi?' : 'Listedekiler eklensin mi?';
  const body = `${esc(data.title || 'Liste')}${bits.length ? `: ${bits.join(', ')} eklenecek.` : ''}${updHtml}${miss ? `<p class="muted small">${miss}</p>` : ''} Diğer kayıtların değişmez.${state.demo ? ' Örnek veriler temizlenecek.' : ''}`;
  ask(head, body, upd.length && !bits.length ? 'Güncelle' : 'Onayla', false).then(ok => {
    if (!ok) return;
    if (state.demo) state = emptyState(state.settings);
    state.plans.push(...pl); state.debts.push(...db); state.transactions.push(...tx); state.reminders.push(...rm);
    for (const u of upd) {
      const merged = { ...u.cur };
      for (const [k, v] of u.changes) merged[k] = ['amount', 'dueDay', 'count', 'freq'].includes(k) && v != null && v !== '' ? +v : v;
      const clean = normalize({ [u.list]: [merged] })[u.list][0];
      if (clean) Object.assign(u.cur, clean);
    }
    const done = [bits.length && `${bits.join(', ')} eklendi`, upd.length && `${upd.length} kayıt güncellendi`].filter(Boolean).join(', ');
    commit(done);
  });
}

/* ---- borç formu ---- */
function debtSheet(d, draft) {
  const edit = !!d, v = d || draft || {};
  let dir = v.dir || 'lent';
  const people = [...new Set(state.debts.map(x => x.person))];
  const pays = (d?.payments || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  openSheet(`<form class="form" id="debtForm" novalidate>
    <div class="sheet-head"><div><h3>${edit ? 'Borcu düzenle' : 'Yeni borç'}</h3><p>${edit ? `Kalan: <b>${dMoney(d, debtLeft(d), true)}</b> / ${dMoney(d, d.amount)}` : 'Gelir ve gider toplamlarına katılmaz.'}</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    ${draft?.heard ? `<p class="note-box">Duyduğum: “${esc(draft.heard)}”. Kontrol edip kaydet.</p>` : ''}
    <div class="seg wide" id="d-dir"><button type="button" data-v="lent"><i class="dot inc"></i>Borç verdim</button><button type="button" data-v="borrowed"><i class="dot exp"></i>Borç aldım</button></div>
    <label class="field"><span id="d-plbl">Kime?</span><input type="text" id="d-person" list="d-people" maxlength="40" placeholder="ör. Ahmet" value="${esc(v.person || '')}">
      <datalist id="d-people">${people.map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>
    <label class="amount-field"><select id="d-cur" class="cur-sel" aria-label="Para birimi" data-noi18n>${curOpts(v.cur || baseCur())}</select><input id="d-amount" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Tutar" value="${v.amount ? amountInputValue(+v.amount) : ''}"></label>
    <p class="muted small" id="d-fxh" style="margin:-6px 0 0" data-noi18n hidden></p>
    <div class="row2">
      <label class="field"><span>Tarih</span><input type="date" id="d-date" value="${v.date || today()}"></label>
      <label class="field"><span>Vade (isteğe bağlı)</span><input type="date" id="d-due" value="${v.due || ''}"><small>Vade günü hatırlatma gelir.</small></label>
    </div>
    <label class="field" id="d-ratef"><span>Aylık faiz % (isteğe bağlı)</span><input id="d-rate" inputmode="decimal" autocomplete="off" placeholder="ör. 3,5" value="${v.rate != null && v.rate !== '' ? trNum(+v.rate, 2) : ''}"><small>Kart ve esnek hesaplarda borç kapatma planı için kullanılır.</small></label>
    <label class="field"><span>Not</span><input type="text" id="d-note" maxlength="80" placeholder="İsteğe bağlı" value="${esc(v.note || '')}"></label>
    ${edit ? `<div class="field"><span>Geri ödemeler</span>
      ${pays.length ? `<ul class="list">${pays.map(p => `<li class="row" style="padding:2px 0"><span class="row-text"><b>${dMoney(d, p.amount)}</b><small>${dateLabel(p.date)}</small></span><button type="button" class="btn ghost sm" data-delpay="${p.id}">Sil</button></li>`).join('')}</ul>` : '<p class="muted small" style="margin:0">Henüz geri ödeme yok.</p>'}
      ${debtLeft(d) > 0 ? `<button type="button" class="btn sm" id="d-addpay" style="align-self:flex-start">Geri ödeme ekle</button>` : ''}</div>` : ''}
    <p class="err" id="d-err" hidden></p>
    <div class="sheet-actions">
      ${edit ? '<button type="button" class="btn ghost grow" id="d-del" style="color:var(--crit)">Sil</button>' : ''}
      <button type="submit" class="btn primary block" style="flex:1">${edit ? 'Kaydet' : 'Borcu ekle'}</button>
    </div></form>`, el => {
    const amt = $('#d-amount', el); bindAmount(amt);
    const dSel = $('#d-cur', el);
    const dfx = async () => {
      const c = dSel.value, h = $('#d-fxh', el);
      h.hidden = c === baseCur();
      if (h.hidden) return;
      let r = rateNow(c, d?.xr);
      if (!r) { h.textContent = I18N.t('Kur alınıyor…'); const x = await fxRate(c, baseCur(), today()); r = x?.rate; }
      const a = parseAmount(amt.value);
      h.textContent = r ? `${a > 0 ? `≈ ${money(Math.round(a * r))} · ` : ''}1 ${SYMBOL[c]} = ${sym()}${fmtRate(r)} · ${I18N.t('borç bu birimde takip edilir')}` : I18N.t('Kur alınamadı; elle yaz.');
    };
    dSel.addEventListener('change', dfx); amt.addEventListener('input', dfx); dfx();
    const drawDir = () => { $$('#d-dir button', el).forEach(b => b.classList.toggle('on', b.dataset.v === dir)); $('#d-plbl', el).textContent = dir === 'lent' ? 'Kime verdin?' : 'Kimden aldın?'; $('#d-ratef', el).hidden = dir !== 'borrowed'; };
    drawDir();
    $('#d-dir', el).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { dir = b.dataset.v; drawDir(); } });
    if (!v.person) setTimeout(() => $('#d-person', el).focus(), 50);
    if (edit) {
      $('#d-del', el).addEventListener('click', async () => {
        if (!(await ask('Borç silinsin mi?', `${esc(d.person)} · ${dMoney(d, d.amount)} kaydı ve geri ödemeleri silinecek.`))) { debtSheet(d); return; }
        state.debts = state.debts.filter(x => x.id !== d.id); commit('Borç silindi');
      });
      $$('[data-delpay]', el).forEach(b => b.addEventListener('click', () => { d.payments = d.payments.filter(p => p.id !== b.dataset.delpay); save(); render(); debtSheet(d); }));
      $('#d-addpay', el)?.addEventListener('click', () => debtPaySheet(d));
    }
    $('#debtForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const err = $('#d-err', el), fail = m => { err.textContent = m; err.hidden = false; };
      const person = $('#d-person', el).value.trim().replace(/\s+/g, ' '), amount = parseAmount(amt.value);
      const date = $('#d-date', el).value || today(), due = $('#d-due', el).value || null;
      if (!person) return fail('Kişinin adını yaz.');
      if (!(amount > 0)) return fail('Tutarı gir.');
      const rv = $('#d-rate', el).value.trim(), rate = rv === '' ? null : parseAmount(rv);
      if (rv !== '' && !(rate >= 0 && rate < 100)) return fail('Faizi yüzde olarak yaz (ör. 3,5).');
      const dc = dSel.value !== baseCur() ? dSel.value : null;
      const obj = { person, dir, amount, date, due, note: $('#d-note', el).value.trim(), rate: dir === 'borrowed' ? rate : null, cur: dc, xr: dc ? (rateNow(dc, d?.xr) || null) : null };
      if (edit) { Object.assign(d, obj); commit('Borç güncellendi'); return; }
      const nd = { id: uid(), payments: [], createdAt: Date.now(), ...obj };
      state.debts.push(nd);
      commit('Borç eklendi', 'Geri al', () => { state.debts = state.debts.filter(x => x.id !== nd.id); commit('Geri alındı'); });
    });
  });
}
function debtPaySheet(d, draft) {
  const left = debtLeft(d);
  openSheet(`<form class="form" id="dpForm" novalidate>
    <div class="sheet-head"><div><h3>${esc(d.person)}: geri ödeme</h3><p>${d.dir === 'lent' ? 'Sana yapılan ödeme' : 'Senin yaptığın ödeme'} · kalan ${dMoney(d, left, true)}</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    ${draft?.heard ? `<p class="note-box">Duyduğum: “${esc(draft.heard)}”.</p>` : ''}
    <label class="amount-field"><span class="cur" data-noi18n>${esc(dCur(d) ? SYMBOL[d.cur] : sym())}</span><input id="dp-amount" inputmode="decimal" autocomplete="off" aria-label="Tutar" value="${amountInputValue(draft?.amount || left)}"></label>
    <label class="field"><span>Tarih</span><input type="date" id="dp-date" value="${draft?.date || today()}"></label>
    <p class="err" id="dp-err" hidden></p>
    <button type="submit" class="btn primary block">Ödemeyi kaydet</button></form>`, el => {
    const amt = $('#dp-amount', el); bindAmount(amt);
    $('#dpForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const a = parseAmount(amt.value);
      if (!(a > 0)) { const er = $('#dp-err', el); er.textContent = 'Tutarı gir.'; er.hidden = false; return; }
      const p = { id: uid(), amount: Math.min(a, left), date: $('#dp-date', el).value || today() };
      d.payments = [...(d.payments || []), p];
      commit(debtLeft(d) <= 0 ? `${d.person}: borç kapandı` : `${d.person}: ${dMoney(d, p.amount)} ödeme kaydedildi`, 'Geri al', () => { d.payments = d.payments.filter(x => x.id !== p.id); commit('Geri alındı'); });
    });
  });
}

/* ---- hatırlatıcı formu ---- */
function reminderSheet(r, draft) {
  const edit = !!r, v = r || draft || {};
  openSheet(`<form class="form" id="remForm" novalidate>
    <div class="sheet-head"><div><h3>${edit ? 'Hatırlatıcıyı düzenle' : 'Yeni hatırlatıcı'}</h3><p>${isNative ? 'Zamanı gelince bildirim gelir.' : 'Bildirimler mobil uygulamada gelir.'}</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    ${draft?.heard ? `<p class="note-box">Duyduğum: “${esc(draft.heard)}”. Kontrol edip kaydet.</p>` : ''}
    <label class="field"><span>Ne hatırlatılsın?</span><input type="text" id="r-title" maxlength="80" placeholder="ör. Kiracıyı ara" value="${esc(v.title || '')}"></label>
    <div class="row2">
      <label class="field"><span>Tarih</span><input type="date" id="r-date" value="${v.date || today()}"></label>
      <label class="field"><span>Saat</span><input type="time" id="r-time" class="input" value="${v.time || pad(+state.settings.notifyHour || 9) + ':00'}"></label>
    </div>
    <label class="field"><span>Tekrar</span><select id="r-rep">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}" ${k === (v.repeat || 'none') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="field"><span>Not</span><input type="text" id="r-note" maxlength="80" placeholder="İsteğe bağlı" value="${esc(v.note || '')}"></label>
    ${edit && r.done ? '<label class="check"><input type="checkbox" id="r-reopen"><span>Yeniden aç<small>Tamamlandı işaretini kaldırır.</small></span></label>' : ''}
    <p class="err" id="r-err" hidden></p>
    <div class="sheet-actions">
      ${edit ? '<button type="button" class="btn ghost grow" id="r-del" style="color:var(--crit)">Sil</button>' : ''}
      <button type="submit" class="btn primary block" style="flex:1">${edit ? 'Kaydet' : 'Hatırlatıcı kur'}</button>
    </div></form>`, el => {
    if (!v.title) setTimeout(() => $('#r-title', el).focus(), 50);
    if (edit) $('#r-del', el).addEventListener('click', async () => {
      if (!(await ask('Hatırlatıcı silinsin mi?', `“${esc(r.title)}” silinecek.`))) { reminderSheet(r); return; }
      state.reminders = state.reminders.filter(x => x.id !== r.id); commit('Hatırlatıcı silindi');
    });
    $('#remForm', el).addEventListener('submit', e => {
      e.preventDefault();
      const err = $('#r-err', el), fail = m => { err.textContent = m; err.hidden = false; };
      const title = $('#r-title', el).value.trim(), date = $('#r-date', el).value, time = $('#r-time', el).value || '09:00';
      if (!title) return fail('Neyin hatırlatılacağını yaz.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('Tarih seç.');
      const obj = { title, date, time, repeat: $('#r-rep', el).value, day: +date.slice(8), note: $('#r-note', el).value.trim() };
      if (edit) { Object.assign(r, obj); if ($('#r-reopen', el)?.checked) r.done = false; commit('Hatırlatıcı güncellendi'); return; }
      if (remAt(date, time) < new Date() && obj.repeat === 'none') return fail('Bu zaman geçmiş. İleri bir tarih ya da saat seç.');
      state.reminders.push({ id: uid(), done: false, createdAt: Date.now(), ...obj });
      if (isNative && state.settings.notify) enableReminders().catch(() => {});
      commit(`Hatırlatıcı kuruldu: ${remWhenText(obj)}`);
    });
  });
}

/* ---- sesli / yazılı hızlı ekleme ---- */
const SpeechP = plugin('SpeechRecognition');
const WebSR = window.SpeechRecognition || window.webkitSpeechRecognition;
const voiceSupported = () => !!(SpeechP || WebSR);
let stopListening = null;
sheet.addEventListener('close', () => { if (stopListening) stopListening(); });
// iOS'ta tanıma, dinleme durdurulmadan sonuç vermez: anlık sonuçlar dinlenir, konuşma
// 1,6 sn durunca (ya da mikrofona yeniden dokunulunca) dinleme bitirilir.
function listenIOS(onPartial) {
  return new Promise((resolve, reject) => {
    let last = '', done = false, idle, hard, handle;
    const finish = async () => {
      if (done) return;
      done = true; stopListening = null;
      clearTimeout(idle); clearTimeout(hard);
      try { await SpeechP.stop(); } catch { /* zaten durmuş olabilir */ }
      try { handle && handle.remove(); } catch { /* yok say */ }
      resolve(last);
    };
    stopListening = finish;
    Promise.resolve(SpeechP.addListener('partialResults', d => {
      const t = d && d.matches && d.matches[0];
      if (!t || done) return;
      last = t; onPartial && onPartial(t);
      clearTimeout(idle); idle = setTimeout(finish, 1600);
    })).then(async h => {
      handle = h;
      // Önceki (yarım kalmış) bir dinleme hâlâ açıksa önce kapat; "Ongoing speech recognition" hatasında bir kez daha dene
      try { await SpeechP.stop(); } catch { /* yok say */ }
      await new Promise(r => setTimeout(r, 250));
      const opts = { language: I18N.speech, maxResults: 1, partialResults: true, popup: false };
      try { return await SpeechP.start(opts); } catch (e) {
        if (!/ongoing/i.test(String(e && e.message))) throw e;
        try { await SpeechP.stop(); } catch { /* yok say */ }
        await new Promise(r => setTimeout(r, 700));
        return SpeechP.start(opts);
      }
    })
      .then(() => { idle = setTimeout(finish, 7000); hard = setTimeout(finish, 15000); })
      .catch(e => { if (done) return; done = true; stopListening = null; clearTimeout(idle); clearTimeout(hard); try { handle && handle.remove(); } catch { /* yok say */ } reject(new Error(e && e.message ? 'Ses tanınamadı: ' + e.message : 'Ses tanınamadı.')); });
  });
}
async function listen(onPartial) {
  if (SpeechP) {
    const { available } = await SpeechP.available();
    if (!available) throw new Error('Bu cihazda ses tanıma kullanılamıyor.');
    let perm = await SpeechP.checkPermissions();
    if (perm.speechRecognition !== 'granted') perm = await SpeechP.requestPermissions();
    if (perm.speechRecognition !== 'granted') throw new Error('Mikrofon izni verilmedi. Telefon ayarlarından izin verebilirsin.');
    if (Cap.getPlatform && Cap.getPlatform() === 'ios') return listenIOS(onPartial);
    const r = await SpeechP.start({ language: I18N.speech, maxResults: 1, prompt: I18N.t('Söyle: “markete 450 lira harcadım”'), partialResults: false, popup: true });
    return (r.matches && r.matches[0]) || '';
  }
  // Tarayıcı: anlık sonuçlar gösterilir; konuşma durunca ya da mikrofona dokununca biter
  return new Promise((resolve, reject) => {
    const r = new WebSR();
    let last = '', done = false, idle, hard;
    const end = (fn, v) => { if (done) return; done = true; stopListening = null; clearTimeout(idle); clearTimeout(hard); try { r.abort(); } catch { /* yok say */ } fn(v); };
    const finish = () => end(resolve, last);
    stopListening = finish;
    r.lang = I18N.speech; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = e => {
      last = Array.from(e.results).map(x => x[0].transcript).join(' ').trim();
      if (last && onPartial) onPartial(last);
      clearTimeout(idle);
      if (e.results[e.results.length - 1].isFinal) finish(); else idle = setTimeout(finish, 1600);
    };
    r.onerror = e => {
      if (e.error === 'aborted') return;
      if (last) return finish();
      end(reject, new Error(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Mikrofon izni verilmedi. Ayarlar → Safari → Mikrofon bölümünden izin verebilirsin.' : e.error === 'no-speech' ? 'Ses duyulmadı, tekrar dene.' : 'Ses tanınamadı, yazarak da ekleyebilirsin.'));
    };
    r.onend = () => finish();
    hard = setTimeout(finish, 15000);
    try { r.start(); } catch (e) { end(reject, new Error('Ses tanıma başlatılamadı, yazarak ekleyebilirsin.')); }
  });
}
const QUICK_EXAMPLES = ['markete 450 lira harcadım', 'maaş 68 bin geldi', "Ahmet'e 2 bin lira borç verdim", "yarın saat 10'da kiracıyı aramayı hatırlat", 'dün benzine 1500 lira', "her ayın 1'inde sayaç okumayı hatırlat"];
function routeCommand(cmd) {
  if (cmd.kind === 'reminder') return reminderSheet(null, cmd);
  if (cmd.kind === 'debt') return debtSheet(null, cmd);
  if (cmd.kind === 'debtpay') { const d = debtById(cmd.debtId); return d ? debtPaySheet(d, cmd) : debtSheet(null, cmd); }
  return txSheet(null, cmd);
}
function quickSheet(autoListen) {
  openSheet(`<form class="form" id="qForm" novalidate>
    <div class="sheet-head"><div><h3>Söyle ya da yaz</h3><p>Gelir, gider, borç ya da hatırlatıcı. Kaydetmeden önce kontrol edersin.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <div class="voice-row">
      <input type="text" id="q-text" autocomplete="off" placeholder="ör. markete 450 lira harcadım" aria-label="Ne oldu?">
      ${voiceSupported() ? `<button type="button" class="mic-btn" id="q-mic" aria-label="Konuşarak söyle">${ICON.mic}</button>` : ''}
    </div>
    <p class="muted small" id="q-state" style="margin:-4px 0 0">${voiceSupported() ? 'Mikrofona dokun ve konuş.' : 'Bu tarayıcıda ses tanıma yok; yazarak ekleyebilirsin.'}</p>
    <div class="chips">${QUICK_EXAMPLES.map(x => `<button type="button" class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <button type="submit" class="btn primary block">Devam</button>
    <button type="button" class="btn block scan-line" data-act="scan">${ICON.camera}<span>Fiş / fatura fotoğrafından ekle</span></button></form>`, el => {
    const inp = $('#q-text', el), stateEl = $('#q-state', el), mic = $('#q-mic', el);
    const go = () => { const t = inp.value.trim(); if (!t) { inp.focus(); return; } routeCommand(parseCommand(t)); };
    $('#qForm', el).addEventListener('submit', e => { e.preventDefault(); go(); });
    $$('[data-ex]', el).forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.ex; inp.focus(); }));
    const startListen = async () => {
      if (!mic) return;
      if (mic.classList.contains('on')) { if (stopListening) stopListening(); return; }
      mic.classList.add('on'); stateEl.textContent = 'Dinliyorum… bitince sus ya da mikrofona dokun.';
      try {
        const t = await listen(part => { inp.value = part; stateEl.textContent = 'Dinliyorum… bitince sus ya da mikrofona dokun.'; });
        mic.classList.remove('on');
        if (!t) { stateEl.textContent = 'Ses duyulmadı, tekrar dene ya da yaz.'; return; }
        inp.value = t; stateEl.textContent = `Duyduğum: “${t}”`;
        setTimeout(go, 350);
      } catch (e) { mic.classList.remove('on'); stateEl.textContent = e.message || 'Ses tanınamadı.'; }
    };
    mic?.addEventListener('click', startListen);
    if (autoListen && mic) startListen(); else setTimeout(() => inp.focus(), 50);
  });
}

/* ================= fiş / fatura fotoğrafından kayıt ================= */
// Fotoğraf seçilir (kamera ya da galeri), küçültülür, yazıları okunur (iOS: Apple Vision, cihazda;
// diğerleri: Tesseract.js) ve toplam tutar, tarih, işyeri adı ile kayıt formu doldurulur.
function pickImage() {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    inp.addEventListener('change', () => { resolve(inp.files && inp.files[0] || null); inp.remove(); });
    document.body.appendChild(inp); inp.click();
  });
}
async function imageToCanvas(file, max = 2000) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Fotoğraf açılamadı.')); i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
// Vision her kelime grubunu ayrı kutu olarak döndürür; aynı satırdakiler (ör. "TOPLAM" ve "*245,50") birleştirilir
function groupLines(items) {
  const sorted = items.slice().sort((a, b) => a.y - b.y || a.x - b.x), lines = [];
  for (const it of sorted) {
    const cy = it.y + it.h / 2;
    const line = lines.find(l => Math.abs(l.cy - cy) < Math.max(l.h, it.h) * 0.55);
    if (line) { line.parts.push(it); line.cy = (line.cy + cy) / 2; line.h = Math.max(line.h, it.h); }
    else lines.push({ cy, h: it.h, parts: [it] });
  }
  return lines.sort((a, b) => a.cy - b.cy).map(l => l.parts.sort((a, b) => a.x - b.x).map(p => p.text).join(' '));
}
let tessLoad = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!navigator.onLine) return Promise.reject(new Error('Fiş okuma ilk kullanımda internet bağlantısı ister.'));
  return tessLoad || (tessLoad = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    sc.onload = () => res(window.Tesseract);
    sc.onerror = () => { tessLoad = null; rej(new Error('Fiş okuma aracı yüklenemedi; internet bağlantını kontrol et.')); };
    document.head.appendChild(sc);
  }));
}
async function readReceiptLines(file) {
  const canvas = await imageToCanvas(file);
  if (OcrP) {
    const image = canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
    try {
      const { items } = await OcrP.recognize({ image });
      return groupLines(items || []);
    } catch (e) {
      // eski uygulama sürümünde eklenti yoksa web yöntemine geç
      if (!/not implemented|unimplemented|not available/i.test(e.message || '')) throw e;
    }
  }
  return tesseractLines(canvas);
}
function rotateCanvas(src, deg) {
  const c = document.createElement('canvas'), side = deg % 180 !== 0;
  c.width = side ? src.height : src.width; c.height = side ? src.width : src.height;
  const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
// Fiş yan ya da ters çekilmiş olabilir: yatay fotoğrafta iki yan yön, dikeyde düz (gerekirse ters) denenir;
// Tesseract'ın güven puanı en yüksek olan okuma alınır.
async function tesseractLines(canvas) {
  const T = await loadTesseract();
  const worker = await T.createWorker('tur+eng');
  try {
    const tries = canvas.width > canvas.height ? [90, 270] : [0, 180];
    let best = null;
    for (const deg of tries) {
      const { data } = await worker.recognize(deg ? rotateCanvas(canvas, deg) : canvas);
      if (!best || data.confidence > best.confidence) best = data;
      if (deg === 0 && data.confidence >= 60) break;
    }
    return String(best.text || '').split('\n');
  } finally { worker.terminate(); }
}
// Türkçe fiş/fatura tutarı: "1.234,56", "245,50", "*245,50", "245.50"
const RC_AMT = /(?:^|[\s*₺:=])(\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+,\d{2}|\d{1,3}(?:,\d{3})*\.\d{2}|\d+\.\d{2})(?!\d)/g;
function receiptAmounts(line) {
  const out = [];
  for (const m of String(line).matchAll(RC_AMT)) { const n = parseAmount(m[1].replace(/\s/g, '')); if (n > 0 && n < 1e7) out.push(n); }
  return out;
}
function parseReceipt(lines) {
  lines = lines.map(l => String(l).trim()).filter(Boolean);
  const A = lines.map(asc);
  // 1) Tutar: önce "ödenecek / genel toplam / toplam" satırları (KDV ve ara toplam hariç), sonra en büyük tutar
  let amount = null;
  const prio = [/odenecek (tutar|toplam)|odenecek$|fatura tutari|genel toplam|toplam tutar|tahsil edilen/, /\btoplam\b|\btop\b|\btutar\b|\btotal\b/];
  for (const re of prio) {
    for (let i = A.length - 1; i >= 0 && amount == null; i--) {
      if (!re.test(A[i]) || /kdv|ara ?toplam|indirim|para ustu|nakit|kart no/.test(A[i])) continue;
      const own = receiptAmounts(lines[i]);
      const next = own.length ? own : receiptAmounts(lines[i + 1] || '');
      if (next.length) amount = next[next.length - 1];
    }
    if (amount != null) break;
  }
  if (amount == null) {
    // "TOPLAM" okunamadıysa: hem toplam hem ödeme satırında geçen (tekrarlanan) tutar, yoksa en büyüğü.
    // Ara toplam ve indirim satırları hariç tutulur.
    const all = lines.filter((l, i) => !/ara ?toplam|indirim|kdv/.test(A[i])).flatMap(receiptAmounts);
    const cnt = {}; all.forEach(n => { cnt[n] = (cnt[n] || 0) + 1; });
    const rep = all.filter(n => cnt[n] > 1);
    if (rep.length) amount = Math.max(...rep); else if (all.length) amount = Math.max(...all);
  }
  // 2) Tarih: gg.aa.yyyy / gg/aa/yyyy / gg-aa-yy (son ödeme tarihi tercih edilmez; işlem tarihi alınır)
  let date = null;
  for (let i = 0; i < lines.length && !date; i++) {
    if (/son odeme/.test(A[i])) continue;
    const m = lines[i].match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
    if (!m) continue;
    let [, d, mo, y] = m.map(Number); if (y < 100) y += 2000;
    if (mo >= 1 && mo <= 12 && y >= 2000 && y <= 2100 && d >= 1 && d <= daysIn(y, mo)) {
      const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (iso <= ymd(addDays(new Date(), 1))) date = iso;
    }
  }
  // 3) İşyeri: ilk anlamlı yazı satırı (tarih, saat, adres, fiş no, vergi bilgisi değil)
  const merchant = lines.find((l, i) => /\p{L}{3,}/u.test(l) && !/tarih|saat|fis|fatura|vergi|v\.?d\.?|vkn|tckn|ettn|mersis|musteri|kasiyer|personel|kopya|adres|mah\.|cad\.|sok\.|no:|tel|www|e-?arsiv|kdv|\d{4,}/.test(A[i]) && !receiptAmounts(l).length) || '';
  const all = ' ' + A.join(' ') + ' ';
  // ödeme şekli ve yasal satırlar kategori tahminini bozmasın (KREDİ KARTI, VERGİ DAİRESİ, e-Arşiv Fatura…)
  const clean = (' ' + A.filter(l => !/musteri|kasiyer|vergi|vkn|tckn|ettn|mersis|adres|kart|odeme|toplam|kdv|indirim/.test(l)).join(' ') + ' ').replace(/kredi karti|banka karti|kart no|nakit|vergi dairesi|vergi no|\bv\.? ?d\b\.?|e-?arsiv fatura|e-?fatura|fatura no|\bkdv\b|topkdv|ara ?toplam/g, ' ');
  const category = guessCategory(clean, 'expense');
  // yalnız faturalarda açık ödemeyle eşleştir (market fişindeki "KREDI KARTI" satırı kart borcu sanılmasın)
  const occ = /fatura/.test(all) ? matchPlanOcc(all.replace(/kredi karti|banka karti/g, ' '), 'expense') : null;
  return { amount, date, merchant: merchant.replace(/\s+/g, ' ').slice(0, 40), category, occKey: occ ? occ.key : null };
}
async function scanReceipt() {
  const file = await pickImage();
  if (!file) return;
  toast('Fiş okunuyor…');
  try {
    const lines = await readReceiptLines(file);
    if (!lines.some(l => /\d/.test(l))) throw new Error('Fotoğrafta yazı bulunamadı. Fişi düz ve aydınlık çekip tekrar dene.');
    const r = parseReceipt(lines);
    const bits = [r.merchant && `“${r.merchant}”`, r.amount && money(r.amount), r.date && dateShort(r.date)].filter(Boolean);
    txSheet(null, { type: 'expense', amount: r.amount, date: r.date || today(), category: r.category, note: r.merchant, occKey: r.occKey,
      scanned: bits.length ? `Fişten okunan: ${bits.join(' · ')}. Kontrol edip kaydet.` : 'Fişten tutar okunamadı; bilgileri elle girebilirsin.' });
  } catch (e) {
    toast(e.message || 'Fiş okunamadı.');
  }
}

/* ================= sesli / yazılı komut ayrıştırıcı ================= */
// "markete 450 lira harcadım", "maaş 68 bin geldi", "Ahmet'e 2 bin borç verdim",
// "yarın saat 10'da faturayı hatırlat" gibi cümleleri kayda çevirir. Sonuç her zaman düzenlenebilir
// bir formda gösterilir; ayrıştırıcı yalnızca formu doldurur. Eşleştirme, Türkçe harfler ASCII'ye
// çevrilmiş küçük harfli metin üzerinde yapılır (JS'de \b ve \w Türkçe harfleri tanımaz).
const asc = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû’]/g, c => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u', '’': "'" }[c]));
const NUMW = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
const MONTH_IDX = { ocak: 0, subat: 1, mart: 2, nisan: 3, mayis: 4, haziran: 5, temmuz: 6, agustos: 7, eylul: 8, ekim: 9, kasim: 10, aralik: 11 };
const WDAY_IDX = { pazar: 0, pazartesi: 1, sali: 2, carsamba: 3, persembe: 4, cuma: 5, cumartesi: 6 };
const CAT_WORDS = [
  ['Kredi kartı', /kredi karti|kart borcu|ekstre/],
  ['Market', /market|migros|\bbim\b|a101|\bsok\b|carrefour|manav|bakkal|kasap|firin|ekmek|\bsut\b|alisveris|pazardan/],
  ['Yeme-içme', /yemek|restoran|lokanta|kahve|kafe|cafe|doner|pizza|burger|\bcay\b|kahvalti|tatli/],
  ['Ulaşım', /benzin|akaryakit|mazot|motorin|yakit|taksi|otobus|metro|dolmus|otopark|kopru|otoyol|\bhgs\b|\bogs\b|uber|istanbulkart|marmaray/],
  ['Aidat', /aidat/],
  ['Fatura', /elektrik|dogalgaz|dogal gaz|\bsu fatura|\bsuya\b|internet|telefon fatura|fatura|turkcell|vodafone|telekom/],
  ['Kira', /\bkira/],
  ['Sağlık', /eczane|ilac|doktor|hastane|muayene|\bdis\b|disci|saglik|tahlil/],
  ['Eğitim', /okul|kurs|kitap|kirtasiye|egitim|dershane|universite/],
  ['Giyim', /giyim|elbise|ayakkabi|pantolon|gomlek|\bmont\b|ceket|kazak|tisort|etek|canta|polar|sweat|boyner|lc ?waikiki|defacto|koton|\bzara\b|\bh ?& ?m\b|mango|beymen|ipekyol|colin'?s|\bltb\b|columbia|hilfiger|\bflo\b|\bnike\b|adidas|decathlon|mavi jeans/],
  ['Eğlence', /sinema|konser|tiyatro|tatil|\boyun|eglence|\bmac\b/],
  ['Abonelik', /netflix|spotify|youtube|disney|exxen|blutv|abonelik|amazon prime|icloud/],
  ['Sigorta', /sigorta|kasko/], ['Vergi', /vergi|\bmtv\b|ceza|\bharc/],
  ['Kredi', /kredi|taksit/],
];
const INC_CAT_WORDS = [['Maaş', /maas/], ['Prim / ikramiye', /prim|ikramiye/], ['Kira geliri', /kira/], ['Yatırım', /faiz|temettu|yatirim|hisse|\bfon\b|doviz/]];
const STOP = new Set(['bana', 'ben', 'benim', 'borc', 'borcu', 'borcum', 'borcumu', 'borcunu', 'borclu', 'borcluyum', 'verdim', 'aldim', 'lira', 'tl', 'odunc', 'olarak', 'icin', 've', 'bir', 'geri', 'odedi', 'odedim', 'verdi', 'dun', 'bugun', 'yarin', 'kurus', 'alacak', 'alacagim', 'para', 'parasi', 'bin', 'yuz', 'milyon']);

const trimTok = w => w.replace(/'.*$/, '').replace(/[.,!?;:]+$/, '');
const numTokVal = w => (/^\d+(?:[.,]\d+)*$/.test(w) ? parseAmount(w) : (NUMW[w] ?? null));
// Sayı dizileri: "68 bin", "2 bin 500", "iki yuz elli", "1.250,50", "3 bin bucuk"
function findAmounts(s) {
  const toks = s.split(/\s+/).filter(Boolean), out = [];
  let i = 0;
  while (i < toks.length) {
    const w = trimTok(toks[i]);
    if (numTokVal(w) == null && !/^(yuz|bin|milyon)$/.test(w)) { i++; continue; }
    let total = 0, cur = 0, j = i, lastMul = 1, words = true;
    for (; j < toks.length; j++) {
      const t = trimTok(toks[j]), v = numTokVal(t);
      if (v != null) { if (/\d/.test(t)) words = false; cur += v; }
      else if (t === 'yuz') { cur = (cur || 1) * 100; lastMul = 100; }
      else if (t === 'bin') { total += (cur || 1) * 1000; cur = 0; lastMul = 1000; }
      else if (t === 'milyon') { total += (cur || 1) * 1e6; cur = 0; lastMul = 1e6; }
      else if (t === 'bucuk') cur += lastMul >= 1000 ? lastMul / 2 : 0.5;
      else break;
      if (toks[j].includes("'")) { j++; break; } // "450'ye" gibi ekli sayı diziyi bitirir
    }
    const value = total + cur, next = trimTok(toks[j] || '');
    const currency = /^(lira|liralik|lirasi|tl|try|kurus)$/.test(next) || (next === 'turk' && /^lira/.test(toks[j + 1] || ''));
    if (value > 0) out.push({ value, words, currency });
    i = Math.max(j, i + 1);
  }
  return out;
}
function pickAmount(s) {
  const all = findAmounts(s);
  const withCur = all.filter(a => a.currency);
  if (withCur.length) return withCur[withCur.length - 1].value;
  const pool = all.filter(a => !a.words || a.value >= 10);
  return pool.length ? pool.reduce((a, b) => (b.value > a.value ? b : a)).value : null;
}
// Saat: "saat 10", "saat 10:30", "aksam 8", "3 bucukta", "sabah"
function extractTime(s, tx) {
  let time = null;
  const mod = (s.match(/\b(sabah|ogleden sonra|oglen|ogle|aksam|gece)\b/) || [])[1];
  const m = s.match(/\bsaat\s*(\d{1,2})(?:[:.](\d{2}))?(\s*bucuk)?('\w*)?/) || s.match(tx ? /\b(\d{1,2}):(\d{2})\b('\w*)?/ : /\b(\d{1,2})[:.](\d{2})\b(?!\.\d)('\w*)?/)
    || (mod && s.match(new RegExp(mod + '\\s+(\\d{1,2})(?:[:.](\\d{2}))?(\\s*bucuk)?(\'\\w*)?')));
  if (m) {
    let h = +m[1];
    const mi = m[2] && /^\d{2}$/.test(m[2]) ? +m[2] : (m[3] ? 30 : 0);
    if (mod && /aksam|gece|ogleden/.test(mod) && h < 12) h += 12;
    if (h <= 23 && mi <= 59) time = `${pad(h)}:${pad(mi)}`;
    s = s.replace(m[0], ' ');
  } else if (mod) time = { sabah: '09:00', aksam: '19:00', gece: '22:00' }[mod] || '12:00';
  if (mod) s = s.replace(mod, ' ');
  return { time, s };
}
// Tarih: bugun, yarin, dun, 3 gun once/sonra, pazartesi, ayin 15'i, 15 aralik, 15.12.2026
function extractDate(s, future) {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const mk = (y, mo, d) => new Date(y, mo, Math.min(d, daysIn(y, mo + 1)));
  let date = null, m;
  const rules = [
    [/\b(obur|oburgun|obursu|ertesi)\s*gun\b/, () => addDays(t0, 2)],
    [/\b(evvelsi|onceki)\s*gun\b/, () => addDays(t0, -2)],
    [/\bbugun\b/, () => t0], [/\byarin\b/, () => addDays(t0, 1)], [/\bdun\b/, () => addDays(t0, -1)],
    [/\b(\d{1,2})\s*gun\s*(once|evvel)\b/, x => addDays(t0, -x[1])],
    [/\b(\d{1,2})\s*gun\s*sonra\b/, x => addDays(t0, +x[1])],
    [/\bhaftaya\b|\bgelecek hafta\b/, () => addDays(t0, 7)],
    [/(?<![\d.,/])(0?[1-9]|[12]\d|3[01])[./](0?[1-9]|1[0-2])(?:[./](\d{4}|\d{2}))?(?![\d/]|[.,]\d)/, x => {
      if (x[3]) return mk(x[3].length === 2 ? 2000 + +x[3] : +x[3], x[2] - 1, +x[1]);
      let d = mk(t0.getFullYear(), x[2] - 1, +x[1]);
      if (future && d < t0) d = mk(t0.getFullYear() + 1, x[2] - 1, +x[1]);
      if (!future && d > t0) d = mk(t0.getFullYear() - 1, x[2] - 1, +x[1]);
      return d;
    }],
    [/\b(\d{1,2})('\w*)?\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)\w*/, x => {
      let d = mk(t0.getFullYear(), MONTH_IDX[x[3]], +x[1]);
      if (future && d < t0) d = mk(d.getFullYear() + 1, d.getMonth(), +x[1]);
      if (!future && d > t0) d = mk(d.getFullYear() - 1, d.getMonth(), +x[1]);
      return d;
    }],
    [/\bayin\s+(\d{1,2})('\w*)?/, x => {
      let d = mk(t0.getFullYear(), t0.getMonth(), +x[1]);
      if (future && d < t0) d = mk(t0.getFullYear(), t0.getMonth() + 1, +x[1]);
      return d;
    }],
    [/\b(pazartesi|sali|carsamba|persembe|cumartesi|cuma|pazar)(\s*gunu)?\b/, x => {
      const diff = (WDAY_IDX[x[1]] - t0.getDay() + 7) % 7;
      return future ? addDays(t0, diff || 7) : addDays(t0, diff ? diff - 7 : 0);
    }],
  ];
  for (const [re, fn] of rules) if ((m = s.match(re))) { date = ymd(fn(m)); s = s.replace(m[0], ' '); break; }
  return { date, s };
}
function extractRepeat(s) {
  const map = [[/\bher\s+gun\b|\bher gun\b/, 'daily'], [/\bher\s+hafta\b|\bhaftalik\b/, 'weekly'], [/\bher\s+ay\b|\baylik\b/, 'monthly'], [/\bher\s+(yil|sene)\b|\byillik\b/, 'yearly']];
  for (const [re, v] of map) if (re.test(s)) return { repeat: v, s: s.replace(re, ' ').replace(/\bher\b/, ' ') };
  if (/\bher\s+ayin\b/.test(s)) return { repeat: 'monthly', s: s.replace(/\bher\s+/, ' ') };
  return { repeat: 'none', s };
}
// Borçtaki kişi: önce kesme işaretli özel isim (Ahmet'e, Ayşe'den), sonra büyük harfle başlayan kelime
function findPerson(orig) {
  const toks = String(orig).replace(/[“”"]/g, ' ').replace(/’/g, "'").split(/\s+/).filter(Boolean);
  const ok = c => c.length > 1 && !STOP.has(asc(c)) && !/\d/.test(c) && NUMW[asc(c)] == null;
  for (const w of toks) {
    const [base, suf] = w.split("'");
    if (suf !== undefined && /^\p{L}+$/u.test(base) && ok(base)) return { name: base, suffix: asc(suf) };
  }
  for (const w of toks) { const c = trimTok(w); if (ok(c) && /^\p{Lu}/u.test(c)) return { name: c, suffix: '' }; }
  const first = toks.map(trimTok).find(ok);
  if (!first) return null;
  const name = first.replace(/(ya|ye|dan|den|tan|ten)$/i, '');
  return { name: name.charAt(0).toLocaleUpperCase('tr-TR') + name.slice(1), suffix: '' };
}
function guessCategory(s, type) {
  const cats = state.categories[type];
  const custom = cats.find(c => c.length > 2 && s.includes(asc(c)));
  if (custom) return custom;
  const hit = (type === 'income' ? INC_CAT_WORDS : CAT_WORDS).find(([c, re]) => re.test(s) && cats.includes(c));
  if (hit) return hit[0];
  const fb = type === 'income' ? 'Ek gelir' : 'Diğer';
  return cats.includes(fb) ? fb : cats[0];
}
// "elektrik faturasını 980 ödedim" → bu ayın açık Elektrik ödemesi
function matchPlanOcc(s, type) {
  rebuildIdx();
  const cm = thisMonth();
  let best = null, score = 0;
  for (const o of [...overdueBefore(cm), ...occsInMonth(cm)]) {
    if (!isOpen(o) || o.plan.dir !== type) continue;
    for (const n of [o.plan.name, KINDS[o.plan.kind]?.label].filter(Boolean).map(asc)) {
      const words = n.split(/[\s/]+/).filter(w => w.length > 2);
      if (!words.length) continue;
      const hits = words.filter(w => s.includes(w.slice(0, Math.max(4, w.length - 2)))).length;
      const sc = s.includes(n) ? 2 : hits / words.length;
      if (sc >= 1 && sc > score) { best = o; score = sc; }
    }
  }
  return best;
}
const capFirst = s => { s = String(s).trim(); return s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1); };

function parseCommand(text) {
  const fx = detectCur(text);
  const r = parseCommandLang(fx.text);
  if (r) {
    if (r.heard != null) r.heard = String(text || '').trim().replace(/\s+/g, ' ');
    if (r.note) r.note = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if ((r.kind === 'tx' || r.kind === 'debt') && fx.cur && fx.cur !== baseCur()) r.cur = fx.cur;
  }
  return r;
}
function parseCommandLang(text) {
  if (I18N.lang === 'tr') return parseCommandTr(text);
  // Diğer dillerde komut önce Türkçe anahtar kelimelere çevrilir; ekranda söylenen özgün metin gösterilir
  const orig = String(text || '').trim().replace(/\s+/g, ' '), conv = I18N.cmdToTr(orig);
  const r = parseCommandTr(conv);
  if (r) {
    if (r.heard != null) r.heard = orig;
    if (r.note && r.note === conv.slice(0, 80)) r.note = orig.slice(0, 80);
  }
  return r;
}
function parseCommandTr(text) {
  const heard = String(text || '').trim().replace(/\s+/g, ' ');
  const s0 = ' ' + asc(heard).replace(/₺\s*(\d)/g, '$1 lira ').replace(/(\d)\s*(tl|₺)\b/g, '$1 lira').replace(/(\d)(bin|lira)\b/g, '$1 $2') + ' ';
  if (/hatirlat|hatirla\b|unutma|animsat/.test(s0)) {
    const r = extractRepeat(s0), tm = extractTime(r.s), dt = extractDate(tm.s, true);
    let date = dt.date;
    const time = tm.time || `${pad(+state.settings.notifyHour || 9)}:00`;
    if (!date) {
      const now = new Date(), [h, mi] = time.split(':').map(Number);
      date = h * 60 + mi <= now.getHours() * 60 + now.getMinutes() ? ymd(addDays(now, 1)) : today();
    }
    // Başlık özgün metinden: zaman/tekrar ifadeleri ve "hatırlat" kelimeleri çıkarılır
    const drop = /^(bana|beni|lutfen|bunu|sunu|hatirlat\w*|hatirla|unutma|animsat\w*|kur|ekle|mi|misin|saat|her|gun|hafta|ay|ayin|yil|sene|bugun|yarin|dun|obur|oburgun|ertesi|sabah|aksam|gece|oglen|ogle|haftaya|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar|gunu|\d+([:.]\d+)?('\w*)?|ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik|bucuk\w*)$/;
    const title = heard.split(' ').filter(w => !drop.test(asc(w).replace(/[.,!?]+$/, ''))).join(' ').replace(/[.,!?]+$/, '');
    return { kind: 'reminder', title: capFirst(title || 'Hatırlatma'), date, time, repeat: r.repeat, heard };
  }
  // "45.90 lira": nokta kuruş ayırır; saat (45:90) ya da tarih (45 Eylül) sanılmasın
  const s1 = s0.replace(/(?<![\d.,/])(\d+)\.(\d{1,2})(?=\s+(?:turk\s+)?lira)/g, '$1,$2');
  const dt = extractDate(extractTime(s1, true).s, false);
  const rest = dt.s;
  let date = dt.date && dt.date <= today() ? dt.date : today();
  let amount = pickAmount(rest);
  const open = state.debts.filter(d => debtLeft(d) > 0);
  if (/odedi|odedim|geri verdi|geri aldim|kapatti|kapattim|borcumu|borcunu/.test(s0)) {
    const d = open.find(x => s0.includes(asc(x.person).split(' ')[0]));
    if (d) return { kind: 'debtpay', debtId: d.id, amount: amount ? Math.min(amount, debtLeft(d)) : debtLeft(d), date, heard };
  }
  if (/borc|odunc|alacagim|alacakliyim/.test(s0)) {
    const p = findPerson(heard);
    let dir = 'lent';
    if (/borc aldim|odunc aldim|borcum|borclandim|borcluyum|\baldim/.test(s0)) dir = 'borrowed';
    else if (/verdim|alacagim|alacakliyim|borclu/.test(s0)) dir = 'lent';
    else if (p && /^n?[dt][ae]n$/.test(p.suffix)) dir = 'borrowed';
    return { kind: 'debt', dir, person: p ? p.name : '', amount, date, heard };
  }
  const income = /maas|gelir|geldi|yatti|kazandim|tahsil|\bprim|ikramiye|sattim|satis|faiz|temettu|iade|para aldim|harclik aldim|kira aldim/.test(s0);
  const type = income ? 'income' : 'expense';
  const o = matchPlanOcc(s0, type);
  if (!amount && !o) {
    // "kahve 12.50": para birimi söylenmemiş ve başka tutar yoksa noktalı sayı tarih değil tutardır
    const m = s0.match(/(?<![\d.,:/])(\d+)\.(\d{2})(?![\d.,:/])/);
    if (m) { amount = parseAmount(m[0]); date = today(); }
  }
  return {
    kind: 'tx', type, amount: amount || (o && !o.estimated ? o.amount : null),
    category: o ? o.plan.category : guessCategory(s0, type), date, note: heard.slice(0, 80), occKey: o ? o.key : null, heard,
  };
}

/* ================= hesap ve bulut eşitleme ================= */
// Veriler her zaman önce cihazda tutulur (çevrimdışı çalışır). Giriş yapılınca her kayıt
// (işlem, plan, borç, hatırlatıcı...) ayrı bir satır olarak Supabase'e gönderilir; cihazlar
// birbirinin değişikliklerini kayıt bazında birleştirir, aynı kayıtta son değişiklik kazanır.
const CFG = window.KASA_CONFIG || {};
const WEB_URL = CFG.siteUrl || 'https://hako54.github.io/Gelir-gider/';
const kv = {
  async get(k) {
    if (Prefs) { try { const { value } = await Prefs.get({ key: k }); if (value != null) return value; } catch { /* localStorage'a düş */ } }
    try { return localStorage.getItem(k); } catch { return null; }
  },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* yoksay */ } if (Prefs) Prefs.set({ key: k, value: v }).catch(() => {}); },
  del(k) { try { localStorage.removeItem(k); } catch { /* yoksay */ } if (Prefs) Prefs.remove({ key: k }).catch(() => {}); },
};
let SB = null;
try {
  if (CFG.supabaseUrl && CFG.supabaseKey && window.supabase) {
    SB = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
      auth: {
        persistSession: true, autoRefreshToken: true, detectSessionInUrl: !isNative, storageKey: 'kasadefteri.auth',
        storage: Prefs ? { getItem: k => kv.get(k), setItem: (k, v) => kv.set(k, v), removeItem: k => kv.del(k) } : undefined,
      },
    });
  }
} catch { SB = null; }

const META_KEY = 'kasadefteri.sync';
let meta = null; // { uid, lastPull, snap: {anahtar: özet}, dirty: {anahtar: zaman}, initial, wasDemo, at }
async function loadMeta() { try { meta = JSON.parse((await kv.get(META_KEY)) || 'null'); } catch { meta = null; } }
function saveMeta() { if (meta) kv.set(META_KEY, JSON.stringify(meta)); else kv.del(META_KEY); }

const LISTS = { tx: 'transactions', plan: 'plans', debt: 'debts', rem: 'reminders' };
const SYNC_SET = ['currency', 'remindDays']; // tema, bildirim ve saat her cihazın kendi tercihi
const syncSettings = (src, fb = {}) => Object.fromEntries(SYNC_SET.map(k => [k, src?.[k] ?? fb[k]]));
function toItems(s) {
  const m = new Map();
  for (const [kind, list] of Object.entries(LISTS)) for (const x of s[list]) m.set(kind + '|' + x.id, x);
  for (const [k, v] of Object.entries(s.overrides)) m.set('ovr|' + k, v);
  m.set('cats|all', s.categories);
  m.set('set|all', syncSettings(s.settings));
  return m;
}
function hh(o) {
  const s = JSON.stringify(o) || '';
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '.' + s.length.toString(36);
}
const splitKey = k => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };
// Sunucudan gelen veriyi uygulamanın beklediği biçime getirir (bozuksa null)
function cleanItem(kind, data) {
  if (data == null || typeof data !== 'object') return null;
  if (LISTS[kind]) return normalize({ [LISTS[kind]]: [data] })[LISTS[kind]][0] || null;
  if (kind === 'cats') return normalize({ categories: data }).categories;
  if (kind === 'set') return syncSettings(data, state.settings);
  if (kind === 'ovr') return data;
  return null;
}
function applyItem(kind, id, data) { // data null → sil
  if (LISTS[kind]) {
    const arr = state[LISTS[kind]], i = arr.findIndex(x => x.id === id);
    if (data == null) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = data; else arr.push(data);
  } else if (kind === 'ovr') { if (data == null) delete state.overrides[id]; else state.overrides[id] = data; }
  else if (kind === 'cats') { if (data) state.categories = data; }
  else if (kind === 'set') { if (data) Object.assign(state.settings, data); }
}
// Her kayıttan sonra neyin değiştiğini bulur (özet karşılaştırması) ve gönderilecekler listesine ekler
function trackChanges() {
  if (!meta || !meta.uid) return;
  if (state.demo) { if (!meta.wasDemo) { meta.wasDemo = true; saveMeta(); } return; }
  if (meta.wasDemo) Object.assign(meta, { wasDemo: false, snap: {}, dirty: {}, lastPull: null, initial: true });
  const now = Date.now(), cur = toItems(state);
  let n = 0;
  for (const [k, v] of cur) { const h = hh(v); if (meta.snap[k] !== h) { meta.snap[k] = h; meta.dirty[k] = now; n++; } }
  for (const k of Object.keys(meta.snap)) if (!cur.has(k)) { delete meta.snap[k]; meta.dirty[k] = now; n++; }
  if (n) { saveMeta(); queueSync(); }
}

let syncing = null, syncAgain = false, syncTimer = 0;
function queueSync(delay = 1500) { clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(), delay); }
const pendingCount = () => Object.keys(meta?.dirty || {}).length;
function syncNow(manual) {
  if (!SB || !ui.user || !meta?.uid || state.demo) return Promise.resolve(false);
  if (syncing) { syncAgain = true; return syncing; }
  ui.sync = 'busy'; paintSync();
  syncing = (async () => {
    try {
      // 1) Diğer cihazlardaki değişiklikleri çek
      let maxAt = meta.lastPull, changed = false;
      const since = meta.lastPull ? new Date(new Date(meta.lastPull).getTime() - 60000).toISOString() : null;
      for (let from = 0; ; from += 1000) {
        let q = SB.from('items').select('kind,id,data,deleted,updated_at,server_at').order('server_at', { ascending: true }).range(from, from + 999);
        if (since) q = q.gt('server_at', since);
        const { data, error } = await q;
        if (error) throw error;
        for (const r of data) {
          if (!maxAt || r.server_at > maxAt) maxAt = r.server_at;
          const key = r.kind + '|' + r.id, local = meta.dirty[key], single = r.kind === 'cats' || r.kind === 'set';
          if (local && local > +r.updated_at && !(meta.initial && single)) continue; // bu cihazdaki daha yeni; gönderilecek
          const val = r.deleted ? null : cleanItem(r.kind, r.data);
          if (!r.deleted && val == null) continue;
          const h = val == null ? undefined : hh(val);
          if (!local && meta.snap[key] === h) continue; // zaten aynı
          applyItem(r.kind, r.id, val);
          if (h) meta.snap[key] = h; else delete meta.snap[key];
          delete meta.dirty[key];
          changed = true;
        }
        if (data.length < 1000) break;
      }
      if (changed) {
        rebuildIdx();
        store.write(JSON.stringify(state));
        scheduleReminders();
        if (!sheet.open) render();
      }
      // 2) Bu cihazdaki değişiklikleri gönder
      const keys = Object.keys(meta.dirty);
      if (keys.length) {
        const cur = toItems(state), stamp = { ...meta.dirty };
        const rows = keys.map(k => {
          const [kind, id] = splitKey(k), has = cur.has(k);
          return { user_id: meta.uid, kind, id, data: has ? cur.get(k) : null, deleted: !has, updated_at: stamp[k] };
        });
        for (let i = 0; i < rows.length; i += 500) {
          const { error } = await SB.from('items').upsert(rows.slice(i, i + 500), { onConflict: 'user_id,kind,id' });
          if (error) throw error;
        }
        for (const k of keys) if (meta.dirty[k] === stamp[k]) delete meta.dirty[k];
      }
      Object.assign(meta, { lastPull: maxAt, initial: false, at: Date.now() });
      saveMeta();
      ui.sync = 'ok';
      return true;
    } catch (e) {
      ui.sync = 'err';
      if (manual) toast('Eşitlenemedi: ' + authMsg(e));
      return false;
    } finally {
      saveMeta();
      paintSync();
    }
  })().finally(() => { syncing = null; if (syncAgain) { syncAgain = false; queueSync(300); } });
  return syncing;
}
function syncText() {
  const p = pendingCount();
  if (ui.sync === 'busy') return 'Eşitleniyor…';
  if (ui.sync === 'err') return 'Eşitlenemedi; internet gelince yeniden denenecek.' + (p ? ` ${p} değişiklik bekliyor.` : '');
  if (!meta?.at) return 'Henüz eşitlenmedi.';
  const d = new Date(meta.at), t = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `Son eşitleme: ${ymd(d) === today() ? 'bugün ' + t : dateShort(ymd(d)) + ' ' + t}` + (p ? ` · ${p} değişiklik bekliyor` : '');
}
function paintSync() {
  const el = $('#syncLine'); if (el) el.textContent = syncText();
  const b = $('.sync-badge');
  if (b) { b.hidden = !ui.user; b.dataset.state = ui.sync || 'ok'; b.title = syncText(); }
  paintUser();
}
const displayName = () => ui.name || (ui.user || '').split('@')[0];
function paintUser() {
  const c = $('#userChip'); if (!c) return;
  c.hidden = !ui.user;
  if (!ui.user) return;
  const n = displayName();
  $('.uc-name', c).textContent = n;
  $('.uc-av', c).textContent = n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase(LOC);
  c.title = ui.user;
}

// Oturum değişiklikleri
function startAccount(u) {
  const other = meta?.uid && meta.uid !== u.id;
  if (other || state.demo) { state = emptyState(state.settings); store.write(JSON.stringify(state)); scheduleReminders(); }
  meta = { uid: u.id, lastPull: null, snap: {}, dirty: {}, initial: true, wasDemo: false, at: 0 };
  trackChanges(); // bu cihazdaki mevcut kayıtlar hesaba aktarılır
  saveMeta();
  render();
  syncNow().then(ok => toast(ok ? 'Hesabın bağlandı; kayıtların bu hesapla eşitlendi.' : 'Giriş yapıldı. Eşitleme internet gelince yapılacak.'));
}
function onAuth(ev, session) {
  const u = session?.user || null;
  ui.user = u ? (u.email || 'Hesap') : null;
  ui.name = u ? String(u.user_metadata?.name || '').trim() : '';
  if (u?.email) kv.set(LOCK_MAIL, u.email);
  if (u) kv.set(LOCK_NAME, ui.name);
  if (ev === 'PASSWORD_RECOVERY') newPasswordSheet();
  if (u) { if (!meta || meta.uid !== u.id) startAccount(u); else queueSync(200); }
  if (ui.tab === 'ayarlar' && !sheet.open) render();
  paintSync();
}
function initAuth() {
  if (!SB) return;
  // Oturum olayı içinde başka Supabase çağrısı yapılmaması için bir sonraki adıma ertelenir
  SB.auth.onAuthStateChange((ev, session) => setTimeout(() => onAuth(ev, session), 0));
  const kick = () => { if (ui.user && document.visibilityState === 'visible') queueSync(300); };
  window.addEventListener('online', kick);
  document.addEventListener('visibilitychange', kick);
  setInterval(kick, 120000);
}
function authMsg(e) {
  const m = String(e?.message || e || '');
  if (/invalid login credentials/i.test(m)) return 'E-posta ya da şifre hatalı.';
  if (/email not confirmed/i.test(m)) return 'E-posta adresin henüz onaylanmadı. Gelen kutundaki (gerekirse gereksiz klasöründeki) bağlantıya tıkla.';
  if (/already registered|already been registered|user already exists/i.test(m)) return 'Bu e-postayla zaten bir hesap var; giriş yapabilirsin.';
  if (/password.*(at least|6 char|short)/i.test(m)) return 'Şifre en az 6 karakter olmalı.';
  if (/weak|pwned|easy to guess/i.test(m)) return 'Bu şifre çok kolay tahmin edilebilir; daha güçlü bir şifre seç.';
  if (/invalid.*email|email.*invalid|unable to validate email/i.test(m)) return 'Geçerli bir e-posta adresi yaz.';
  if (/rate limit|too many|security purposes/i.test(m)) return 'Çok fazla deneme yapıldı; birkaç dakika sonra tekrar dene.';
  if (/failed to fetch|network|load failed|fetch/i.test(m)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.';
  if (/jwt|token|session/i.test(m)) return 'Oturumun sona ermiş; çıkış yapıp yeniden giriş yap.';
  return m || 'Bilinmeyen bir hata oluştu.';
}

/* ---- uygulama kilidi (hesap şifresi) ---- */
const LOCK_KEY = 'moneta.lock', LOCK_MAIL = 'moneta.lockmail', LOCK_NAME = 'moneta.lockname';
const b64 = u8 => btoa(String.fromCharCode(...u8));
async function passHash(pass, salt) {
  if (!crypto?.subtle) return null;
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 150000, hash: 'SHA-256' }, k, 256);
  return b64(new Uint8Array(bits));
}
async function rememberPass(mail, pass) {
  try {
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const h = await passHash(pass, salt);
    if (h) kv.set(LOCK_KEY, JSON.stringify({ mail: mail.toLowerCase(), salt, h }));
    kv.set(LOCK_MAIL, mail);
  } catch { /* kilit yine çevrimiçi doğrulamayla çalışır */ }
}
async function checkPass(pass) {
  let rec = null;
  try { rec = JSON.parse((await kv.get(LOCK_KEY)) || 'null'); } catch { rec = null; }
  if (rec?.salt && rec.h) { try { if ((await passHash(pass, rec.salt)) === rec.h) return true; } catch { /* çevrimiçi dene */ } }
  const mail = ui.user || (await kv.get(LOCK_MAIL)) || rec?.mail;
  if (!mail) return false;
  const { error } = await SB.auth.signInWithPassword({ email: mail, password: pass });
  if (error) { if (/invalid login credentials/i.test(error.message || '')) return false; throw error; }
  rememberPass(mail, pass);
  return true;
}
/* biyometrik kilit açma: yalnızca bu cihazın tercihi */
const BIO_KEY = 'moneta.bio', BIO_ASKED = 'moneta.bioasked';
let bioInfo = null; // { available, type }
async function bioCheck() {
  if (!BioP) return (bioInfo = { available: false, type: 'none' });
  if (bioInfo) return bioInfo;
  try { bioInfo = await BioP.check(); } catch { bioInfo = { available: false, type: 'none' }; }
  return bioInfo;
}
function bioLabel(t = bioInfo?.type) {
  const ios = Cap?.getPlatform?.() === 'ios';
  return t === 'face' ? (ios ? 'Face ID' : 'Yüz tanıma') : t === 'touch' ? 'Touch ID' : t === 'finger' ? 'Parmak izi' : 'Parmak izi / yüz tanıma';
}
const bioOn = async () => (await kv.get(BIO_KEY)) === '1' && (await bioCheck()).available;
async function bioVerify() {
  try {
    await BioP.verify({ reason: I18N.t('Moneta’yı açmak için doğrula'), title: 'Moneta', cancel: I18N.t('Şifre kullan') });
    return true;
  } catch { return false; }
}
async function setBio(on) {
  if (on) {
    if (!(await bioCheck()).available) { toast(I18N.t('Bu cihazda biyometrik doğrulama ayarlı değil.')); return false; }
    if (!(await bioVerify())) return false;
    kv.set(BIO_KEY, '1'); toast(I18N.t(bioLabel()) + ' ' + I18N.t('ile açma açıldı.'));
  } else { kv.del(BIO_KEY); toast(I18N.t(bioLabel()) + ' ' + I18N.t('ile açma kapatıldı.')); }
  if (ui.tab === 'ayarlar' && !sheet.open) render();
  return true;
}
async function offerBio() {
  if (!ui.user || (await kv.get(BIO_ASKED)) || (await kv.get(BIO_KEY)) === '1' || !(await bioCheck()).available) return;
  kv.set(BIO_ASKED, '1');
  const L = bioLabel();
  const en = I18N.lang === 'en', LL = I18N.t(L);
  const q = en ? [`Unlock with ${LL}?`, `From now on you can open Moneta with ${LL} instead of typing your password. Your password always works too.`, `Use ${LL}`]
    : [`${L} ile açılsın mı?`, `Bundan sonra Moneta'yı şifre yazmadan ${L} ile açabilirsin. Şifren yine her zaman geçerli olur.`, `${L} kullan`];
  if (await ask(q[0], q[1], q[2], false)) setBio(true);
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 60000 && ui.user && !ui.locked) showLock();
});
async function showLock() {
  closeSheet();
  ui.locked = true;
  document.documentElement.classList.add('locked');
  const mail = ui.user || (await kv.get(LOCK_MAIL)) || '';
  const nm = ui.name || (await kv.get(LOCK_NAME)) || '';
  let el = $('#lock');
  if (!el) { el = document.createElement('div'); el.id = 'lock'; document.body.appendChild(el); }
  el.innerHTML = `<form class="lock-box" novalidate>
    <div class="welcome-logo" aria-hidden="true"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="currentColor"/><path d="M9 21.5h14M10.5 18V12M16 18V9M21.5 18v-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg></div>
    <h3>${nm ? `Merhaba, <span data-noi18n>${esc(nm)}</span>` : 'Moneta kilitli'}</h3>
    <p>Devam etmek için hesap şifreni gir.</p>
    ${mail ? `<p class="lock-mail" data-noi18n>${esc(mail)}</p>` : ''}
    <input type="email" autocomplete="username" value="${esc(mail)}" hidden>
    <input type="password" id="lk-pass" autocomplete="current-password" maxlength="72" placeholder="Şifre" aria-label="Şifre">
    <p class="err" id="lk-err" hidden></p>
    <button type="submit" class="btn primary block" id="lk-go">Kilidi aç</button>
    <button type="button" class="btn block" id="lk-bio" hidden></button>
    <div class="auth-links"><button type="button" class="linkbtn" id="lk-reset">Şifremi unuttum</button><button type="button" class="linkbtn" id="lk-out">Farklı hesapla gir</button></div>
  </form>`;
  const pw = $('#lk-pass', el), err = $('#lk-err', el), go = $('#lk-go', el);
  const msg = m => { err.textContent = m; err.hidden = false; go.disabled = false; go.textContent = I18N.t('Kilidi aç'); };
  const bio = $('#lk-bio', el);
  const tryBio = async () => { if (await bioVerify()) unlock(); else pw.focus(); };
  if (await bioOn()) {
    bio.hidden = false; bio.textContent = I18N.t(bioLabel()) + ' ' + I18N.t('ile aç');
    bio.addEventListener('click', tryBio);
    setTimeout(tryBio, 300);
  } else setTimeout(() => pw.focus(), 80);
  $('form', el).addEventListener('submit', async e => {
    e.preventDefault();
    if (!pw.value) return msg(I18N.t('Şifreni yaz.'));
    go.disabled = true; go.textContent = I18N.t('Bekle…');
    try {
      if (await checkPass(pw.value)) { unlock(); setTimeout(offerBio, 400); }
      else { pw.value = ''; msg(I18N.t('Şifre hatalı.')); }
    } catch (ex) { msg(I18N.t(authMsg(ex))); }
  });
  $('#lk-reset', el).addEventListener('click', async () => {
    if (!mail) return msg(I18N.t('Farklı hesapla gir ve şifre yenilemeyi oradan iste.'));
    const { error } = await SB.auth.resetPasswordForEmail(mail, { redirectTo: WEB_URL });
    msg(I18N.t(error ? authMsg(error) : 'Şifre yenileme bağlantısını e-postana gönderdik.'));
  });
  $('#lk-out', el).addEventListener('click', async () => {
    if (!confirm(I18N.t('Bu cihazdaki oturum kapatılsın mı? Kayıtların bulutta kalır; yeniden giriş yapınca geri gelir.'))) return;
    try { await SB.auth.signOut({ scope: 'local' }); } catch { /* yerel oturum yine de temizlenir */ }
    meta = null; saveMeta(); ui.user = null; ui.name = ''; ui.sync = null; kv.del(LOCK_KEY); kv.del(LOCK_NAME); kv.del(BIO_KEY); kv.del(BIO_ASKED);
    state = emptyState(state.settings); store.write(JSON.stringify(state)); scheduleReminders();
    unlock(); render(); paintSync(); authSheet('in');
  });
}
async function refreshBio() {
  const i = await bioCheck();
  ui.bio = { available: i.available, on: i.available && (await kv.get(BIO_KEY)) === '1' };
  if (ui.tab === 'ayarlar' && !sheet.open && !ui.locked) render();
}
function unlock() {
  ui.locked = false;
  document.documentElement.classList.remove('locked');
  $('#lock')?.remove();
  render();
}
function nameSheet() {
  openSheet(`<form class="form" id="nmForm" novalidate>
    <div class="sheet-head"><div><h3>Adın</h3><p>Üst bölümde ve kilit ekranında görünür.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <label class="field"><span>Adın</span><input id="nm-v" autocomplete="given-name" maxlength="40" value="${esc(ui.name)}"></label>
    <p class="err" id="nm-err" hidden></p>
    <button type="submit" class="btn primary block">Kaydet</button></form>`, el => {
    setTimeout(() => $('#nm-v', el).focus(), 50);
    $('#nmForm', el).addEventListener('submit', async e => {
      e.preventDefault();
      const v = $('#nm-v', el).value.trim(), err = $('#nm-err', el);
      if (!v) { err.textContent = 'Adını yaz.'; err.hidden = false; return; }
      const { error } = await SB.auth.updateUser({ data: { name: v } });
      if (error) { err.textContent = authMsg(error); err.hidden = false; return; }
      ui.name = v; kv.set(LOCK_NAME, v); closeSheet(); paintSync(); render(); toast('Adın kaydedildi.');
    });
  });
}

/* ---- hesap pencereleri ---- */
function authSheet(mode = 'in', email = '', note = '') {
  const T = {
    in: ['Giriş yap', 'Kayıtların tüm cihazlarında aynı olsun.', 'Giriş yap'],
    up: ['Hesap oluştur', 'Bu cihazdaki mevcut kayıtların yeni hesabına aktarılır.', 'Hesap oluştur'],
    reset: ['Şifremi unuttum', 'E-postana şifre yenileme bağlantısı göndereceğiz.', 'Bağlantı gönder'],
  }[mode];
  openSheet(`<form class="form" id="authForm" novalidate>
    <div class="sheet-head"><div><h3>${T[0]}</h3><p>${T[1]}</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    ${note ? `<p class="note-box">${note}</p>` : ''}
    ${mode === 'up' ? '<label class="field"><span>Adın</span><input id="a-name" autocomplete="given-name" maxlength="40" placeholder="Üst bölümde görünür"></label>' : ''}
    <label class="field"><span>E-posta</span><input type="email" id="a-email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="120" value="${esc(email)}"></label>
    ${mode !== 'reset' ? `<label class="field"><span>Şifre</span><input type="password" id="a-pass" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" maxlength="72" placeholder="${mode === 'up' ? 'En az 6 karakter' : ''}"></label>` : ''}
    <p class="err" id="a-err" hidden></p>
    <button type="submit" class="btn primary block" id="a-go">${T[2]}</button>
    <div class="auth-links">
      ${mode === 'in' ? '<button type="button" class="linkbtn" data-mode="up">Hesabın yok mu? <b>Hesap oluştur</b></button><button type="button" class="linkbtn" data-mode="reset">Şifremi unuttum</button>' : ''}
      ${mode === 'up' ? '<button type="button" class="linkbtn" data-mode="in">Zaten hesabın var mı? <b>Giriş yap</b></button>' : ''}
      ${mode === 'reset' ? '<button type="button" class="linkbtn" data-mode="in">Girişe dön</button>' : ''}
    </div>
    ${mode === 'up' ? '<p class="muted small">Kayıtların şifreli bağlantıyla gönderilir ve yalnızca senin hesabınla görülebilir.</p>' : ''}
  </form>`, el => {
    const em = $('#a-email', el), pw = $('#a-pass', el), err = $('#a-err', el), go = $('#a-go', el);
    setTimeout(() => (email && pw ? pw : em).focus(), 50);
    $$('[data-mode]', el).forEach(b => b.addEventListener('click', () => authSheet(b.dataset.mode, em.value.trim())));
    const fail = m => { err.textContent = m; err.hidden = false; go.disabled = false; go.textContent = T[2]; };
    $('#authForm', el).addEventListener('submit', async e => {
      e.preventDefault();
      const mail = em.value.trim(), pass = pw ? pw.value : '';
      if (!/^\S+@\S+\.\S+$/.test(mail)) return fail('Geçerli bir e-posta adresi yaz.');
      if (pw && pass.length < 6) return fail('Şifre en az 6 karakter olmalı.');
      err.hidden = true; go.disabled = true; go.textContent = 'Bekle…';
      try {
        if (mode === 'in') {
          const { error } = await SB.auth.signInWithPassword({ email: mail, password: pass });
          if (error) throw error;
          rememberPass(mail, pass);
          closeSheet();
          setTimeout(offerBio, 1500);
        } else if (mode === 'up') {
          const nm = ($('#a-name', el)?.value || '').trim();
          if (!nm) return fail('Adını yaz.');
          const { data, error } = await SB.auth.signUp({ email: mail, password: pass, options: { emailRedirectTo: WEB_URL, data: { name: nm } } });
          rememberPass(mail, pass);
          if (error) throw error;
          if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) throw new Error('already registered');
          if (data.session) closeSheet();
          else authSheet('in', mail, `<b>${esc(mail)}</b> adresine bir onay bağlantısı gönderdik. Bağlantıya tıkladıktan sonra buradan giriş yap. E-posta gelmezse gereksiz (spam) klasörüne bak.`);
        } else {
          const { error } = await SB.auth.resetPasswordForEmail(mail, { redirectTo: WEB_URL });
          if (error) throw error;
          authSheet('in', mail, 'Şifre yenileme bağlantısını gönderdik. Bağlantıyı açınca yeni şifreni belirleyebilirsin.');
        }
      } catch (ex) { fail(authMsg(ex)); }
    });
  });
}
function newPasswordSheet() {
  openSheet(`<form class="form" id="npForm" novalidate>
    <div class="sheet-head"><div><h3>Yeni şifre belirle</h3><p>Bundan sonra bu şifreyle giriş yapacaksın.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
    <label class="field"><span>Yeni şifre</span><input type="password" id="np-pass" autocomplete="new-password" maxlength="72" placeholder="En az 6 karakter"></label>
    <p class="err" id="np-err" hidden></p>
    <button type="submit" class="btn primary block">Şifreyi kaydet</button></form>`, el => {
    setTimeout(() => $('#np-pass', el).focus(), 50);
    $('#npForm', el).addEventListener('submit', async e => {
      e.preventDefault();
      const v = $('#np-pass', el).value, err = $('#np-err', el);
      if (v.length < 6) { err.textContent = 'Şifre en az 6 karakter olmalı.'; err.hidden = false; return; }
      const { error } = await SB.auth.updateUser({ password: v });
      if (error) { err.textContent = authMsg(error); err.hidden = false; return; }
      if (ui.user) rememberPass(ui.user, v);
      closeSheet(); toast('Şifren değiştirildi.');
    });
  });
}
async function signOut() {
  if (!(await ask('Çıkış yapılsın mı?', 'Kayıtların bulutta kalır. Bu cihazdaki kopya silinir; yeniden giriş yapınca geri gelir.', 'Çıkış yap'))) return;
  await syncNow();
  if (pendingCount() && !(await ask('Gönderilmemiş değişiklikler var', `${pendingCount()} değişiklik internet olmadığı için buluta gönderilemedi. Şimdi çıkarsan bunlar kaybolur.`, 'Yine de çık'))) return;
  try { await SB.auth.signOut({ scope: 'local' }); } catch { /* yerel oturum yine de temizlenir */ }
  meta = null; saveMeta(); ui.user = null; ui.name = ''; ui.sync = null; kv.del(LOCK_KEY); kv.del(LOCK_NAME); kv.del(BIO_KEY); kv.del(BIO_ASKED);
  state = emptyState(state.settings); store.write(JSON.stringify(state)); scheduleReminders();
  render(); paintSync(); toast('Çıkış yapıldı.');
}
async function deleteAccount() {
  if (!(await ask('Hesabın silinsin mi?', 'Hesabın ve buluttaki tüm kayıtların kalıcı olarak silinir; bu işlem geri alınamaz. Bu cihazdaki kopya silinmez.', 'Hesabı kalıcı olarak sil'))) return;
  const { error } = await SB.rpc('delete_account');
  if (error) { toast('Hesap silinemedi: ' + authMsg(error)); return; }
  try { await SB.auth.signOut({ scope: 'local' }); } catch { /* yoksay */ }
  meta = null; saveMeta(); ui.user = null; ui.name = ''; ui.sync = null; kv.del(LOCK_KEY); kv.del(LOCK_NAME); kv.del(BIO_KEY); kv.del(BIO_ASKED);
  render(); paintSync(); toast('Hesabın ve buluttaki kayıtların silindi.');
}
function accountCard() {
  const head = '<h2>Hesap ve eşitleme</h2>';
  if (!SB) return `<div class="card">${head}<p class="muted small">Bulut eşitleme bu sürümde henüz açılmadı. Kayıtların yalnızca bu cihazda tutuluyor.</p></div>`;
  if (!ui.user) return `<div class="card">${head}
    <p class="muted small">Giriş yaparsan kayıtların telefonunda, iPhone'unda ve bilgisayarında aynı olur. Bu cihazdaki mevcut kayıtların hesabına aktarılır; internet yokken de çalışmaya devam eder.</p>
    <div class="btn-col"><button type="button" class="btn primary" data-act="signIn">Giriş yap</button><button type="button" class="btn" data-act="signUp">Hesap oluştur</button></div></div>`;
  return `<div class="card">${head}
    <div class="setting"><div><b data-noi18n>${esc(displayName())}</b><p data-noi18n>${esc(ui.user)}</p></div><button type="button" class="btn sm" data-act="editName">Adı değiştir</button></div>
    <div class="setting"><div><b>Eşitleme</b><p id="syncLine">${syncText()}</p></div><button type="button" class="btn sm" data-act="syncNow">Şimdi eşitle</button></div>
    ${ui.bio?.available ? `<div class="setting"><div><b data-noi18n>${esc(I18N.t(bioLabel()) + ' ' + I18N.t('ile aç'))}</b><p>Şifre yerine kullanılır. Bu cihaza özel ayar.</p></div><button type="button" class="btn sm${ui.bio.on ? '' : ' primary'}" data-act="toggleBio">${ui.bio.on ? 'Devre dışı bırak' : 'Etkinleştir'}</button></div>` : ''}
    <p class="muted small">Uygulama her açıldığında ve 1 dakikadan uzun arka planda kaldığında kilitlenir.</p>
    <div class="btn-col"><button type="button" class="btn" data-act="signOut">Çıkış yap</button><button type="button" class="btn danger" data-act="delAccount">Hesabı sil</button></div></div>`;
}

/* ---- kaydırma (sola çek: Düzenle / Sil) ---- */
const SW_W = 156; // açık konumda düğmelerin genişliği
let swDrag = null, swJustMoved = false;
function setSwipe(li, open) {
  li.classList.toggle('open', open);
  $('.sw-front', li).style.transform = open ? `translateX(${-SW_W}px)` : '';
  $$('.sw-acts button', li).forEach(b => { b.tabIndex = open ? 0 : -1; });
}
function closeSwipes(except) {
  $$('.swipe.open').forEach(li => { if (li !== except) setSwipe(li, false); });
}
document.addEventListener('pointerdown', e => {
  const front = e.target.closest('.sw-front');
  if (!front) { if (!e.target.closest('.sw-acts')) closeSwipes(); return; }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const li = front.parentElement;
  closeSwipes(li);
  swDrag = { li, front, x: e.clientX, y: e.clientY, base: li.classList.contains('open') ? -SW_W : 0, dx: 0, on: false, id: e.pointerId };
});
document.addEventListener('pointermove', e => {
  const d = swDrag;
  if (!d || e.pointerId !== d.id) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swDrag = null; return; } // dikey hareket: sayfa kaysın
    if (Math.abs(dx) < 8) return;
    d.on = true;
    d.front.classList.add('dragging');
    try { d.front.setPointerCapture(e.pointerId); } catch { /* yoksay */ }
  }
  d.dx = dx;
  const x = Math.max(-SW_W - 30, Math.min(0, d.base + dx));
  d.front.style.transform = `translateX(${x}px)`;
});
function endSwipe(e) {
  const d = swDrag;
  if (!d || e.pointerId !== d.id) return;
  swDrag = null;
  if (!d.on) return;
  d.front.classList.remove('dragging');
  swJustMoved = true;
  setTimeout(() => { swJustMoved = false; }, 50);
  setSwipe(d.li, d.base + d.dx < -SW_W / 2.5);
}
document.addEventListener('pointerup', endSwipe);
document.addEventListener('pointercancel', endSwipe);
// Kaydırma bitince satıra dokunma sayılmasın; açık satıra dokununca kapansın
document.addEventListener('click', e => {
  if (swJustMoved) { e.stopPropagation(); e.preventDefault(); return; }
  const li = e.target.closest('.swipe.open');
  if (li && e.target.closest('.sw-front')) { e.stopPropagation(); e.preventDefault(); setSwipe(li, false); }
}, true);

/* ---- gizlilik (göz düğmesi) ---- */
function paintEye() {
  const b = $('.eye-top'); if (!b) return;
  const on = (state.settings.hide || 'none') !== 'none';
  b.innerHTML = on ? ICON.eyeOff : ICON.eye;
  b.setAttribute('aria-label', on ? 'Gizli tutarları göster' : 'Tutarları gizle');
  b.title = b.getAttribute('aria-label');
  b.setAttribute('aria-pressed', String(on));
}
/* ================= olaylar ================= */
function commit(msg, actionLabel, fn) {
  save();
  closeSheet();
  render();
  if (msg) toast(msg, actionLabel, fn);
}
const actions = {
  eye: () => {
    const s = state.settings, on = (s.hide || 'none') !== 'none';
    if (on) { s.hideLevel = s.hide; s.hide = 'none'; } else s.hide = s.hideLevel || 'income';
    save(); render();
    toast(on ? 'Tutarlar görünüyor.' : s.hide === 'all' ? 'Tüm tutarlar gizlendi.' : 'Maaş ve gelirler gizlendi.');
  },
  swEdit: a => {
    const li = a.closest('.swipe'), id = li.dataset.id;
    closeSwipes();
    const open = {
      tx: () => { const t = state.transactions.find(x => x.id === id); if (t) txSheet(t); },
      debt: () => { const d = debtById(id); if (d) debtSheet(d); },
      rem: () => { const r = remById(id); if (r) reminderSheet(r); },
    }[li.dataset.sw];
    if (open) open();
  },
  swDel: a => {
    const li = a.closest('.swipe'), id = li.dataset.id, kind = li.dataset.sw;
    const list = { tx: 'transactions', debt: 'debts', rem: 'reminders' }[kind];
    const i = state[list].findIndex(x => x.id === id);
    if (i < 0) return;
    const item = state[list][i];
    state[list] = state[list].filter(x => x.id !== id);
    const label = kind === 'tx' ? 'Kayıt silindi' : kind === 'debt' ? 'Borç silindi' : 'Hatırlatıcı silindi';
    li.classList.add('sw-gone');
    setTimeout(() => commit(label, 'Geri al', () => {
      const arr = state[list].slice();
      arr.splice(Math.min(i, arr.length), 0, item);
      state[list] = arr;
      commit('Geri alındı');
    }), 160);
  },
  signIn: () => authSheet('in'),
  signUp: () => authSheet('up'),
  signOut: () => signOut(),
  delAccount: () => deleteAccount(),
  syncNow: () => syncNow(true).then(ok => ok && toast('Eşitlendi.')),
  editName: () => nameSheet(),
  payoff: () => payoffSheet(),
  budgets: () => budgetSheet(),
  budgetCat: a => { ui.txType = 'expense'; ui.txCat = a.dataset.v; ui.txScope = 'month'; ui.txMonth = thisMonth(); location.hash = 'kayitlar'; },
  toggleBio: () => setBio(!ui.bio?.on).then(() => refreshBio()),
  tab: a => setTab(a.dataset.tab === 'home' ? homeTab() : a.dataset.tab),
  add: () => txSheet(),
  addType: a => txSheet(null, { type: a.dataset.type }),
  setup: () => setupSheet(),
  scan: () => { closeSheet(); scanReceipt(); },
  startDone: () => { state.settings.startDone = true; save(); render(); },
  quick: a => quickSheet(a.dataset.listen === '1'),
  newDebt: () => debtSheet(),
  editDebt: a => { const d = debtById(a.dataset.id); if (d) debtSheet(d); },
  payDebt: a => { const d = debtById(a.dataset.id); if (d) debtPaySheet(d); },
  debtView: a => { ui.debtView = a.dataset.v; render(); },
  newRem: () => reminderSheet(),
  editRem: a => { const r = remById(a.dataset.id); if (r) reminderSheet(r); },
  doneRem: a => {
    const r = remById(a.dataset.id); if (!r) return;
    const before = { date: r.date, done: r.done };
    completeReminder(r);
    commit(r.done ? 'Hatırlatıcı tamamlandı' : `Sonraki: ${remWhenText(r)}`, 'Geri al', () => { Object.assign(r, before); commit('Geri alındı'); });
  },
  period: a => { ui.period = a.dataset.v; render(); },
  type: a => { ui.type = a.dataset.v; if (ui.cat !== 'all' && !allCategories(ui.type).includes(ui.cat)) ui.cat = 'all'; render(); },
  shift: a => { ui.anchor = shiftAnchor(ui.period, ui.anchor, +a.dataset.v); render(); },
  toggleTable: () => { ui.showTable = !ui.showTable; render(); },
  setCat: a => { ui.cat = ui.cat === a.dataset.v ? 'all' : a.dataset.v; render(); },
  clearCat: () => { ui.cat = 'all'; render(); },
  payView: a => { ui.payView = a.dataset.v; render(); },
  payShift: a => { ui.payMonth = addMonths(ui.payMonth, +a.dataset.v); render(); },
  payToday: () => { ui.payMonth = thisMonth(); render(); },
  yearShift: a => { ui.payYear += +a.dataset.v; render(); },
  yearQ: a => { ui.yearQ = { y: ui.payYear, q: +a.dataset.v }; render(); },
  yearMode: a => { ui.yearMode = a.dataset.v; try { localStorage.setItem('moneta.yearMode', ui.yearMode); } catch { /* yoksay */ } render(); },
  occ: a => occSheet(a.dataset.key),
  quickpay: a => {
    const o = occByKey(a.dataset.key);
    if (!o) return;
    if (o.estimated) occSheet(o.key); else markPaid(o, o.amount, today(), '');
  },
  newPlan: () => planSheet(),
  newIncome: () => { planSheet(); setTimeout(() => $('#p-dir [data-v=income]')?.click(), 0); },
  fcN: a => { ui.fcN = +a.dataset.v; render(); },
  editPlan: a => { const p = planById(a.dataset.id); if (p) planSheet(p); },
  editTx: a => { const t = state.transactions.find(x => x.id === a.dataset.id); if (t) txSheet(t); },
  txScope: a => { ui.txScope = a.dataset.v; render(); },
  txShift: a => { ui.txMonth = addMonths(ui.txMonth, +a.dataset.v); render(); },
  txType: a => { ui.txType = a.dataset.v; if (ui.txCat !== 'all' && !allCategories(ui.txType).includes(ui.txCat)) ui.txCat = 'all'; render(); },
  exportCsv: () => download(`moneta-kayitlar-${today()}.csv`, csvText(), 'text/csv;charset=utf-8'),
  exportJson: () => download(`moneta-yedek-${today()}.json`, backupText(), 'application/json'),
  showBackup: () => {
    openSheet(`<div class="sheet-head"><div><h3>Yedek (metin)</h3><p>Kopyalayıp güvenli bir yerde sakla. Geri yüklemek için aşağıdaki alana yapıştırıp “Bu metinden geri yükle”ye bas.</p></div>
      <button type="button" class="icon-btn" data-close aria-label="Kapat">${ICON.close}</button></div>
      <textarea id="b-text" spellcheck="false" aria-label="Yedek metni">${esc(backupText())}</textarea>
      <div class="sheet-actions"><button type="button" class="btn ghost grow" id="b-restore">Bu metinden geri yükle</button><button type="button" class="btn primary" id="b-copy">Kopyala</button></div>`, el => {
      const ta = $('#b-text', el);
      $('#b-copy', el).addEventListener('click', () => {
        const fallback = () => { ta.focus(); ta.select(); toast('Metin seçildi; kopyalamak için Ctrl+C / Kopyala kullan.'); };
        try { navigator.clipboard.writeText(ta.value).then(() => toast('Yedek panoya kopyalandı'), fallback); } catch { fallback(); }
      });
      $('#b-restore', el).addEventListener('click', () => importData(ta.value));
    });
  },
  importJson: () => $('#importFile').click(),
  delCat: async a => {
    const { type, v } = a.dataset;
    if (state.categories[type].length <= 1) { toast('En az bir kategori kalmalı.'); return; }
    if (!(await ask('Kategori silinsin mi?', `“${esc(v)}” listeden kaldırılacak. Bu kategorideki eski kayıtlar değişmez.`, 'Kaldır'))) return;
    state.categories[type] = state.categories[type].filter(c => c !== v);
    commit('Kategori kaldırıldı');
  },
  loadDemo: async () => {
    if (state.transactions.length || state.plans.length) {
      if (!(await ask('Örnek veriler yüklensin mi?', 'Mevcut kayıtların ve planların örnek verilerle değiştirilecek. Önce yedek almanı öneririz.', 'Örnekleri yükle'))) return;
    }
    const s = emptyState(state.settings); state = s; seedDemo(state); commit('Örnek veriler yüklendi');
  },
  clearDemo: async () => {
    if (!(await ask('Örnek veriler temizlensin mi?', 'Tüm örnek kayıtlar ve planlar silinir; kendi verilerinle boş bir deftere başlarsın.', 'Temizle ve başla'))) return;
    state = emptyState(state.settings); save(); render(); setupSheet();
  },
  wipe: async () => {
    if (!(await ask('Tüm veriler silinsin mi?', `Bütün kayıtlar, ödeme planları ve kategoriler silinir${ui.user ? '; hesabın açık olduğu için tüm cihazlarından ve buluttan da silinir' : ''}. Bu işlem geri alınamaz.`, 'Hepsini sil'))) return;
    state = emptyState(state.settings); commit('Tüm veriler silindi');
  },
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled) return;
  const fn = actions[a.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(a, e);
});
document.addEventListener('change', e => {
  const id = e.target.dataset?.change;
  if (!id) {
    if (e.target.id === 'importFile') {
      const f = e.target.files[0];
      if (f) { const r = new FileReader(); r.onload = () => importData(r.result); r.readAsText(f); }
      e.target.value = '';
    }
    return;
  }
  const v = e.target.value;
  if (id === 'f-cat') ui.cat = v;
  else if (id === 'f-txcat') ui.txCat = v;
  else if (id === 's-cur') { state.settings.currency = v; save(); }
  else if (id === 's-theme') { state.settings.theme = v; applyTheme(); save(); }
  else if (id === 's-lang') I18N.setLang(v);
  else if (id === 's-remind') { state.settings.remindDays = +v; save(); }
  else if (id === 's-fx') { state.settings.hideFx = v === '0'; save(); }
  else if (id === 's-simple') { state.settings.simple = v === '1'; save(); }
  else if (id === 's-hide') { state.settings.hide = v; if (v !== 'none') state.settings.hideLevel = v; save(); }
  else if (id === 's-hour') { state.settings.notifyHour = +v; save(); }
  else if (id === 's-notify') {
    state.settings.notify = v === '1'; save();
    if (state.settings.notify) enableReminders().then(ok => { if (ok) scheduleReminders(); else toast('Bildirim izni verilmedi. Telefon ayarlarından Moneta için bildirimlere izin ver.'); });
  }
  render();
});
document.addEventListener('input', e => {
  if (e.target.id === 'f-q') { ui.txQ = e.target.value; renderTxList(); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form="addCat"]');
  if (!f) return;
  e.preventDefault();
  const type = f.dataset.type, inp = $('input', f), v = inp.value.trim().replace(/\s+/g, ' ');
  if (!v) return;
  if (state.categories[type].some(c => c.toLocaleLowerCase('tr-TR') === v.toLocaleLowerCase('tr-TR'))) { toast('Bu kategori zaten var.'); return; }
  state.categories[type].push(v);
  commit('Kategori eklendi');
});

/* ================= çizim ================= */
const TABS = ['ana', 'ozet', 'odemeler', 'borclar', 'kayitlar', 'ayarlar'];
const homeTab = () => (state.settings.simple ? 'ana' : 'ozet');
function setTab(t) {
  if (!TABS.includes(t) || (t === 'ana' && !state.settings.simple)) t = homeTab();
  ui.tab = t;
  if (location.hash !== '#' + t) { try { history.replaceState(null, '', '#' + t); } catch { /* yoksay */ } }
  render();
  window.scrollTo({ top: 0 });
}
function applyTheme() {
  const t = state.settings.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}
/* ---- iOS widget ----
   Widget'ın göstereceği metinler burada hazırlanır (gizleme ayarı uygulanmış olarak) ve
   App Group üzerinden widget'a aktarılır; widget yalnızca bu hazır metinleri çizer. */
function widgetPayload() {
  const cm = thisMonth(), r = periodRange('month', today()), t0 = today();
  const cur = sumRange(state.transactions, r.start, r.end), net = cur.inc - cur.exp;
  const [y, m] = cm.split('-').map(Number);
  const L = lateSummary();
  const items = [...overdueBefore(cm)];
  for (const mm of [cm, addMonths(cm, 1)]) for (const o of occsInMonth(mm)) if (isOpen(o)) items.push(o);
  items.sort((a, b) => a.due.localeCompare(b.due));
  // Widget'ta tutarlar kuruşsuz (dar alan)
  const w = (n, inc) => money(Math.round(n), { inc, dec: 0 });
  // Aynı planın geciken taksitleri tek satırda toplanır ("4 taksit gecikti")
  const rows = [], byPlan = {};
  for (const o of items) {
    const late = o.due < t0, k = late ? o.plan.id : o.plan.id + o.due;
    if (byPlan[k]) { byPlan[k].n++; byPlan[k].sum += o.amount; continue; }
    rows.push(byPlan[k] = { o, late, n: 1, sum: o.amount });
  }
  const when = x => {
    if (x.late) return x.n > 1 ? `${x.n} taksit gecikti` : `${dayDiff(x.o.due, t0)} gün gecikti`;
    const n = dayDiff(x.o.due, t0);
    return n === 0 ? 'bugün' : n === -1 ? 'yarın' : dateShort(x.o.due);
  };
  const parts = [];
  if (L.pays.length) parts.push(`${L.pays.length} ödeme`);
  if (L.debts.length) parts.push(`${L.debts.length} borç`);
  if (L.rems.length) parts.push(`${L.rems.length} hatırlatıcı`);
  // Bu ay hiç kayıt yoksa "kalan ₺0" yerine bu ay (gecikenler dahil) ödenecek tutar gösterilir
  const dueSum = items.filter(o => o.plan.dir === 'expense' && o.month <= cm).reduce((s2, o) => s2 + o.amount, 0);
  const head = cur.n ? { headLabel: 'Bu ay kalan', head: money(net, { sign: true, inc: true }), tone: net < 0 ? 'neg' : 'pos' }
    : { headLabel: 'Bu ay ödenecek', head: w(dueSum), tone: dueSum ? 'due' : 'pos' };
  return {
    v: 2, month: `${MONTHS[m - 1]} ${y}`,
    net: money(net, { sign: true, inc: true }), neg: net < 0, ...head,
    inc: money(cur.inc, { inc: true }), exp: money(cur.exp),
    late: L.n ? { text: 'Gecikme: ' + parts.join(', '), amt: L.amt ? w(L.amt) : '' } : null,
    next: rows.slice(0, 3).map(x => ({ name: planName(x.o.plan), when: when(x), amt: w(x.sum, x.o.plan.dir === 'income'), inc: x.o.plan.dir === 'income', late: x.late })),
  };
}
let widgetLast = '', widgetT;
function syncWidget() {
  if (!WidgetP) return;
  clearTimeout(widgetT);
  widgetT = setTimeout(() => {
    let json;
    // widget metinleri ana ekran widget'ında gösterilir; dil çevirisi burada uygulanır
    const tr = v => typeof v === 'string' ? I18N.t(v) : Array.isArray(v) ? v.map(tr) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tr(x)])) : v;
    try { json = JSON.stringify(tr(widgetPayload())); } catch { return; }
    if (json === widgetLast) return;
    widgetLast = json;
    WidgetP.update({ json }).catch(() => { widgetLast = ''; });
  }, 400);
}
function render() {
  rebuildIdx();
  ensureRates();
  syncWidget();
  paintEye();
  document.documentElement.classList.toggle('simple', !!state.settings.simple);
  document.documentElement.dataset.tab = ui.tab;
  if (ui.tab === 'ana' && !state.settings.simple) ui.tab = 'ozet';
  document.documentElement.dataset.tab = ui.tab;
  $$('.tabs button').forEach(b => { if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  TABS.forEach(t => { $('#view-' + t).hidden = t !== ui.tab; });
  const back = state.settings.simple && ['ozet', 'borclar', 'kayitlar'].includes(ui.tab)
    ? '<button type="button" class="back-link" data-act="tab" data-tab="ana">‹ Ana sayfa</button>' : '';
  $('#banner').innerHTML = back + (state.demo
    ? `<div class="banner"><p><b>Örnek verileri görüyorsun.</b> Uygulamayı denemen için hazırlandı; kendi kayıtlarına başlamak için örnekleri temizle.</p><button type="button" class="btn primary sm" data-act="clearDemo">Örnekleri temizle ve başla</button></div>`
    : '');
  ({ ana: renderAna, ozet: renderOzet, odemeler: renderOdemeler, borclar: renderBorclar, kayitlar: renderKayitlar, ayarlar: renderAyarlar })[ui.tab]();
}
let rz;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ui.tab === 'ozet') drawTrend(); }, 150); });
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t && t !== ui.tab && TABS.includes(t)) setTab(t); });
document.addEventListener('keydown', e => {
  if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !sheet.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { e.preventDefault(); txSheet(); }
});
// Gün değişince (uygulama açık kalırsa) durumları tazele
let lastDay = today();
// Bugünü/bu ayı gösteren ekranlar yeni güne ve aya geçer; kullanıcının seçtiği başka bir dönem olduğu gibi kalır
function newDay() {
  if (today() === lastDay || sheet.open) return;
  const r = periodRange(ui.period, ui.anchor), m0 = lastDay.slice(0, 7);
  if (ui.anchor && r.start <= lastDay && lastDay <= r.end) ui.anchor = today();
  if (ui.payMonth === m0) ui.payMonth = thisMonth();
  if (ui.txMonth === m0) ui.txMonth = thisMonth();
  if (String(ui.payYear) === lastDay.slice(0, 4)) ui.payYear = new Date().getFullYear();
  lastDay = today();
  render();
}
setInterval(newDay, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });

/* ================= başlat ================= */
async function boot() {
  await loadMeta();
  const raw = await store.read();
  if (raw) { try { state = normalize(JSON.parse(raw)); } catch { state = null; kv.set(STORE_KEY + '.bozuk', raw); } } // okunamayan veri silinmez, kopyası kalır
  const first = !state;
  if (!state) state = emptyState();
  save();
  applyTheme();
  // Ana ekrana eski sürümde eklenen simge "#ozet" ile açılabilir; sade görünümde ana sayfadan başla
  let h0 = location.hash.slice(1);
  if (h0 === 'ozet' && state.settings.simple) h0 = 'ana';
  ui.tab = TABS.includes(h0) && !(h0 === 'ana' && !state.settings.simple) ? h0 : homeTab();
  render();
  const hadSession = !!(SB && (await kv.get('kasadefteri.auth')));
  if (hadSession) showLock();
  else if (first || SB) welcomeSheet();
  initAuth();
  refreshBio();
  if (!isNative) return;
  if (first && state.settings.notify) enableReminders().then(ok => ok && scheduleReminders()).catch(() => {});
  Notif.addListener('localNotificationActionPerformed', a => setTab(a.notification?.extra?.tab || 'odemeler'));
  AppP.addListener('backButton', () => {
    if (sheet.open) closeSheet();
    else if (ui.tab !== homeTab()) setTab(homeTab());
    else AppP.exitApp();
  });
  AppP.addListener('resume', () => { newDay(); if (!sheet.open) render(); scheduleReminders(); });
}
boot();
window.KasaDefteri = { parseCommand };

if (!isNative && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.self === window.top) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
