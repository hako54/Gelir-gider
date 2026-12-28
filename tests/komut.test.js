const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { baslat, bitir, ac, bos, plan } = require('./yardimci');
let p;
before(async () => { await baslat(); p = await ac({ veri: bos({
  plans: [plan({ dueDay: 30 }), plan({ id: 'm', name: 'Maaş', kind: 'maas', dir: 'income', category: 'Maaş', amount: 5000, start: '2026-12', dueDay: 30 })],
  debts: [{ id: 'd1', person: 'Ahmet', dir: 'lent', amount: 2500, date: '2026-12-01', due: null, note: '', payments: [] }] }) }); });
after(bitir);
const bekle = (cumle, beklenen) => test(cumle, async () => {
  const r = await p.komut(cumle);
  for (const [k, v] of Object.entries(beklenen)) assert.equal(r[k], v, `${k}: ${JSON.stringify(r)}`);
});
// 28 Aralık 2026 Pazartesi
bekle('markete 450 lira harcadım', { kind: 'tx', type: 'expense', amount: 450, category: 'Market', date: '2026-12-28' });
bekle('dün taksiye 1.250,50 lira verdim', { amount: 1250.5, category: 'Ulaşım', date: '2026-12-27' });
bekle('iki yüz elli liraya ilaç aldım', { amount: 250, category: 'Sağlık' });
bekle('maaş 68 bin geldi', { type: 'income', amount: 68000, category: 'Maaş' });
bekle('3 bin beş yüz lira ayakkabı', { amount: 3500, category: 'Giyim' });
bekle('kahve 50 dolar', { amount: 50, cur: 'USD', category: 'Yeme-içme' });
// noktalı kuruş, saat ya da tarih sanılmamalı
bekle('markete 45.90 lira harcadım', { amount: 45.9, category: 'Market', date: '2026-12-28' });
bekle('kahve 12.50 tl', { amount: 12.5, date: '2026-12-28' });
bekle('ekmek 12.5 lira', { amount: 12.5, date: '2026-12-28' });
bekle('kahve 5.10 lira', { amount: 5.1, date: '2026-12-28' });
bekle('₺45.90 market', { amount: 45.9 });
bekle('$12.50 kahve', { amount: 12.5, cur: 'USD' });
bekle('15.12.2026 market 300 lira', { amount: 300, date: '2026-12-15' });
bekle('15.12 market 300 lira', { amount: 300, date: '2026-12-15' });
bekle('12 aralıkta markete 300 lira', { amount: 300, date: '2026-12-12' });
bekle('3 gün önce markete 300 lira', { amount: 300, date: '2026-12-25' });
bekle('elektrik faturasını 980 ödedim', { amount: 980, occKey: 'p1|2026-01' });
bekle("Ahmet'e 2 bin borç verdim", { kind: 'debt', dir: 'lent', person: 'Ahmet', amount: 2000 });
bekle("Ayşe'den 500 lira borç aldım", { kind: 'debt', dir: 'borrowed', person: 'Ayşe', amount: 500 });
bekle('Ahmet 1000 lira ödedi', { kind: 'debtpay', debtId: 'd1', amount: 1000 });
bekle("yarın saat 10'da kiracıyı ara diye hatırlat", { kind: 'reminder', date: '2026-12-29', time: '10:00' });
bekle("her ayın 1'inde sayaç oku hatırlat", { kind: 'reminder', repeat: 'monthly', date: '2027-01-01' });
bekle('saat 14.30 toplantıyı hatırlat', { kind: 'reminder', time: '14:30', date: '2026-12-28' });
bekle('5 ocakta sigortayı hatırlat', { kind: 'reminder', date: '2027-01-05' });
bekle('kahve 12.50', { amount: 12.5, date: '2026-12-28' });
bekle('markete 1.250 lira', { amount: 1250 });
bekle("14.30'da markete 300 lira", { amount: 300, date: '2026-12-28' });
bekle('elektriği 15.12 ödedim', { amount: 1000, occKey: 'p1|2026-01', date: '2026-12-15' });
bekle('15.01.2027 sigortayı hatırlat', { kind: 'reminder', date: '2027-01-15', time: '09:00' });
test('ocakta söylenen "15.12" geçen yılın aralığıdır', async () => {
  const q = await ac({ veri: bos(), simdi: '2027-01-03T12:00:00+03:00' });
  const r = await q.komut('15.12 market 300 lira'); assert.equal(r.date, '2026-12-15'); await q.kapat();
});
