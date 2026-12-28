const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { baslat, bitir, ac, bos, plan } = require('./yardimci');
before(baslat); after(bitir);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const fis = (ad, satirlar, beklenen, veri = bos({ settings: { notify: false } })) => {
  for (const native of ['ios', 'android']) test(`${ad} (${native})`, async () => {
    const p = await ac({ native, ocr: satirlar, veri });
    const [sec] = await Promise.all([p.waitForEvent('filechooser'), p.click('#view-ana [data-act=scan]')]);
    await sec.setFiles({ name: 'fis.png', mimeType: 'image/png', buffer: PNG });
    await p.waitForSelector('#txForm');
    const r = { tutar: await p.inputValue('#f-amount'), tarih: await p.inputValue('#f-date'), yer: await p.inputValue('#f-note'), kategori: await p.locator('#f-cats .on').innerText(), plan: await p.locator('#f-occ').count() };
    for (const [k, v] of Object.entries(beklenen)) assert.equal(r[k], v, JSON.stringify(r));
    assert.deepEqual(p.hatalar, []); await p.kapat();
  });
};
fis('market fişi', ['DENEME MARKET A.Ş.', 'ÖRNEK MAH. DENEME CAD. NO:5', 'TARİH: 27.12.2026 SAAT: 18:42', 'FİŞ NO: 0042', 'EKMEK %1 *15,00', 'SÜT 1 LT %1 *42,50', 'DETERJAN %20 *189,90', 'TOPKDV *32,22', 'TOPLAM *247,40', 'KREDİ KARTI *247,40'],
  { tutar: '247,4', tarih: '2026-12-27', yer: 'DENEME MARKET A.Ş.', kategori: 'Market', plan: 0 });
fis('elektrik faturası açık ödemeyle eşleşir', ['ÖRNEK ELEKTRİK PERAKENDE', 'e-Arşiv Fatura', 'Fatura Tarihi 10.12.2026', 'Son Ödeme Tarihi 30.12.2026', 'KDV 150,25', 'Ödenecek Tutar', '1.001,50'],
  { tutar: '1.001,5', tarih: '2026-12-10', kategori: 'Fatura', plan: 1 }, bos({ settings: { notify: false }, plans: [plan({ start: '2026-12', dueDay: 30 })] }));
fis('indirimli giyim fişi', ['ÖRNEK GİYİM', '26/12/2026 14:05', 'KAZAK 1.299,99', 'PANTOLON 899,99', 'ARA TOPLAM 2.199,98', 'İNDİRİM -659,99', 'GENEL TOPLAM 1.539,99', 'BANKA KARTI 1.539,99'],
  { tutar: '1.539,99', tarih: '2026-12-26', yer: 'ÖRNEK GİYİM', kategori: 'Giyim' });
fis('nakit ve para üstü toplam sanılmaz', ['ÖRNEK KAFE', '28.12.2026', 'KAHVE 85,00', 'TOPLAM 85,00', 'NAKİT 200,00', 'PARA ÜSTÜ 115,00'], { tutar: '85', kategori: 'Yeme-içme' });
fis('noktalı kuruş', ['ÖRNEK BÜFE', '28-12-26', 'TOPLAM 1,245.50'], { tutar: '1.245,5', tarih: '2026-12-28' });
fis('olmayan tarih bugüne döner', ['ÖRNEK MARKET', '31.02.2026', 'TOPLAM 50,00'], { tutar: '50', tarih: '2026-12-28' });
