# Moneta – Harcama Takibi

Kişisel harcama takibi uygulaması (eski adı: Kasa Defteri). Gelir, gider ve düzenli ödemeleri (kredi taksiti, kredi kartı, aidat, kira, elektrik, su, doğalgaz, internet…) geçmiş ve gelecek aylarıyla takip eden uygulama. Saf HTML/CSS/JS ile yazıldı; kurulum ya da sunucu gerektirmez. Veriler cihazda (localStorage) saklanır.

## Çalıştırma

`www/index.html` dosyasını tarayıcıda aç. Çevrimdışı çalışma (PWA) için bir sunucudan yayınla:

```bash
cd www && python3 -m http.server 8080   # http://localhost:8080
```

## Test

`npm test` uygulamayı gerçek tarayıcıda dener (`tests/`). Aynı testler her gönderimde GitHub'da da çalışır. Bulunan her hata için bir test eklenir; test verileri uydurmadır.

## Özellikler

- **Sade görünüm (varsayılan):** tek ana ekran: bu ayın kalanı, büyük "Gelir ekle / Gider ekle" düğmeleri, yaklaşan ödemeler, son kayıtlar. Alt menüde yalnızca Ana sayfa, Ödemeler, Ayarlar; Borçlar, Kayıtlar ve grafikler ana sayfadaki bağlantılarla açılır. Ayarlar → Görünüm → Ayrıntılı ile tüm sekmeler geri gelir.
- **Özet:** Günlük / haftalık / aylık / yıllık gelir, gider, fark ve birikim oranı; önceki döneme göre değişim; son 12 dönem grafiği (tablo görünümü de var); kategori dağılımı; yaklaşan ve geciken ödemeler; düzenli plana göre önümüzdeki 6 ayın tahmini.
- **Ödemeler:**
  - *Aylık liste:* ayın tüm ödemeleri, durumları (Ödendi, Gecikti, Yaklaşıyor, Bekliyor, Atlandı), tek dokunuşla ödeme, önceki aylardan kalan gecikmiş ödemeler.
  - *Yıllık tablo:* her plan için 12 ayın durumu ve tutarı; geçmiş ve gelecek yıllar arasında gezinme.
  - *Planlar:* taksit ilerlemesi, kalan taksit ve tutar, sonraki ödeme tarihi.
  - Değişken tutarlı faturalar (≈ tahmini tutar), taksit sayısı, aylık / 2-3-6 ayda bir / yıllık sıklık, talimat etiketi, dönem atlama, devam eden krediler için “geçmiş dönemler ödendi” seçeneği.
- **Borçlar:** kime borç verdin, kimden aldın; kısmi geri ödemeler, kalan tutar, vade ve vadesi geçenler. Borçlar gelir/gider toplamlarına katılmaz.
- **Hatırlatıcılar (Ödemeler → Hatırlatıcılar):** serbest metinli, tek seferlik ya da günlük / haftalık / aylık / yıllık tekrarlı; mobil uygulamada bildirim olarak gelir.
- **Sesle / yazarak hızlı ekleme (üstteki mikrofon):** Türkçe cümleyi anlayıp doğru formu doldurur, kaydetmeden önce kontrol edersin. Örnekler:
  - "markete 450 lira harcadım", "dün benzine 1500 lira", "maaş 68 bin geldi"
  - "elektrik faturası 980 lira ödedim" (düzenli plandaki bu ayın ödemesini de kapatır)
  - "Ahmet'e 2 bin lira borç verdim", "Ahmet 500 lira geri ödedi"
  - "yarın saat 10'da kiracıyı aramayı hatırlat", "her ayın 1'inde sayaç okumayı hatırlat"
  Ses tanıma mobil uygulamada cihazın kendi tanıyıcısıyla, web'de Chrome / Safari ile çalışır; desteklenmezse aynı kutuya yazabilirsin.
- **Kayıtlar:** günlere göre gruplanmış liste, arama ve filtreler, düzenleme / silme, CSV (Excel) dışa aktarma.
- **Ayarlar:** para birimi, açık / koyu tema, uyarı süresi, kategori yönetimi, JSON yedek alma / geri yükleme.

## Hesap ve bulut eşitleme (Supabase)

Giriş yapan kullanıcının kayıtları Android, iPhone ve web'de aynı olur. Veriler önce cihazda tutulur (internet yokken de çalışır), bağlantı gelince kayıt bazında eşitlenir; aynı kayıt iki cihazda değiştiyse son değişiklik kazanır. İlk girişte cihazdaki mevcut kayıtlar hesaba aktarılır.

Kurulum (bir kez):
1. [supabase.com](https://supabase.com) → yeni proje (bölge: Frankfurt).
2. SQL Editor → `supabase/kurulum.sql` dosyasının tamamını yapıştır → Run. (Tablo, satır güvenliği ve "hesabı sil" işlevi.)
3. Authentication → URL Configuration → Site URL: `https://hako54.github.io/Gelir-gider/` (onay ve şifre yenileme bağlantıları buraya döner).
4. Project Settings → API'deki Project URL ve **anon / publishable** anahtarı `www/js/config.js` içine yaz. Gizli `service_role` / `secret` anahtarı asla uygulamaya konmaz.

Notlar: Her kullanıcı yalnızca kendi satırlarını görebilir (RLS). Ücretsiz Supabase projesi 7 gün hiç kullanılmazsa duraklatılır; panelden tek tıkla yeniden açılır, bu sırada uygulama cihazda çalışmaya devam eder. Mağazaya çıkarken kendi e-posta sunucunu (SMTP) bağlamak ve ücretli plana geçmek önerilir.

## Dosya yapısı

```
www/
  index.html            uygulama kabuğu
  css/styles.css        tema ve düzen (açık/koyu)
  js/app.js             tüm mantık (veri modeli, görünümler, grafikler)
  js/capacitor.js       Capacitor çalışma zamanı (npm run runtime ile güncellenir)
  manifest.webmanifest  PWA tanımı
  sw.js                 çevrimdışı önbellek (yalnızca tarayıcıda)
  icons/                PWA ikonları
android/, ios/          native projeler
assets/                 ikon ve açılış ekranı kaynakları
capacitor.config.json   uygulama kimliği ve eklenti ayarları
```

## iPhone'da kullanma (kurulum gerektirmez)

Web sürümü her gönderimde **https://hako54.github.io/Gelir-gider/** adresinde yayınlanır.
iPhone'da **Safari** ile aç → Paylaş düğmesi → **Ana Ekrana Ekle**. Uygulama ana ekranda kendi ikonuyla açılır, internetsiz de çalışır; veriler telefonda saklanır.
(Bildirimler bu yolda yoktur; bildirimler için App Store / TestFlight sürümü gerekir.)

## Android ve iOS uygulaması (Capacitor)

`android/` ve `ios/` klasörleri hazır native projelerdir; `www/` içindeki uygulamayı çalıştırırlar.

| Özellik | Tarayıcı | Android / iOS |
|---|---|---|
| Veri saklama | localStorage | `@capacitor/preferences` (kalıcı) + localStorage yedek kopya |
| Ödeme hatırlatmaları | — | `@capacitor/local-notifications`: son ödeme günü ve “X gün önce” bildirimleri, seçilebilir saat, gecikmiş ödeme uyarısı |
| Yedek / CSV dışa aktarma | dosya indirme | `@capacitor/filesystem` + `@capacitor/share` ile paylaş menüsü (Drive, WhatsApp, Dosyalar…) |
| Android geri tuşu | — | `@capacitor/app`: önce pencereyi kapatır, sonra Özet’e döner, en son uygulamadan çıkar |

### Test APK'sı (bilgisayar gerekmeden)

`main` dalına her gönderimde GitHub Actions bir test APK'sı derler ve şu sabit bağlantıya koyar:

**https://github.com/hako54/Gelir-gider/releases/download/apk-latest/moneta.apk**

Bağlantıyı telefonda aç, inen dosyaya dokunup kur (bilinmeyen kaynaklardan yüklemeye izin vermen gerekir).

### Bilgisayarda geliştirme

Gerekenler: Node.js 22+, Android için Android Studio (JDK 21 ile gelir), iOS için macOS + Xcode 16+.

```bash
npm install
npm run android   # web dosyalarını aktarır ve Android Studio'yu açar
npm run ios       # web dosyalarını aktarır ve Xcode'u açar (macOS)
```

`www/` içinde değişiklik yaptıktan sonra `npm run sync` çalıştır. İkon ya da açılış ekranını değiştirmek için `assets/` içindeki PNG'leri güncelleyip `npm run assets` çalıştır.

### Mağazaya çıkış kontrol listesi

1. **Uygulama kimliği:** `capacitor.config.json` içindeki `com.kasadefteri.app` değerini kendi alan adınla değiştir (ör. `com.seninsirketin.kasadefteri`). Mağazaya çıktıktan sonra değiştirilemez. Değiştirdikten sonra `android/` ve `ios/` klasörlerini silip `npx cap add android && npx cap add ios && npm run assets` ile yeniden oluştur.
2. **Google Play:** Play Console geliştirici hesabı (tek seferlik 25 $). Android Studio → *Build → Generate Signed App Bundle* ile imzalı `.aab` üret; imza anahtarını güvenli sakla.
3. **App Store:** Apple Developer Program (yıllık 99 $), Xcode'da *Signing & Capabilities* altında takımını seç, *Product → Archive* ile yükle.
4. **Gizlilik politikası:** Mağazalar ister. Metin `www/gizlilik.html` dosyasında. Hesap/eşitleme açık olduğu için App Store ve Play formlarında ad, e-posta, kullanıcı kimliği ve kayıtlar beyan edilir; App Store cevapları `docs/app-store.md` içinde.
5. **Gelir modeli:** Ücretli uygulama ya da ücretsiz + uygulama içi satın alma (ör. bulut yedekleme, çoklu cihaz eşitleme, PDF rapor, sınırsız plan). Uygulama içi satın alma için RevenueCat (`@revenuecat/purchases-capacitor`) kolay bir seçenek.
