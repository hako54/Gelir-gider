const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { baslat, bitir, ac, bos, plan, kayit, tasanlar, metin } = require('./yardimci');
const SEKME = ['ana', 'ozet', 'odemeler', 'borclar', 'kayitlar', 'ayarlar'];
before(baslat); after(bitir);
const RESIM = process.env.RESIM; // RESIM=klasör verilirse ekran görüntüsü de alır

for (const [ad, en, boy] of [['telefon', 390, 844], ['dar telefon', 320, 640], ['tablet', 1024, 768]]) for (const koyu of [false, true]) {
  test(`bütün sekmeler: ${ad}${koyu ? ', koyu' : ''}`, async () => {
    const p = await ac({ en, boy, koyu, veri: null });
    await p.click('#w-demo');
    const sorun = [];
    const bak = async yer => { const t = await tasanlar(p); if (t.length) sorun.push(yer + ': ' + t.join(' | ')); if (RESIM) await p.screenshot({ path: `${RESIM}/${en}${koyu ? 'k' : ''}-${yer}.png`, fullPage: true }); };
    for (const s of SEKME) {
      await p.sekme(s); await bak(s);
      if (s === 'odemeler') {
        for (const v of ['year', 'plans', 'reminders', 'list']) { await p.click(`[data-act=payView][data-v=${v}]`); await bak('odemeler-' + v); }
        await p.click('[data-act=payView][data-v=year]'); await p.click('[data-act=yearMode][data-v=quarter]'); await bak('odemeler-ceyrek');
      }
      if (s === 'ozet') for (const v of ['day', 'week', 'year', 'month']) { await p.click(`[data-act=period][data-v=${v}]`); await bak('ozet-' + v); }
    }
    await p.sekme('ana');
    for (const [ac1, yer] of [['addType', 'kayit'], ['quick', 'soyle']]) { await p.locator(`#view-ana [data-act=${ac1}]`).first().click(); await bak('pencere-' + yer); await p.click('#sheet [data-close]'); }
    assert.deepEqual(sorun, []); assert.deepEqual(p.hatalar, []);
    await p.kapat();
  });
}
test('kategori ve bütçe çubukları görünür', async () => {
  const p = await ac({ veri: bos({ settings: { budgets: { Market: 200 } }, transactions: [kayit(), kayit({ category: 'Giyim', amount: 50 })] }) });
  const gen = s => p.locator(s).evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width * 100)));
  assert.deepEqual(await gen('#view-ana .bud .fill'), [50]);
  await p.sekme('ozet'); assert.deepEqual(await gen('.catbars .fill'), [100, 50]); await p.kapat();
});
test('dar telefonda borçlu adı okunur; kur alınamazsa boşluk kalmaz', async () => {
  const p = await ac({ en: 320, boy: 640, veri: bos({ debts: [{ id: 'd', person: 'Ayşe', dir: 'borrowed', amount: 1500, date: '2026-12-01', due: '2026-12-20', note: '', payments: [] }] }) });
  await p.waitForFunction(() => document.querySelector('.fx-strip')?.hidden);
  await p.addStyleTag({ content: '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }' }); // geniş yazı tipinde de sığmalı
  await p.sekme('borclar'); assert.deepEqual(await tasanlar(p), []);
  if (RESIM) await p.screenshot({ path: `${RESIM}/dar.png` });
  assert.ok(await p.locator('#view-borclar .row-text b').first().evaluate(e => e.scrollWidth <= e.clientWidth)); await p.kapat();
});
test('boş defterde bütün sekmeler hatasız', async () => {
  const p = await ac({ veri: bos() });
  for (const s of SEKME) { await p.sekme(s); const t = await metin(p, '#view-' + s); assert.doesNotMatch(t, /NaN|undefined|Infinity|null/); assert.deepEqual(await tasanlar(p), []); }
  assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('uzun ad ve çok büyük tutar taşmaz', async () => {
  const uzun = 'Çokuzunbirkelimebölünmedendevamediyor'.slice(0, 40);
  const p = await ac({ en: 320, boy: 640, veri: bos({ transactions: [kayit({ amount: 123456789.99, note: uzun + uzun }), kayit({ type: 'income', category: 'Maaş', amount: 987654321.5 })],
    plans: [plan({ name: uzun, amount: 12345678.9 })], debts: [{ id: 'd', person: uzun, dir: 'borrowed', amount: 98765432.1, date: '2026-12-01', due: '2026-12-02', note: uzun, payments: [] }],
    reminders: [{ id: 'r', title: uzun + uzun, date: '2026-12-29', time: '10:00', repeat: 'none', day: 29, done: false, note: '' }], settings: { budgets: { Market: 100 } } }) });
  const sorun = [];
  for (const s of SEKME) { await p.sekme(s); const t = await tasanlar(p); if (t.length) sorun.push(s + ': ' + t.join(' | ')); }
  await p.sekme('odemeler');
  for (const v of ['plans', 'reminders']) { await p.click(`[data-act=payView][data-v=${v}]`); const t = await tasanlar(p); if (t.length) sorun.push(v + ': ' + t.join(' | ')); }
  assert.deepEqual(sorun, []); await p.kapat();
});
test('ilk açılış: karşılama, hızlı kurulum', async () => {
  const p = await ac();
  await p.click('#w-start');
  await p.fill('[data-k=maas] .s-amt', '50.000'); await p.fill('[data-k=kira] .s-amt', '15.000'); await p.fill('[data-k=kira] .s-day', '31');
  assert.deepEqual(await tasanlar(p), []);
  await p.click('#setupForm [type=submit]');
  const v = await p.veri();
  assert.deepEqual(v.plans.map(x => [x.kind, x.amount, x.dueDay, x.paidUntil]), [['maas', 50000, 1, '2026-12'], ['kira', 15000, 31, null]]);
  assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('bulut açıkken karşılama hesap seçeneklerini gösterir', async () => {
  const p = await ac({ bulut: true });
  assert.ok(await p.locator('#w-signup').isVisible()); await p.click('#w-start');
  assert.ok(await p.locator('#setupForm').isVisible()); assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('kayıt ekle, düzenle, sil, sayfa yenilenince dur', async () => {
  const p = await ac({ veri: bos() });
  await p.click('[data-act=addType][data-type=expense]'); await p.fill('#f-amount', '1.250,50'); await p.fill('#f-note', '<b>deneme</b>'); await p.click('#txForm [type=submit]');
  assert.equal(await p.locator('#view-ana .row-text b b, #view-ana small b').count(), 0);
  await p.click('#view-ana [data-act=editTx]'); assert.equal(await p.inputValue('#f-amount'), '1.250,5');
  await p.fill('#f-amount', '99,99'); await p.click('#txForm [type=submit]');
  await p.reload(); await p.waitForSelector('#view-ana [data-act=editTx]');
  assert.equal((await p.veri()).transactions[0].amount, 99.99);
  await p.click('#view-ana [data-act=editTx]'); await p.click('#f-del'); await p.click('[data-r="1"]');
  assert.equal((await p.veri()).transactions.length, 0); assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('geçersiz tutar kaydedilmez', async () => {
  const p = await ac({ veri: bos() });
  await p.click('[data-act=addType][data-type=expense]');
  for (const x of ['', '0', 'abc']) { await p.fill('#f-amount', x); await p.click('#txForm [type=submit]'); assert.ok(await p.locator('#f-err').isVisible()); }
  assert.equal((await p.veri()).transactions.length, 0); await p.kapat();
});
test('gelir gizleme: hiçbir ekranda gelir tutarı görünmez, gider görünür', async () => {
  const p = await ac({ native: 'ios', veri: bos({ settings: { notify: false }, plans: [plan({ id: 'm', name: 'Maaş', kind: 'maas', dir: 'income', category: 'Maaş', amount: 43210, start: '2026-12', dueDay: 30 }),
    plan({ id: 'g', name: 'Kiracı', kind: 'gelir', dir: 'income', category: 'Ek gelir', amount: 7654, start: '2026-12', count: 3, dueDay: 30 }), plan({ start: '2026-12', dueDay: 30 })],
    transactions: [kayit({ type: 'income', category: 'Maaş', amount: 43210, date: '2026-12-02', note: 'Maaş 43.210 TL' }), kayit({ amount: 321 })] }) });
  await p.click('.eye-top');
  const gelir = /43[.,]?2|7[.,]?654|7,7 bin|22[.,]?962|42[.,]889/;
  for (const s of SEKME) { await p.sekme(s); assert.doesNotMatch(await p.locator('#view-' + s).evaluate(e => e.innerText + [...e.querySelectorAll('[title],[aria-label]')].map(x => x.title + x.ariaLabel).join()), gelir, s); }
  await p.sekme('odemeler');
  for (const v of ['year', 'plans']) { await p.click(`[data-act=payView][data-v=${v}]`); assert.doesNotMatch(await p.locator('#view-odemeler').evaluate(e => e.innerHTML.replace(/\u00a0/g, ' ')), gelir, v); }
  await p.sekme('kayitlar'); assert.match(await metin(p, '#view-kayitlar'), /₺321/);
  await p.waitForFunction(() => window.__cagri.some(c => c[0] === 'WidgetBridge'));
  assert.doesNotMatch(await p.evaluate(() => window.__cagri.filter(c => c[0] === 'WidgetBridge').at(-1)[2].json), gelir);
  await p.kapat();
});
test('İngilizce arayüz açılır', async () => {
  const p = await ac({ veri: bos({ transactions: [kayit()] }), dil: 'en' });
  for (const s of SEKME) { await p.sekme(s); assert.deepEqual(await tasanlar(p), []); }
  assert.match(await metin(p, '#view-ayarlar'), /Settings/); assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('düğmelerin okunur adı var', async () => {
  const p = await ac(); await p.click('#w-demo'); const adsiz = [];
  for (const s of SEKME) { await p.sekme(s); adsiz.push(...await p.evaluate(x => [...document.querySelectorAll('button, input, select')].filter(e => e.offsetParent && !(e.innerText || '').trim() && !e.ariaLabel && !e.title && !e.closest('label') && !document.querySelector(`label[for="${e.id}"]`)).map(e => x + ' ' + e.tagName + '#' + e.id + '.' + e.className), s)); }
  assert.deepEqual([...new Set(adsiz)], []); await p.kapat();
});
