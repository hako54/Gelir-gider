# Moneta – App Store başvuru metinleri

App Store Connect → Apps → Moneta → **Distribution** (iOS App → Prepare for Submission; sürüm numarası TestFlight'taki son derlemeyle aynı olmalı).
Her alanın içeriğini aşağıdan kopyala-yapıştır.

## App Information
| Alan | Değer |
|---|---|
| Name | Moneta – Harcama Takibi *(alınmışsa: Moneta)* |
| Subtitle | Harcama Takibi *(Name'de varsa: Gelir, gider ve borç takibi)* |
| Category (Primary) | Finance |
| Category (Secondary) | Productivity |
| Content Rights | Does not contain third-party content |
| Age Rating | Güncel formun bütün sorularını yanıtla; Moneta'da şiddet, kumar, reklam, sohbet ya da herkese açık içerik yok, bu sorulara **None / No** |

## Pricing and Availability
- Price: **Free (0)**
- Availability: All countries/regions *(ya da yalnızca Türkiye)*
- **iPhone and iPad Apps on Apple Silicon Macs**: Make available (Mac'te de çalışır)

## Version

**Promotional Text** (170 karakter)
```
Kredi, kart, aidat ve faturalarını unutma: geciken ödemeler ünlemle uyarır, ana ekran widget’ı bu ay kalanı gösterir. Reklamsız ve ücretsiz.
```

**Description**
```
Moneta, gelirini, giderini, düzenli ödemelerini ve borçlarını tek yerde takip etmenin en sade yolu.

BU AY NE KALDI?
Ana ekranda bu ayın geliri, gideri ve kalan tutarı bir bakışta. Gelir ya da gider eklemek tek dokunuş; istersen sesle söyle: “markete 450 lira harcadım”.

DÜZENLİ ÖDEMELER
Kredi taksitleri, kredi kartı, aidat, kira, elektrik, su, doğalgaz, internet… Bir kez ekle; geçmiş ve gelecek aylarda kendiliğinden görünsün. Kaç taksit kaldığını, toplam ne ödeyeceğini gör.

FİŞ VE FATURA OKUMA
Fişin fotoğrafını çek; tutarı Moneta okusun, sen onayla. Fotoğraf cihazından çıkmaz.

AYLIK BÜTÇE
Kategorilere aylık sınır koy, ne kadarını kullandığını ve aşmaya yaklaşınca uyarıyı gör.

GECİKME UYARISI
Ödemesi geçen her kalem kırmızı ünlemle işaretlenir; ödeme günü yaklaşınca bildirim gelir.

BORÇLAR VE ALACAKLAR
Kime borç verdin, kimden aldın; kısmi ödemeleri kaydet. Taksitli borçlarınla birlikte toplam borcunu gör; borç kapatma planıyla ne zaman borçsuz kalabileceğini hesapla.

ANA EKRAN WIDGET’I
Bu ay kalan tutar, gecikmeler ve sıradaki ödemeler ana ekranında.

GİZLİLİK
Göz simgesiyle maaşını ve tutarlarını tek dokunuşla yıldızla. Reklam yok, izleme yok. Hesap açmazsan kayıtların yalnızca cihazında kalır. İstersen Face ID ile kilitle.

TÜM CİHAZLARINDA
İstersen hesap aç; telefon, tablet ve bilgisayarda aynı kayıtları gör. İnternet yokken de çalışır.

Ayrıca: grafikler ve kategori dağılımı, gelecek ayların nakit akışı tahmini, günlük dolar/euro/sterlin kurları, hatırlatıcılar, karanlık mod, yedekleme ve CSV dışa aktarma.
```

**Keywords** (100 karakter)
```
bütçe,harcama,gider,gelir,kredi kartı,borç,taksit,fatura,kasa defteri,para,birikim,ödeme,aidat
```

| Alan | Değer |
|---|---|
| Support URL | https://hako54.github.io/Gelir-gider/destek.html |
| Marketing URL | https://hako54.github.io/Gelir-gider/ |
| Privacy Policy URL *(App Information'da)* | https://hako54.github.io/Gelir-gider/gizlilik.html |
| Copyright | 2026 + adınız soyadınız (ör. "2026 Ad Soyad") |
| Build | TestFlight'taki en son derleme |

**Screenshots** (`docs/app-store/` klasöründe, örnek verilerle çekildi)
- iPhone 6.9" Display: `iphone-1-ana … iphone-5-ana-koyu` (1320×2868)
- iPad 13" Display: `ipad-1-ana … ipad-5-ana-koyu` (2064×2752)

**App Review Information**
- Sign-in required: **No** (hesap isteğe bağlıdır; uygulama girişsiz tam çalışır)
- Notes:
```
Moneta works fully without an account; all records are stored on the device. An optional account (email + password) only syncs records between the user's own devices. Account deletion is available in Settings → Hesap ve eşitleme → Hesabı sil. Voice input uses Apple's speech recognition to fill the entry form. On first launch, tap "Hesapsız devam et" (Continue without account), or "Önce örneklerle gez" to explore with sample data. The interface is available in Turkish and English (switch on the welcome screen). Receipt photos are read on device with Apple's Vision framework.
```

## App Privacy (Data Types)
Eşitleme (hesap) açıkken:
| Veri | Kullanım | Kullanıcıya bağlı | İzleme |
|---|---|---|---|
| Contact Info → Name | App Functionality | Evet | Hayır |
| Contact Info → Email Address | App Functionality | Evet | Hayır |
| Identifiers → User ID | App Functionality | Evet | Hayır |
| Financial Info → Other Financial Info | App Functionality | Evet | Hayır |
| User Content → Other User Content *(notlar, hatırlatıcılar)* | App Functionality | Evet | Hayır |

Hesap özelliği kapalı bir sürüm çıkarsa: **Data Not Collected** (o durumda `PrivacyInfo.xcprivacy` içindeki veri türleri de boşaltılmalı).

“Do you or your third-party partners use data for tracking?” → **No**
