const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { baslat, bitir, ac, bos, plan, kayit, KEY } = require('./yardimci');
before(baslat); after(bitir);
const dolu = () => bos({ settings: { budgets: { Market: 500 } }, plans: [plan()], overrides: { 'p1|2026-03': { skip: true } }, transactions: [kayit({ id: 'a', note: 'ş "tırnak"; ç' })],
  debts: [{ id: 'd', person: 'Deneme', dir: 'lent', amount: 10, date: '2026-12-01', due: null, note: '', payments: [{ id: 'x', amount: 3, date: '2026-12-02' }] }], reminders: [{ id: 'r', title: 'R', date: '2027-01-01', time: '10:00', repeat: 'none', day: 1, done: false, note: '' }] });
const yukle = (p, ad, icerik) => p.setInputFiles('#importFile', { name: ad, mimeType: 'application/json', buffer: Buffer.from(icerik) });

test('yedek al, her şeyi sil, geri yükle: veriler birebir döner', async () => {
  const p = await ac({ veri: dolu(), hash: 'ayarlar' }), once = await p.veri();
  const [ind] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=exportJson]')]);
  assert.equal(ind.suggestedFilename(), 'moneta-yedek-2026-12-28.json');
  const metin = fs.readFileSync(await ind.path(), 'utf8');
  await p.click('[data-act=wipe]'); await p.click('[data-r="1"]');
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).transactions.length === 0, KEY);
  await yukle(p, 'y.json', metin); await p.click('[data-r="1"]');
  await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).transactions.length === 1, KEY);
  const sonra = await p.veri();
  for (const k of ['transactions', 'plans', 'overrides', 'debts', 'reminders', 'categories']) assert.deepEqual(sonra[k], once[k], k);
  assert.deepEqual(sonra.settings.budgets, { Market: 500 }); assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('bozuk ya da yabancı dosya mevcut veriye dokunmaz', async () => {
  const p = await ac({ veri: dolu(), hash: 'ayarlar' }), once = await p.veri();
  for (const x of ['{bozuk', '{"a":1}', '[]', 'null']) { await yukle(p, 'y.json', x); await p.waitForSelector('#toast.show'); assert.deepEqual(await p.veri(), once); }
  await yukle(p, 'y.json', JSON.stringify(bos())); await p.click('[data-r="0"]'); assert.deepEqual(await p.veri(), once);
  assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('ekleme paketi iki kez açılınca çift kayıt olmaz', async () => {
  const p = await ac({ veri: dolu(), hash: 'ayarlar' }), paket = JSON.stringify({ kasaEkle: true, title: 'Deneme', plans: [plan({ id: 'yeni', name: 'Su' })] });
  await yukle(p, 'e.json', paket); await p.click('[data-r="1"]'); await p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).plans.length === 2, KEY);
  await p.sekme('ayarlar'); await yukle(p, 'e.json', paket); await p.waitForFunction(() => /zaten/.test(document.querySelector('#toast').innerText));
  assert.equal((await p.veri()).plans.length, 2); await p.kapat();
});
test('eski ya da eksik alanlı kayıt açılışı bozmaz', async () => {
  const p = await ac({ veri: { transactions: [{ date: '2026-12-01', amount: '12.5', type: 'expense' }, null, { amount: 'x' }], debts: [{ id: 'd', person: 'A', amount: 5 }], plans: [{ id: 'p', name: 'Eski', start: '2026-12', amount: 10 }] } });
  for (const s of ['ozet', 'odemeler', 'borclar', 'kayitlar', 'ayarlar']) await p.sekme(s);
  assert.equal((await p.veri()).transactions.length, 1); assert.deepEqual(p.hatalar, []); await p.kapat();
});
test('bozuk depo içeriği silinmeden korunur', async () => {
  const p = await ac({ veri: bos() });
  await p.evaluate(k => localStorage.setItem(k, '{"transactions":[{"id":"kay'), KEY); await p.reload(); await p.waitForFunction(() => !!window.KasaDefteri);
  await p.waitForTimeout(200);
  assert.match(await p.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k)).map(x => localStorage.getItem(x)).join(), KEY), /"kay/);
  await p.kapat();
});
test('CSV: Türkçe ondalık, tırnak kaçışı', async () => {
  const p = await ac({ veri: dolu(), hash: 'ayarlar' });
  const [ind] = await Promise.all([p.waitForEvent('download'), p.click('#view-ayarlar [data-act=exportCsv]')]);
  assert.match(fs.readFileSync(await ind.path(), 'utf8'), /^\uFEFFTarih;[\s\S]*2026-12-28;Gider;"Market";100;"ş ""tırnak""; ç"/); await p.kapat();
});
test('çevrimdışı: ilk ziyaretten sonra internetsiz açılır', async () => {
  const p = await ac({ veri: bos({ transactions: [kayit({ note: 'çevrimdışı' })] }), sw: true });
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true); await p.reload(); await p.waitForSelector('#toast', { state: 'attached' });
  await p.waitForFunction(() => /./.test(document.querySelector('#view-ana').innerText)); await p.kapat();
});
