const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { baslat, bitir, ac, bos, plan, kayit, metin } = require('./yardimci');
before(baslat); after(bitir);
const dene = (ad, sec, fn) => test(ad, async () => { const p = await ac(sec); await fn(p); assert.deepEqual(p.hatalar, []); await p.kapat(); });

dene('ay toplamları yalnız o ayı sayar', { veri: bos({ transactions: [
  kayit({ type: 'income', amount: 1000, category: 'Maaş', date: '2026-12-01' }), kayit({ amount: 250.75, date: '2026-12-31' }),
  kayit({ amount: 999, date: '2026-11-30' }), kayit({ amount: 999, date: '2027-01-01' })] }) }, async p => {
  assert.match(await metin(p, '#view-ana .hero'), /\+?₺749,25[\s\S]*₺1\.000[\s\S]*₺250,75/);
  await p.sekme('kayitlar');
  assert.match(await metin(p, '#txList .sumstrip'), /2[\s\S]*₺1\.000[\s\S]*₺250,75[\s\S]*₺749,25/);
});
dene('31. gün kısa aylarda ay sonuna çekilir, artık yıl 29 Şubat', { simdi: '2028-02-28T12:00:00+03:00', hash: 'odemeler', veri: bos({ plans: [plan({ dueDay: 31, start: '2028-02', name: 'Kira', kind: 'kira', category: 'Kira' })] }) }, async p => {
  await p.click('[data-act=occ]');
  assert.match(await metin(p, '#sheet'), /29 Şubat 2028/);
});
dene('taksit sayısı ve son taksit yıl geçişinde doğru', { hash: 'odemeler', veri: bos({ plans: [plan({ name: 'Kredi', kind: 'kredi', category: 'Kredi', start: '2026-11', count: 4, dueDay: 5, paidUntil: '2026-11' })] }) }, async p => {
  await p.click('[data-act=payView][data-v=plans]');
  const t = await metin(p, '#view-odemeler');
  assert.match(t, /1\/4 taksit/); assert.match(t, /3 taksit/); assert.match(t, /₺3\.000/);
  await p.click('[data-act=payView][data-v=list]');
  assert.match(await metin(p, '#view-odemeler'), /Gecikti/);
  for (const ay of ['Ocak 2027', 'Şubat 2027']) { await p.click('[data-act=payShift][data-v="1"]'); assert.match(await metin(p, '#view-odemeler'), new RegExp(ay)); assert.equal(await p.locator('#view-odemeler [data-act=occ]').count(), 1); }
  await p.click('[data-act=payShift][data-v="1"]'); assert.equal(await p.locator('#view-odemeler [data-act=occ]').count(), 0);
});
dene('planı düzenlemek geciken dönemi ödenmiş yapmaz', { hash: 'odemeler', veri: bos({ plans: [plan({ paidUntil: '2026-09' })] }) }, async p => {
  await p.click('[data-act=payView][data-v=plans]'); await p.click('.plan');
  await p.fill('#p-amount', '1100'); await p.click('#planForm [type=submit]');
  const pl = (await p.veri()).plans[0];
  assert.equal(pl.amount, 1100); assert.equal(pl.paidUntil, '2026-09');
});
dene('kurulumda bu ay ödenmiş sayılan plan düzenlenince gecikmiş görünmez', { hash: 'odemeler', veri: bos({ plans: [plan({ start: '2026-12', paidUntil: '2026-12' })] }) }, async p => {
  await p.click('[data-act=payView][data-v=plans]'); await p.click('.plan');
  await p.fill('#p-name', 'Elektrik evi'); await p.click('#planForm [type=submit]');
  assert.equal((await p.veri()).plans[0].paidUntil, '2026-12');
});
dene('"önceki dönemleri ödenmiş say" açılıp kapatılabilir', { hash: 'odemeler', veri: bos({ plans: [plan()] }) }, async p => {
  const duzenle = async secili => {
    await p.click('[data-act=payView][data-v=plans]'); await p.click('.plan');
    if (!(await p.locator('#p-past').isVisible())) await p.click('.more-opts summary');
    await p.setChecked('#p-past', secili); await p.click('#planForm [type=submit]');
    return (await p.veri()).plans[0].paidUntil;
  };
  assert.equal(await duzenle(true), '2026-11'); assert.equal(await duzenle(false), null);
});
dene('ödendi işaretle, geri al', { hash: 'odemeler', veri: bos({ plans: [plan({ start: '2026-12' })] }) }, async p => {
  await p.click('[data-act=occ]'); await p.fill('#o-amount', '1.234,50'); await p.click('#o-form [type=submit]');
  let v = await p.veri(); assert.equal(v.transactions[0].amount, 1234.5); assert.equal(v.transactions[0].period, '2026-12');
  await p.click('#toast button'); assert.equal((await p.veri()).transactions.length, 0);
});
dene('borç kısmi ödeme, fazlası kalanla sınırlı', { hash: 'borclar', veri: bos({ debts: [{ id: 'd', person: 'Deneme', dir: 'borrowed', amount: 1000, date: '2026-11-01', due: '2026-12-20', note: '', payments: [] }] }) }, async p => {
  assert.match(await metin(p, '#view-borclar'), /Vadesi geçti|vade 8 gün geçti/);
  await p.click('[data-act=payDebt]'); await p.fill('#dp-amount', '400,25'); await p.click('#dpForm [type=submit]');
  assert.match(await metin(p, '#view-borclar'), /₺599,75/);
  await p.click('[data-act=payDebt]'); await p.fill('#dp-amount', '5000'); await p.click('#dpForm [type=submit]');
  assert.deepEqual((await p.veri()).debts[0].payments.map(x => x.amount), [400.25, 599.75]);
});
dene('aylık hatırlatıcı 31 Aralıktan 31 Ocağa, sonra 28 Şubata geçer', { simdi: '2026-12-31T23:30:00+03:00', hash: 'odemeler', veri: bos({ reminders: [{ id: 'r', title: 'Sayaç', date: '2026-12-31', time: '10:00', repeat: 'monthly', day: 31, done: false, note: '' }] }) }, async p => {
  await p.click('[data-act=payView][data-v=reminders]'); await p.click('[data-act=doneRem]');
  assert.equal((await p.veri()).reminders[0].date, '2027-01-31');
  await p.click('[data-act=doneRem]'); assert.equal((await p.veri()).reminders[0].date, '2027-02-28');
});
dene('uygulama açıkken ay değişince ekranlar yeni aya geçer', { simdi: '2026-12-31T23:59:00+03:00', native: 'ios', hash: 'odemeler', veri: bos({ settings: { notify: false }, plans: [plan({ start: '2026-12' })], transactions: [kayit({ date: '2027-01-01', amount: 77 })] }) }, async p => {
  assert.match(await metin(p, '#view-odemeler'), /Aralık 2026/);
  await p.clock.setFixedTime(new Date('2027-01-01T08:00:00+03:00'));
  await p.evaluate(() => window.__resume());
  assert.match(await metin(p, '#view-odemeler'), /Ocak 2027/);
  await p.sekme('kayitlar'); assert.match(await metin(p, '#view-kayitlar'), /Ocak 2027[\s\S]*₺77/);
  await p.sekme('ozet'); assert.match(await metin(p, '#view-ozet'), /Ocak 2027/);
});
dene('bütçe aşımı uyarısı', { veri: bos({ settings: { budgets: { Market: 500 } }, transactions: [kayit({ amount: 450 })] }) }, async p => {
  await p.click('[data-act=addType][data-type=expense]'); await p.fill('#f-amount', '100'); await p.click('#txForm [type=submit]');
  assert.match(await metin(p, '#toast'), /₺50 aşıldı/);
});
