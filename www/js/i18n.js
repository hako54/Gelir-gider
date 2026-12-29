/* Moneta dil desteği.
   Uygulama metinleri Türkçe yazılır; seçilen dil Türkçe değilse ekrana gelen her yazı (metin düğümleri ve
   placeholder / aria-label / title öznitelikleri) bu sözlükle çevrilir. Önce tam eşleşme, sonra içinde geçen
   sabit ifadeler (uzundan kısaya) değiştirilir; tutar, tarih ve adlar olduğu gibi kalır.
   Yeni dil eklemek: LANGS'a ekle, DICT[kod] = { 'Türkçe': 'çeviri', ... } yaz. */
(function () {
  const LANGS = { tr: 'Türkçe', en: 'English' };
  const KEY = 'moneta.lang';
  let lang;
  try { lang = localStorage.getItem(KEY); } catch { lang = null; }
  if (!LANGS[lang]) lang = /^tr\b/i.test(navigator.language || 'tr') ? 'tr' : 'en';

  const EN = {
    // ---- genel / gezinme
    'Ana sayfa': 'Home', '‹ Ana sayfa': '‹ Home', 'Özet': 'Summary', 'Ödemeler': 'Payments', 'Borçlar': 'Debts', 'Kayıtlar': 'Records', 'Ayarlar': 'Settings',
    'Tercihler': 'Preferences', 'Yeni kayıt': 'New record', 'Yeni kayıt ekle': 'Add new record', 'Moneta – Harcama Takibi': 'Moneta – Expense Tracker',
    'Kaydet': 'Save', 'Vazgeç': 'Cancel', 'Sil': 'Delete', 'Düzenle': 'Edit', 'Ekle': 'Add', 'Kaldır': 'Remove', 'Yeni gelir kategorisi': 'New income category', 'Yeni gider kategorisi': 'New expense category', 'Devam': 'Continue', 'Onayla': 'Confirm',
    'Geri al': 'Undo', 'Geri alındı': 'Undone', 'Kopyala': 'Copy', 'Tümü': 'All', 'Tümü ›': 'All ›', 'Hepsi': 'All', 'Önceki': 'Previous', 'Sonraki': 'Next', 'Sonraki:': 'Next:',
    'Bugün': 'Today', 'Dün': 'Yesterday', 'Yarın': 'Tomorrow', 'bugün': 'today', 'dün': 'yesterday', 'yarın': 'tomorrow', 'evet': 'yes', 'hayır': 'no',
    'Tarih': 'Date', 'Tutar': 'Amount', 'Not': 'Note', 'Kategori': 'Category', 'Kategoriler': 'Categories', 'Tür': 'Type', 'Ad': 'Name', 'Kişi': 'Person', 'Saat': 'Time',
    'Durum': 'Status', 'Gizli': 'Hidden', 'İsteğe bağlı': 'Optional', 'Süresiz': 'No end', 'Tablo': 'Table', 'Liste': 'List', 'Grafik': 'Chart', 'Fark': 'Difference',
    'Gelir': 'Income', 'Gider': 'Expense', 'gelir': 'income', 'gider': 'expense', 'Gelirler': 'Income', 'Kayıt': 'Record', 'kayıt': 'records', 'Dönem': 'Period',
    'Gün': 'Day', 'Ay': 'Month', 'Günlük': 'Daily', 'Haftalık': 'Weekly', 'Aylık': 'Monthly', 'Yıllık': 'Yearly', 'Kalan': 'Left', 'Kalan:': 'Left:',
    'Gelir ekle': 'Add income', 'Gider ekle': 'Add expense', 'ya da söyle:': 'or say:', 'Fiş / fatura': 'Receipt', 'Fiş / fatura fotoğrafından ekle': 'Add from receipt / invoice photo',
    'Sesle ekle': 'Add by voice', 'Sesle ya da yazarak ekle': 'Add by voice or text', 'Konuşarak söyle': 'Say it', 'Tutarları gizle': 'Hide amounts', 'Gizli tutarları göster': 'Show hidden amounts',
    'Bölümler': 'Sections', 'Moneta’ya hoş geldin': 'Welcome to Moneta',

    // ---- karşılama / kurulum
    'Gelirini, giderini, kredi ve faturalarını tek yerde takip et. Ödemesi geçen her şey seni uyarır.': 'Track your income, expenses, loans and bills in one place. Anything overdue alerts you.',
    '1 dakikada kurulum': '1-minute setup', 'Maaşını ve düzenli ödemelerini gir, gerisi kendiliğinden listelenir.': 'Enter your salary and regular payments; the rest is listed automatically.',
    'Hızlı kayıt': 'Quick entry', '“Gider ekle”ye dokun ya da söyle: “markete 450 lira harcadım”.': 'Tap “Add expense” or say: “spent 450 on groceries”.',
    'Gizli kalır': 'Stays private', 'Veriler cihazında. Göz simgesiyle tutarları yıldızla.': 'Your data stays on your device. Use the eye icon to hide amounts.',
    'Kendi bilgilerimle başla': 'Start with my own data', 'Önce örneklerle gez': 'Explore with sample data first', 'Dil': 'Language', 'Uygulamanın dili.': 'App language.', 'Zaten hesabım var, giriş yap': 'I already have an account, sign in', 'Kayıtlarını yalnızca sen görürsün. Göz simgesiyle tutarları yıldızla.': 'Only you can see your records. Use the eye icon to hide amounts.', 'Hesap açarsan': 'With an account', 'Kayıtların telefon, tablet ve bilgisayarında aynı olur; her yerden ulaşırsın. Cihazın kaybolsa da kayıtların kaybolmaz.': 'Your records stay in sync on your phone, tablet and computer, so you can reach them anywhere. Even if you lose your device, your records are safe.', 'Hesapsız devam edersen': 'Without an account', 'Kayıtların yalnızca bu cihazda durur. Başka cihazdan göremezsin.': 'Your records stay only on this device. You can’t see them from another device.', 'Hesapsız devam et': 'Continue without an account', 'Adın': 'Your name', 'Üst bölümde görünür': 'Shown at the top', 'Adını yaz.': 'Enter your name.', 'Adı değiştir': 'Change name', 'Eşitleme': 'Sync', 'Uygulama her açıldığında ve 1 dakikadan uzun arka planda kaldığında hesap şifren sorulur.': 'Your account password is asked each time the app opens or after it’s been in the background for more than 1 minute.', 'Moneta kilitli': 'Moneta is locked', 'Merhaba,': 'Hello,', 'Devam etmek için hesap şifreni gir.': 'Enter your account password to continue.', 'Şifre': 'Password', 'Kilidi aç': 'Unlock', 'Şifreni yaz.': 'Enter your password.', 'Şifre hatalı.': 'Wrong password.', 'Farklı hesapla gir': 'Use another account', 'Farklı hesapla gir ve şifre yenilemeyi oradan iste.': 'Use another account and request a password reset there.', 'Şifre yenileme bağlantısını e-postana gönderdik.': 'We sent a password reset link to your email.', 'Bu cihazdaki oturum kapatılsın mı? Kayıtların bulutta kalır; yeniden giriş yapınca geri gelir.': 'Sign out on this device? Your records stay in the cloud and come back when you sign in again.', 'Üst bölümde ve kilit ekranında görünür.': 'Shown at the top and on the lock screen.', 'Adın kaydedildi.': 'Name saved.', 'Para birimi': 'Currency', 'Kur': 'Rate', 'Kur alınıyor…': 'Getting rate…', 'Kur alınamadı; elle yaz.': 'Couldn’t get the rate; enter it manually.', 'İnternet yok; bilinen son kur:': 'Offline; last known rate:', 'kuru': 'rate', 'Avrupa Merkez Bankası': 'European Central Bank', 'Elle girilen kur': 'Rate entered manually', 'Kayıttaki kur': 'Saved rate', 'Kuru gir.': 'Enter the exchange rate.', '3 aylık': 'Quarterly', 'Borç kapatma planı': 'Debt payoff plan', 'Nakit akışı': 'Cash flow', 'Gram altın': 'Gold (grams)', 'Uluslararası altın fiyatı': 'International gold price', 'her ay o günün kuruyla hesaplanır': 'converted at each month’s rate', 'borç bu birimde takip edilir': 'the debt is tracked in this unit', 'Aylık bütçeler': 'Monthly budgets', 'Market, yeme-içme gibi kategorilere aylık sınır koy; yaklaşınca ve aşınca uyarayım.': 'Set monthly limits for categories like groceries or dining out; you’ll be warned as you get close and when you go over.', 'Bütçe belirle': 'Set budgets', 'Düzenle': 'Edit', 'Boş bırakılan kategori için bütçe tutulmaz. Gri sayı son 3 ayın ortalaması.': 'Leave a category empty for no budget. The grey number is your 3-month average.', 'Bütçeler kaydedildi': 'Budgets saved', 'Bütçeler kaldırıldı': 'Budgets removed', 'Günlük kurlar': 'Daily exchange rates', 'Ana sayfada dolar, euro ve sterlinin günlük kuru.': 'Daily dollar, euro and pound rates on the home screen.', 'Göster': 'Show', 'Gizle': 'Hide', 'Gelirler, taksitler, faturalar ve ortalama harcamana göre önümüzdeki aylar': 'The coming months based on income, installments, bills and your average spending', '6 ay': '6 months', '12 ay': '12 months', 'Harcama': 'Spending', 'Borç planı': 'Debt plan', 'Birikimli': 'Cumulative', 'Planı oluştur': 'Create plan', 'Planı aç': 'Open plan', 'Planı kaydet': 'Save plan', 'Kartlar ve hesaplar biter': 'Cards & accounts paid off', 'Tamamen borçsuz': 'Fully debt-free', 'Ödenecek faiz (tahmini)': 'Interest to pay (est.)', 'Toplam faiz': 'Total interest', 'Bitmiyor': 'Never', 'Çığ': 'Avalanche', 'Kartopu': 'Snowball', 'yüksek faiz önce': 'highest rate first', 'küçük borç önce': 'smallest balance first', 'Taksitler dışında her ay borçlara ayırabileceğin tutar': 'What you can put toward debts each month, besides installments', 'Biten taksitlerin tutarını borçlara ekle': 'Add finished installments to the budget', 'Bir kredi bitince o taksit kadar para bakiyeleri kapatmaya gider.': 'When a loan ends, that installment goes toward paying off balances.', 'Kapatma sırası': 'Payoff order', 'faiz oranına dokunup düzeltebilirsin': 'tap a rate to correct it', 'Faizli bakiyeler': 'Interest-bearing balances', 'Kalan taksitler': 'Remaining installments', '(tahmini)': '(estimated)', 'aylık': 'monthly', 'faiz': 'interest', 'Borç kapatma planı kaydedildi': 'Payoff plan saved', 'Aylık faiz % (isteğe bağlı)': 'Monthly interest % (optional)', 'Kart ve esnek hesaplarda borç kapatma planı için kullanılır.': 'Used by the payoff plan for cards and overdraft accounts.', 'Faizi yüzde olarak yaz (ör. 3,5).': 'Enter the rate as a percent (e.g. 3.5).', 'Bu bütçe faizleri karşılamıyor; borç büyüyor. Planı açıp bütçeyi artır.': 'This budget doesn’t cover the interest; debt is growing. Open the plan and raise the budget.', 'Bu tutar faizleri karşılamıyor; bakiyeler büyüyor. Tutarı artır.': 'This amount doesn’t cover the interest; balances are growing. Raise it.', 'Taksitler kendi takviminde ödenir; bu plan faizli bakiyeler (kart, esnek hesap, kişiler) içindir.': 'Installments are paid on their own schedule; this plan is for interest-bearing balances (cards, overdraft, people).', 'Her ay borçlara ne kadar ayırabileceğini yaz; hangi borcu önce kapatacağını, ne zaman borçsuz kalacağını ve ne kadar faiz ödeyeceğini hesaplayayım.': 'Enter how much you can put toward debts each month; you’ll see which debt to pay first, when you’ll be debt-free and how much interest you’ll pay.', 'Kredi kartları': 'Credit cards', 'Krediler': 'Loans', 'Kişiler': 'People', 'Faturalar ve diğer ödemeler': 'Bills and other payments', 'Düzenli gelirler': 'Regular income', 'aylık': 'monthly', '3 ay': '3 months', 'Ödeme toplamı': 'Payment total', 'Bu çeyrekte ödeme yok': 'No payments this quarter', 'Başka bir çeyrek seç.': 'Pick another quarter.', '3 aylık ödeme toplamı': 'Quarterly payment total', 'Her hücre 3 ayın toplamı; alttaki sayı ödenen ay / toplam ay. Dokununca ödenmemiş ilk ay açılır.': 'Each cell is a 3-month total; the small number is months paid / total. Tap to open the first unpaid month.', 'çeyrek': 'quarter', 'Moneta’yı açmak için doğrula': 'Verify to open Moneta', 'Şifre kullan': 'Use password', 'Bu cihazda biyometrik doğrulama ayarlı değil.': 'Biometric authentication isn’t set up on this device.', 'ile açma açıldı.': 'unlock turned on.', 'ile açma kapatıldı.': 'unlock turned off.', 'ile aç': 'unlock', 'Yüz tanıma': 'Face unlock', 'Parmak izi': 'Fingerprint', 'Parmak izi / yüz tanıma': 'Fingerprint / face', 'Şifre yerine kullanılır. Bu cihaza özel ayar.': 'Used instead of your password. This setting is for this device only.', 'Uygulama her açıldığında ve 1 dakikadan uzun arka planda kaldığında kilitlenir.': 'The app locks every time it opens and after more than 1 minute in the background.', 'Kapat': 'Close', 'Etkinleştir': 'Turn on', 'Devre dışı bırak': 'Turn off',
    'Aydınlık': 'Light', 'Değişiklikleri kaydet': 'Save changes', 'gelir ve gider': 'income and expenses', 'gelir yok': 'no income', 'gider yok': 'no expenses',
    'ör.': 'e.g.', 'vade': 'due', 'toplam': 'total', 'Gelir eklendi': 'Income added', 'Gider eklendi': 'Expense added', 'Devam eden': 'Open', 'Devam ediyor': 'Open',
    'Hızlı kurulum': 'Quick setup', 'Sadece bildiklerini doldur; gerisini sonra eklersin. Gün boşsa gri yazan gün kullanılır.': 'Fill in only what you know; add the rest later. If the day is empty, the grey day is used.',
    'Kaydet ve başla': 'Save and start', 'Şimdilik atla': 'Skip for now', 'Hazırsın. İlk kaydını ekleyebilirsin.': 'You’re ready. Add your first record.',
    'düzenli ödeme eklendi. Takvimin hazır!': 'regular payments added. Your calendar is ready!',
    'Başlarken': 'Getting started', 'Gelirini ekle (maaş vb.)': 'Add your income (salary etc.)', 'Düzenli ödemelerini ekle (kira, fatura, kredi)': 'Add regular payments (rent, bills, loans)',
    'İlk harcamanı gir': 'Enter your first expense', 'Bunu gizle': 'Hide this',
    'tutarı': 'amount', 'tutar': 'amount',

    // ---- ana ekran / özet
    'Bu ay kalan': 'Left this month', 'Bu ay ödenecek': 'Due this month', 'Aylık kalan': 'Left per month', 'Kalan tutar': 'Remaining', 'Yaklaşan ödemeler': 'Upcoming payments',
    'Yaklaşan': 'Upcoming', 'Yaklaşanlar': 'Upcoming', 'Yaklaşıyor': 'Due soon', 'Son kayıtlar': 'Recent records', 'Henüz ödeme planı yok': 'No payment plans yet',
    'Kredi, kart, aidat ve faturalarını ekle; tarihi yaklaşınca burada görünsün.': 'Add your loans, cards, dues and bills; they’ll show here as they come due.',
    'İlk planı ekle': 'Add first plan', 'Henüz kayıt yok': 'No records yet', 'Yukarıdaki düğmelerle ilk gelirini ya da giderini ekle.': 'Add your first income or expense with the buttons above.',
    'Her şey yolunda': 'All good', 'Önümüzdeki 14 günde bekleyen ödeme yok.': 'No payments due in the next 14 days.',
    'Önümüzdeki 14 gün: ödemeler, hatırlatıcılar ve borç vadeleri': 'Next 14 days: payments, reminders and debt due dates',
    'ödeme bekliyor · gelir ve giderlerini ekledikçe kalan tutar burada hesaplanır': 'payments pending · the remaining amount is calculated here as you add income and expenses',
    'gecikmiş ödemen var': 'overdue payments', 'hemen kontrol et': 'check now', 'Gecikme var:': 'Overdue:', 'Gecikme:': 'Overdue:', 'Gecikti': 'Overdue', 'Geciken': 'Overdue',
    'Önceki aylardan kalan': 'Left from previous months', 'Bu dönemde': 'This period', 'Seçili dönem': 'Selected period', 'önceki döneme göre': 'vs previous period',
    'aylık ort.': 'monthly avg.', 'günlük ort.': 'daily avg.', 'Gelir eksi gider': 'Income minus expenses', 'Birikim oranı': 'Savings rate', 'Farkın gelire oranı': 'Difference as share of income',
    'Gelir ve giderlerini günlük, haftalık, aylık ya da yıllık izle.': 'Track income and expenses daily, weekly, monthly or yearly.',
    'Paranın gittiği yerler': 'Where your money goes', 'Gelir kaynakları': 'Income sources', 'Paranın nereye gittiğini gör.': 'See where your money goes.',
    'Kayıt ekledikçe kategorilere göre dağılım burada görünür.': 'As you add records, the breakdown by category appears here.',
    'kategoriye dokunarak filtrele': 'tap a category to filter', 'Filtreyi kaldır': 'Clear filter', 'Tüm kategoriler': 'All categories',
    'Son 14 gün': 'Last 14 days', 'Son 12 hafta': 'Last 12 weeks', 'Son 12 ay': 'Last 12 months', 'Son 5 yıl': 'Last 5 years',
    'Son dönem seçili dönemdir. Çubuğun üzerine gel ya da dokun.': 'The last bar is the selected period. Hover or tap a bar.',
    'gelir ve gider grafiği': 'income and expense chart', ': gelir ve gider': ': income and expenses',
    'Düzenli gelir ve ödeme planlarına göre tahmin': 'Forecast based on regular income and payment plans', 'Önümüzdeki 6 ay': 'Next 6 months',
    'Tahmin için plan gerekli': 'Forecast needs plans', 'Maaşını ve düzenli ödemelerini eklediğinde önümüzdeki ayların dengesi burada görünür.': 'Once you add your salary and regular payments, the balance of the coming months shows here.',
    'Değişken tutarlı faturalar (≈) son girilen tutarla hesaplanır.': 'Variable bills (≈) are estimated from the last amount entered.',
    'Aylık gelirin': 'Your monthly income', 'Aylık gelirler': 'Monthly income', 'Aylık ödemeler': 'Monthly payments', 'Aylık ödeme toplamı': 'Total monthly payments',
    'Düzenli ödemelerin': 'Your regular payments', 'Düzenli ödemeler': 'Regular payments', 'Genel durum': 'Overview', 'Hareketler': 'Activity',
    'Bu dönemde kayıt yok. Sağ alttaki “+” ile ya da “Yeni kayıt” düğmesiyle ilk kaydını ekle.': 'No records in this period. Add your first one with “+” or the “New record” button.',
    'Bu dönemde yalnızca gider kaydı var. Dengeyi görmek için gelirini de ekle.': 'Only expenses in this period. Add your income to see the balance.',
    'Bu aralıkta gösterilecek kayıt yok.': 'No records in this range.', 'Grafikler ve ayrıntılı özet': 'Charts and detailed summary',
    'Kategoriler, son 12 ay, gelecek tahmini': 'Categories, last 12 months, forecast', 'Tüm gelir ve gider kayıtların, gün gün.': 'All your income and expense records, day by day.',
    'Kredi, kart, aidat ve faturaların; geçmiş ve gelecek aylarıyla.': 'Your loans, cards, dues and bills, past and future months.',
    'Kime ne kadar borç verdin, kimden aldın; ne kadarı geri ödendi.': 'Who you lent to, who you borrowed from, and how much was repaid.',
    'Kime borç verdin, kimden aldın': 'Who you lent to, who you borrowed from', '· örnek veriler yüklü': '· sample data loaded',
    'Örnek verileri görüyorsun.': 'You’re viewing sample data.', 'Uygulamayı denemen için hazırlandı; kendi kayıtlarına başlamak için örnekleri temizle.': 'Prepared so you can try the app; clear the samples to start your own records.',
    'Örnekleri temizle ve başla': 'Clear samples and start', 'İpucu: bir kaydı sola kaydırarak düzenleyebilir ya da silebilirsin.': 'Tip: swipe a record left to edit or delete it.',

    // ---- ödemeler
    'Aylık liste': 'Monthly list', 'Yıllık tablo': 'Yearly table', 'Planlar': 'Plans', 'Hatırlatıcılar': 'Reminders', 'Bu aya dön': 'Back to this month',
    'Hücreye dokunarak ödendi işaretle ya da tutarı düzenle.': 'Tap a cell to mark it paid or edit the amount.', 'yılında plan yok': 'has no plans',
    'Ödeme planı eklediğinde her ayın durumu bu tabloda görünür.': 'Once you add a payment plan, each month’s status appears in this table.',
    'Bu ay planlı ödeme yok.': 'No planned payments this month.', 'Ödeme planı ekle': 'Add payment plan', 'Ödeme planı': 'Payment plan', 'ödeme planı': 'payment plans',
    'Kredi taksiti, kredi kartı, aidat, kira, elektrik, su, doğalgaz, internet gibi düzenli ödemelerini bir kez ekle; her ay otomatik olarak listelensin.': 'Add regular payments like loan installments, credit cards, dues, rent, electricity, water, gas and internet once; they’ll be listed every month automatically.',
    'Ödendi': 'Paid', 'Ödenmedi': 'Not paid', 'Alındı': 'Received', 'Alınmadı': 'Not received', 'Atlandı': 'Skipped', 'Bekliyor': 'Pending', 'Bekleniyor': 'Expected',
    'Ödendi sayıldı': 'Counted as paid', 'Alındı sayıldı': 'Counted as received', 'Öde': 'Pay', 'Ödeme': 'Payment', 'ödeme': 'payments', 'Talimatlı': 'Auto-pay',
    'Son gün': 'Due date', 'Bugün son gün': 'Due today', 'Bugün son gün:': 'Due today:', 'Zamanı geçti': 'Time passed', 'Bitti': 'Done', 'Tamamlandı': 'Done',
    'gün kaldı': 'days left', 'gün gecikti': 'days overdue', 'gün geçti': 'days ago', 'gün sonra:': 'days later:', 'gün önce': 'days before', 'bugün ödemeli': 'due today',
    'taksit gecikti': 'installments overdue', 'taksit ödendi': 'installments paid', 'taksit ×': 'installments ×', 'taksit': 'installments', 'Taksit': 'Installment',
    '· Taksit': '· Installment', '· Toplam': '· Total', '· kalan': '· left', '· sonraki': '· next', '· ödenecek': '· to pay', '· bu dönem atlandı': '· this period skipped',
    '· düzenli ödeme': '· regular payment', 'kalan': 'left', 'tamamı ödendi': 'fully paid', 'plan ·': 'plans ·', 'kalem': 'items',
    'Ödemeyi kaydet': 'Record payment', 'Yalnızca tutarı kaydet': 'Save amount only', 'Bu dönemi atla': 'Skip this period', 'Atlamayı geri al': 'Undo skip',
    'Bu dönem atlandı': 'This period skipped', 'Dönem yeniden takipte': 'Period tracked again', 'Tutar güncellendi': 'Amount updated',
    'Alınma': 'Received', 'Ödeme tarihi': 'Payment date', 'Alınma tarihi': 'Date received', 'Tahmini tutar. Faturadaki gerçek tutarı yaz.': 'Estimated amount. Enter the actual amount on the bill.',
    '≈ tahmini tutar': '≈ estimated amount', 'Bu dönem, plan eklenirken “önceki dönemleri ödenmiş say” seçildiği için ödenmiş kabul ediliyor.': 'This period counts as paid because “count earlier periods as paid” was chosen when adding the plan.',
    'ödemesidir. Silersen o ay “ödenmedi” görünür.': 'payment. If you delete it, that month shows as “not paid”.',
    'olarak işaretlendi': 'marked', 'olarak işaretle': 'mark as', 'ödemesi olarak işaretle': 'payment', 'planının': 'plan’s', 'ödendi': 'paid', 'alındı': 'received',
    'Planı düzenle': 'Edit plan', 'Ödeme planını düzenle': 'Edit payment plan', 'Yeni ödeme planı': 'New payment plan', 'Her ay (ya da seçtiğin aralıkla) otomatik listelenir.': 'Listed automatically every month (or at the interval you choose).',
    'Düzenli gelir': 'Regular income', 'Tutar her ay değişiyor': 'Amount changes monthly',
    'Fatura ve kart ekstresi gibi. Girdiğin tutar tahmin olarak kullanılır; her ay gerçek tutarı öderken girersin.': 'Like bills and card statements. The amount you enter is used as an estimate; enter the actual amount each month when paying.',
    'Ayın kaçında ödenir?': 'Day of month due?', '31 = ay sonu': '31 = end of month', 'Kaç taksit kaldı?': 'Installments left?', 'Boş bırakırsan süresiz devam eder.': 'Leave empty to continue indefinitely.',
    'Son ödeme:': 'Last payment:', 'Daha fazla seçenek': 'More options', 'Sıklık': 'Frequency', 'İlk ödeme ayı': 'First payment month',
    'Bu aydan önceki dönemleri ödenmiş say': 'Count periods before this month as paid',
    'Devam eden bir krediyi sonradan ekliyorsan işaretle; geçmiş taksitler “gecikti” görünmez.': 'Check this if you’re adding an ongoing loan; past installments won’t show as overdue.',
    'Otomatik ödeme talimatı var': 'Has automatic payment order', 'Hatırlatma amaçlı etiket.': 'A label for your reference.', 'Planı sil': 'Delete plan', 'Planı ekle': 'Add plan',
    'Plan eklendi': 'Plan added', 'Plan güncellendi': 'Plan updated', 'Plan silindi': 'Plan deleted', 'Plan silinsin mi?': 'Delete plan?', 'Plana bir ad ver.': 'Give the plan a name.',
    'planı silinecek. Daha önce yapılmış': 'plan will be deleted. The', 'ödeme kaydı Kayıtlar’da normal gider olarak kalır.': 'payment records already made stay in Records as normal expenses.',
    'Taksit sayısı en az 1 olmalı.': 'Installments must be at least 1.', 'Ödeme günü 1 ile 31 arasında olmalı.': 'Payment day must be between 1 and 31.',
    'İlk ödeme ayını YYYY-AA biçiminde gir (ör. 2026-10).': 'Enter the first payment month as YYYY-MM (e.g. 2026-10).',
    'Her ay': 'Monthly', 'İki ayda bir': 'Every 2 months', 'Üç ayda bir': 'Every 3 months', 'Altı ayda bir': 'Every 6 months', 'Yılda bir': 'Yearly',
    'Her gün': 'Every day', 'Her hafta': 'Every week', 'Her yıl': 'Every year', 'Tekrar': 'Repeat', 'Tekrar yok': 'No repeat',
    'Plan sayısı': 'Number of plans', 'Yıllık tutar': 'Yearly amount', 'Ödeme günü': 'Payment day', 'Ödenen': 'Paid', 'Ödenen oran': 'Share paid', 'Taksit sayısı': 'Installments',
    'Otomatik ödeme': 'Auto-pay', 'Değişken tutar': 'Variable amount', 'Ödendiği son ay': 'Last paid month', 'Kalan taksitlerim': 'My remaining installments',
    'Ödemeler\'deki taksit sayısı belli planlardan hesaplanır; taksit ödedikçe azalır.': 'Calculated from plans with a fixed number of installments in Payments; decreases as you pay.',
    'Toplam ödenecek:': 'Total to pay:', 'Son ödeme günü': 'Due date', 'Diğer ödeme': 'Other payment', 'ödemenin son günü': 'payment due date', 'için son gün': 'due date',
    'ödeme daha ·': 'more payments ·', 'ödeme kaydedildi': 'payments recorded',

    // ---- ödeme türleri ve kategoriler
    'Maaş': 'Salary', 'Kira': 'Rent', 'Aidat': 'Dues', 'Site aidatı': 'Building dues', 'Elektrik': 'Electricity', 'Su': 'Water', 'Doğalgaz': 'Natural gas', 'İnternet': 'Internet',
    'Ev interneti': 'Home internet', 'Telefon': 'Phone', 'Kredi kartı': 'Credit card', 'Kredi kartı ekstresi': 'Credit card statement', 'Kredi': 'Loan', 'Kredi taksiti': 'Loan installment',
    'Konut kredisi': 'Mortgage', 'İhtiyaç kredisi': 'Personal loan', 'Sigorta': 'Insurance', 'Sigorta / kasko': 'Insurance', 'Kasko': 'Car insurance', 'Okul / kurs': 'School / course',
    'Abonelik': 'Subscription', 'Vergi': 'Tax', 'Vergi / harç': 'Tax / fees', 'Market': 'Groceries', 'Fatura': 'Bills', 'Yeme-içme': 'Food & drink', 'Ulaşım': 'Transport',
    'Sağlık': 'Health', 'Eğitim': 'Education', 'Giyim': 'Clothing', 'Eğlence': 'Entertainment', 'Diğer': 'Other', 'Diğer kategoriler': 'Other categories',
    'Ek gelir': 'Extra income', 'Kira geliri': 'Rental income', 'Yatırım': 'Investment', 'Prim / ikramiye': 'Bonus', 'Serbest iş': 'Freelance', 'Akaryakıt': 'Fuel', 'Eczane': 'Pharmacy',
    'Haftalık alışveriş': 'Weekly shopping', 'Araba tamiri için': 'For car repair', 'Ayşe Hanım': 'Ms. Ayşe', 'Ahmet': 'Ahmet',
    'Gelir kategorileri': 'Income categories', 'Gider kategorileri': 'Expense categories', 'Kategori eklendi': 'Category added', 'Kategori kaldırıldı': 'Category removed',
    'Kategori silinsin mi?': 'Delete category?', '” listeden kaldırılacak. Bu kategorideki eski kayıtlar değişmez.': '” will be removed from the list. Existing records in this category won’t change.',
    'Bu kategori zaten var.': 'This category already exists.', 'En az bir kategori kalmalı.': 'At least one category must remain.',

    // ---- kayıt formu
    'Kaydı düzenle': 'Edit record', 'Enter ile kaydet': 'Press Enter to save', 'Her ay tekrarlar': 'Repeats monthly',
    'Maaş, kira, abonelik gibi. Ödeme planı olarak eklenir; sonraki aylarda Ödemeler’de görünür.': 'Like salary, rent or subscriptions. Added as a payment plan; appears in Payments in the following months.',
    'Kayıt güncellendi': 'Record updated', 'Kayıt silindi': 'Record deleted', 'Kayıt silinsin mi?': 'Delete record?', 'Kaydedildi': 'Saved', 'Tutarı gir.': 'Enter the amount.',
    'Tutarı gir (ör. 1.250 ya da 1250,50).': 'Enter the amount (e.g. 1,250 or 1250.50).', 'Geçerli bir tarih seç.': 'Choose a valid date.', 'Tarih seç.': 'Choose a date.',
    'Duyduğum: “': 'I heard: “', '”. Kontrol edip kaydet.': '”. Check and save.', '. Kontrol edip kaydet.': '. Check and save.', 'Kontrol edip kaydet.': 'Check and save.',
    'Fişten okunan:': 'Read from receipt:', 'Fişten tutar okunamadı; bilgileri elle girebilirsin.': 'Couldn’t read an amount; you can enter the details manually.',
    'Fiş okunuyor…': 'Reading receipt…', 'Fiş okunamadı.': 'Couldn’t read the receipt.', 'Fotoğraf açılamadı.': 'Couldn’t open the photo.',
    'Fotoğrafta yazı bulunamadı. Fişi düz ve aydınlık çekip tekrar dene.': 'No text found in the photo. Take the receipt flat and well-lit and try again.',
    'Fiş okuma ilk kullanımda internet bağlantısı ister.': 'Receipt reading needs an internet connection the first time.',
    'Fiş okuma aracı yüklenemedi; internet bağlantını kontrol et.': 'Couldn’t load the receipt reader; check your internet connection.',
    'Bu kayıt': 'This record', 'Ödemeler listesinde “': 'In the Payments list “', '” görünür.': '” is shown.',

    // ---- kayıtlar
    'Not veya kategori ara': 'Search notes or categories', 'Kayıt bulunamadı': 'No records found', 'Filtreleri değiştirmeyi dene.': 'Try changing the filters.',
    'İlk gelir ya da giderini ekleyerek başla.': 'Start by adding your first income or expense.', 'Kayıt yok.': 'No records.',
    'İlk 600 kayıt gösteriliyor. Daha azı için ay ya da kategori seç.': 'Showing the first 600 records. Pick a month or category to narrow it down.',

    // ---- söyle / yaz
    'Söyle ya da yaz': 'Say or type', 'Gelir, gider, borç ya da hatırlatıcı. Kaydetmeden önce kontrol edersin.': 'Income, expense, debt or reminder. You check before saving.',
    'Ne oldu?': 'What happened?', 'ör. markete 450 lira harcadım': 'e.g. spent 450 on groceries', 'Mikrofona dokun ve konuş.': 'Tap the mic and speak.',
    'Bu tarayıcıda ses tanıma yok; yazarak ekleyebilirsin.': 'This browser has no speech recognition; you can type instead.',
    'Dinliyorum… bitince sus ya da mikrofona dokun.': 'Listening… stop talking or tap the mic when done.', 'Ses duyulmadı, tekrar dene ya da yaz.': 'Didn’t hear anything, try again or type.',
    'Ses duyulmadı, tekrar dene.': 'Didn’t hear anything, try again.', 'Ses tanınamadı.': 'Speech not recognized.', 'Ses tanınamadı:': 'Speech not recognized:',
    'Ses tanınamadı, yazarak da ekleyebilirsin.': 'Speech not recognized, you can also type.', 'Ses tanıma başlatılamadı, yazarak ekleyebilirsin.': 'Couldn’t start speech recognition, you can type instead.',
    'Bu cihazda ses tanıma kullanılamıyor.': 'Speech recognition isn’t available on this device.',
    'Mikrofon izni verilmedi. Telefon ayarlarından izin verebilirsin.': 'Microphone permission denied. You can allow it in your phone settings.',
    'Mikrofon izni verilmedi. Ayarlar → Safari → Mikrofon bölümünden izin verebilirsin.': 'Microphone permission denied. Allow it in Settings → Safari → Microphone.',
    'Söyle: “markete 450 lira harcadım”': 'Say: “spent 450 on groceries”', '“markete 450 lira harcadım”': '“spent 450 on groceries”', 'markete 450 lira harcadım': 'spent 450 on groceries',
    'maaş 68 bin geldi': 'salary 68000 received', 'dün benzine 1500 lira': 'yesterday 1500 on fuel', 'Ahmet\'e 2 bin lira borç verdim': 'lent Ahmet 2000',
    'her ayın 1\'inde sayaç okumayı hatırlat': 'remind me to read the meter on the 1st of every month', 'yarın saat 10\'da kiracıyı aramayı hatırlat': 'remind me to call the tenant tomorrow at 10',

    // ---- borçlar
    'Borç ekle': 'Add debt', 'Yeni borç': 'New debt', 'Borcu düzenle': 'Edit debt', 'Borcu ekle': 'Add debt', 'Borç verdim': 'I lent', 'Borç aldım': 'I borrowed',
    'Kime?': 'To whom?', 'Kime verdin?': 'Who did you lend to?', 'Kimden aldın?': 'Who did you borrow from?', 'ör. Ahmet': 'e.g. John', 'Vade (isteğe bağlı)': 'Due date (optional)', 'Vade': 'Due',
    'Gelir ve gider toplamlarına katılmaz.': 'Not included in income and expense totals.', 'Borç eklendi': 'Debt added', 'Borç güncellendi': 'Debt updated', 'Borç silindi': 'Debt deleted',
    'Borç silinsin mi?': 'Delete debt?', 'kaydı ve geri ödemeleri silinecek.': 'record and its repayments will be deleted.', 'Kişinin adını yaz.': 'Enter the person’s name.',
    'Geri ödeme ekle': 'Add repayment', 'Geri ödemeler': 'Repayments', 'Henüz geri ödeme yok.': 'No repayments yet.', ': geri ödeme': ': repayment', ': borç kapandı': ': debt settled',
    'Sana yapılan ödeme': 'Payment to you', 'Senin yaptığın ödeme': 'Payment you made', 'Alacak ve borç': 'Receivables and debts', 'Alacaklarım': 'Owed to me', 'Alacağın': 'Owed to you',
    'Bana borçlu olanlar': 'People who owe me', 'bana borçlu olanlar': 'people who owe me', 'benim ödeyeceklerim': 'what I owe', 'Borçlarım': 'My debts', 'Borç bakiyelerim': 'My debt balances',
    'Taksitli borçlarım': 'My installment debts', 'Toplam borcum': 'My total debt', 'Toplam borcun': 'Your total debt', 'Kapandı': 'Settled', 'Kapanan': 'Settled', 'Verildi': 'Given',
    'Vadesi geçti': 'Past due', 'Vadesi yaklaşıyor': 'Due soon', 'Vadesi gelen borçlar': 'Debts coming due', 'borcunun vadesi bugün': 'debt is due today', 'vade bugün': 'due today', 'borç': 'debt',
    'Henüz borç kaydı yok': 'No debts yet', 'Birine borç verdiğinde ya da birinden aldığında buraya ekle. Mikrofonla “Ahmet\'e 2 bin lira borç verdim” demen de yeterli.': 'When you lend to or borrow from someone, add it here. You can also just say “lent Ahmet 2000”.',

    // ---- hatırlatıcılar
    'Hatırlatıcı': 'Reminder', 'hatırlatıcı': 'reminders', 'Hatırlatma': 'Reminder', 'Hatırlatıcı ekle': 'Add reminder', 'Yeni hatırlatıcı': 'New reminder', 'Hatırlatıcıyı düzenle': 'Edit reminder',
    'Hatırlatıcı kur': 'Set reminder', 'Hatırlatıcı kuruldu:': 'Reminder set:', 'Hatırlatıcı güncellendi': 'Reminder updated', 'Hatırlatıcı silindi': 'Reminder deleted',
    'Hatırlatıcı silinsin mi?': 'Delete reminder?', 'Hatırlatıcı tamamlandı': 'Reminder done', 'Ne hatırlatılsın?': 'What should I remind you?', 'ör. Kiracıyı ara': 'e.g. Call the tenant',
    'Neyin hatırlatılacağını yaz.': 'Write what to be reminded of.', 'Bu zaman geçmiş. İleri bir tarih ya da saat seç.': 'This time has passed. Choose a later date or time.',
    'Bekleyen hatırlatıcı yok': 'No pending reminders', 'Tamamlananlar': 'Completed', 'Yeniden aç': 'Reopen', 'Tamamlandı işaretini kaldırır.': 'Removes the done mark.',
    'Zamanı gelince bildirim gelir.': 'You’ll get a notification when it’s time.', 'Zamanı gelince bildirim gönderilir.': 'A notification is sent when it’s time.',
    'Bildirimler mobil uygulamada gelir.': 'Notifications arrive in the mobile app.', 'Bildirimler mobil uygulamada gelir; burada liste olarak görünür.': 'Notifications arrive in the mobile app; here they appear as a list.',
    'Örneğin “her ayın 1\'inde sayaç oku” ya da “yarın saat 10\'da kiracıyı ara”. Mikrofonla da kurabilirsin.': 'For example “read the meter on the 1st of every month” or “call the tenant tomorrow at 10”. You can also set it by voice.',
    'Su ve elektrik sayacını oku': 'Read the water and power meters', 'Araç muayenesi randevusu al': 'Book the car inspection', 'Vade günü hatırlatma gelir.': 'You’ll be reminded on the due date.',

    // ---- ayarlar
    'Görünüm, kategoriler ve yedekleme.': 'Appearance, categories and backup.', 'Genel': 'General', 'Görünüm': 'Appearance', 'Para birimi': 'Currency', 'Tutarlar bu birimle gösterilir.': 'Amounts are shown in this currency.',
    'Türk lirası (₺)': 'Turkish lira (₺)', 'ABD doları ($)': 'US dollar ($)', 'Euro (€)': 'Euro (€)', 'İngiliz sterlini (£)': 'British pound (£)',
    'Tema': 'Theme', 'Sistem': 'System', 'Açık': 'On', 'Koyu': 'Dark', 'Kapalı': 'Off', 'Sade': 'Simple', 'Ayrıntılı': 'Detailed', 'Sistem, cihazının ayarını izler.': 'System follows your device setting.',
    'Sade: tek ana ekran, büyük düğmeler. Ayrıntılı: grafikler ve tüm sekmeler.': 'Simple: one main screen, big buttons. Detailed: charts and all tabs.',
    'Tüm tutarlar': 'All amounts', 'Maaş ve gelirler': 'Salary and income', 'Maaş ve gelirler gizlendi.': 'Salary and income hidden.', 'Tüm tutarlar gizlendi.': 'All amounts hidden.', 'Tutarlar görünüyor.': 'Amounts visible.',
    'Yanındakiler görmesin diye tutarlar **** olarak görünür. Üstteki göz düğmesiyle tek dokunuşta açıp kapatabilirsin.': 'Amounts show as **** so people nearby can’t see them. Toggle with the eye button at the top.',
    'Ödeme hatırlatmaları': 'Payment reminders', 'Bildirim saati': 'Notification time', 'Hatırlatmalar bu saatte gelir.': 'Reminders arrive at this time.', 'Yaklaşan ödeme uyarısı': 'Upcoming payment alert',
    'Son ödeme gününe bu kadar gün kala “Yaklaşıyor” olarak işaretlenir.': 'Marked as “Due soon” this many days before the due date.',
    'Son ödeme gününde ve yukarıdaki süre kadar önce bildirim gönderilir.': 'Notifications are sent on the due date and the time above before it.',
    'Bildirimler Android ve iOS uygulamasında çalışır.': 'Notifications work in the Android and iOS apps.',
    'Bildirim izni verilmedi. Telefon ayarlarından Moneta için bildirimlere izin ver.': 'Notification permission denied. Allow notifications for Moneta in your phone settings.',
    'Kategoriler, son 12 ay': 'Categories, last 12 months', 'Veriler': 'Data', 'Yedekleme': 'Backup', 'Yedeği indir (JSON)': 'Download backup (JSON)', 'Kayıtları CSV olarak indir (Excel)': 'Download records as CSV (Excel)',
    'Yedeği metin olarak göster / kopyala': 'Show / copy backup as text', 'Yedekten geri yükle / liste ekle': 'Restore backup / add list', 'Yedek (metin)': 'Backup (text)',
    'Kopyalayıp güvenli bir yerde sakla. Geri yüklemek için aşağıdaki alana yapıştırıp “Bu metinden geri yükle”ye bas.': 'Copy and keep it somewhere safe. To restore, paste it below and press “Restore from this text”.',
    'Bu metinden geri yükle': 'Restore from this text', 'Yedek panoya kopyalandı': 'Backup copied to clipboard', 'Metin seçildi; kopyalamak için Ctrl+C / Kopyala kullan.': 'Text selected; use Ctrl+C / Copy.',
    'Yedek geri yüklendi': 'Backup restored', 'Yedek geri yüklensin mi?': 'Restore backup?', 'Yedekte': 'The backup has', 'kayıt ve': 'records and',
    'ödeme planı var. Şu anki verilerin bununla değiştirilecek.': 'payment plans. Your current data will be replaced.', 'Geri yükle': 'Restore',
    'Dosya okunamadı: geçerli bir JSON yedeği değil.': 'Couldn’t read the file: not a valid JSON backup.', 'Bu dosya bir Moneta yedeği gibi görünmüyor.': 'This file doesn’t look like a Moneta backup.',
    'Dosyayı kaydet ya da gönder': 'Save or send the file', 'Dosya paylaşılamadı. Yedeği metin olarak kopyalayabilirsin.': 'Couldn’t share the file. You can copy the backup as text.',
    'İndirme başlatılamadı. Yedeği metin olarak kopyalayabilirsin.': 'Couldn’t start the download. You can copy the backup as text.',
    'Listedekiler eklensin mi?': 'Add these items?', 'Eklensin ve güncellensin mi?': 'Add and update?', 'Güncellensin mi?': 'Update?', 'Güncelle': 'Update',
    'Diğer kayıtların değişmez.': 'Your other records won’t change.', 'Bulunamadı:': 'Not found:', '. Adı farklı olabilir; elle düzenleyebilirsin.': '. The name may differ; you can edit it manually.',
    'Bu listedeki her şey zaten defterinde var ve güncel.': 'Everything in this list is already in your book and up to date.', 'kayıt güncellendi': 'records updated', 'eklendi': 'added', 'eklenecek.': 'will be added.',
    'Örnek veriler temizlenecek.': 'Sample data will be cleared.', 'Örnek verileri yükle': 'Load sample data', 'Örnekleri yükle': 'Load samples', 'Örnek veriler yüklensin mi?': 'Load sample data?',
    'Mevcut kayıtların ve planların örnek verilerle değiştirilecek. Önce yedek almanı öneririz.': 'Your current records and plans will be replaced with sample data. We recommend a backup first.',
    'Örnek veriler yüklendi': 'Sample data loaded', 'Örnek veriler yüklendi. Hazır olunca üstteki düğmeyle temizleyebilirsin.': 'Sample data loaded. Clear it with the button above when you’re ready.',
    'Örnek veriler temizlensin mi?': 'Clear sample data?', 'Tüm örnek kayıtlar ve planlar silinir; kendi verilerinle boş bir deftere başlarsın.': 'All sample records and plans will be deleted; you start a blank book with your own data.',
    'Temizle ve başla': 'Clear and start', 'Tüm verileri sil': 'Delete all data', 'Tüm veriler silinsin mi?': 'Delete all data?', 'Tüm veriler silindi': 'All data deleted',
    'Bütün kayıtlar, ödeme planları ve kategoriler silinir': 'All records, payment plans and categories will be deleted', '. Bu işlem geri alınamaz.': '. This can’t be undone.',
    '; hesabın açık olduğu için tüm cihazlarından ve buluttan da silinir': '; since you’re signed in, it’s also deleted from all your devices and the cloud', 'Hepsini sil': 'Delete all',
    'Kaydedilemedi: tarayıcı depolaması kapalı ya da dolu.': 'Couldn’t save: browser storage is disabled or full.', 'Kaydedilemedi: cihaz depolamasına yazılamadı.': 'Couldn’t save: unable to write to device storage.',
    'Verilerin yalnızca bu cihazda saklanır. Düzenli olarak yedek al ya da hesap oluşturup buluta eşitle.': 'Your data is stored only on this device. Back up regularly or create an account to sync to the cloud.',
    'Veriler cihazında kalır, hiçbir sunucuya gönderilmez.': 'Data stays on your device and is never sent to a server.', 'Kayıtların cihazında ve hesabına bağlı bulutta tutulur.': 'Your records are kept on your device and in the cloud linked to your account.',
    'Gizlilik politikası': 'Privacy policy', 'Destek': 'Support',

    // ---- hesap ve eşitleme
    'Hesap ve eşitleme': 'Account & sync', 'Hesap': 'Account', 'Giriş yap': 'Sign in', 'Hesap oluştur': 'Create account', 'Çıkış yap': 'Sign out', 'Şimdi eşitle': 'Sync now',
    'Kayıtların tüm cihazlarında aynı olsun.': 'Keep your records the same on all your devices.',
    'Giriş yaparsan kayıtların telefonunda, iPhone\'unda ve bilgisayarında aynı olur. Bu cihazdaki mevcut kayıtların hesabına aktarılır; internet yokken de çalışmaya devam eder.': 'Sign in to keep your records the same on your phone, tablet and computer. Records on this device are moved to your account; it keeps working offline.',
    'Bu cihazdaki mevcut kayıtların yeni hesabına aktarılır.': 'Records on this device are moved to your new account.', 'E-posta': 'Email', 'Şifre': 'Password', 'En az 6 karakter': 'At least 6 characters',
    'Kayıtların şifreli bağlantıyla gönderilir ve yalnızca senin hesabınla görülebilir.': 'Your records are sent over an encrypted connection and are visible only to your account.',
    'Zaten hesabın var mı?': 'Already have an account?', 'Hesabın yok mu?': 'No account?', 'Şifremi unuttum': 'Forgot password', 'Girişe dön': 'Back to sign in', 'Bağlantı gönder': 'Send link',
    'E-postana şifre yenileme bağlantısı göndereceğiz.': 'We’ll email you a password reset link.', 'Şifre yenileme bağlantısını gönderdik. Bağlantıyı açınca yeni şifreni belirleyebilirsin.': 'We sent a password reset link. Open it to set a new password.',
    'Yeni şifre': 'New password', 'Yeni şifre belirle': 'Set new password', 'Bundan sonra bu şifreyle giriş yapacaksın.': 'You’ll sign in with this password from now on.', 'Şifreyi kaydet': 'Save password', 'Şifren değiştirildi.': 'Your password was changed.',
    'adresine bir onay bağlantısı gönderdik. Bağlantıya tıkladıktan sonra buradan giriş yap. E-posta gelmezse gereksiz (spam) klasörüne bak.': '— we sent a confirmation link to this address. After clicking it, sign in here. If it doesn’t arrive, check your spam folder.',
    'Geçerli bir e-posta adresi yaz.': 'Enter a valid email address.', 'Şifre en az 6 karakter olmalı.': 'Password must be at least 6 characters.', 'E-posta ya da şifre hatalı.': 'Wrong email or password.',
    'E-posta adresin henüz onaylanmadı. Gelen kutundaki (gerekirse gereksiz klasöründeki) bağlantıya tıkla.': 'Your email isn’t confirmed yet. Click the link in your inbox (or spam folder).',
    'Bu e-postayla zaten bir hesap var; giriş yapabilirsin.': 'An account with this email already exists; you can sign in.', 'Bu şifre çok kolay tahmin edilebilir; daha güçlü bir şifre seç.': 'This password is too easy to guess; choose a stronger one.',
    'Çok fazla deneme yapıldı; birkaç dakika sonra tekrar dene.': 'Too many attempts; try again in a few minutes.', 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.': 'Couldn’t reach the server. Check your internet connection.',
    'Oturumun sona ermiş; çıkış yapıp yeniden giriş yap.': 'Your session expired; sign out and sign in again.', 'Bilinmeyen bir hata oluştu.': 'An unknown error occurred.', 'Bekle…': 'Wait…',
    'Hesabın bağlandı; kayıtların bu hesapla eşitlendi.': 'Account connected; your records are synced with it.', 'Giriş yapıldı. Eşitleme internet gelince yapılacak.': 'Signed in. Sync will run when you’re online.',
    'Eşitlendi.': 'Synced.', 'Eşitlenemedi:': 'Sync failed:', 'Eşitleniyor…': 'Syncing…', 'Eşitlenemedi; internet gelince yeniden denenecek.': 'Sync failed; will retry when online.',
    'Henüz eşitlenmedi.': 'Not synced yet.', 'Son eşitleme:': 'Last sync:', 'değişiklik bekliyor': 'changes pending', 'değişiklik bekliyor.': 'changes pending.',
    'Kayıtların hesabınla bulutta da saklanıyor. İstersen ayrıca bir yedek dosyası alabilirsin.': 'Your records are also stored in the cloud with your account. You can still download a backup file.',
    'Çıkış yapılsın mı?': 'Sign out?', 'Kayıtların bulutta kalır. Bu cihazdaki kopya silinir; yeniden giriş yapınca geri gelir.': 'Your records stay in the cloud. The copy on this device is removed; it comes back when you sign in again.',
    'Gönderilmemiş değişiklikler var': 'There are unsent changes', 'değişiklik internet olmadığı için buluta gönderilemedi. Şimdi çıkarsan bunlar kaybolur.': 'changes couldn’t be sent to the cloud because you’re offline. If you sign out now, they’ll be lost.',
    'Yine de çık': 'Sign out anyway', 'Çıkış yapıldı.': 'Signed out.', 'Hesabı sil': 'Delete account', 'Hesabı kalıcı olarak sil': 'Delete account permanently', 'Hesabın silinsin mi?': 'Delete your account?',
    'Hesabın ve buluttaki tüm kayıtların kalıcı olarak silinir; bu işlem geri alınamaz. Bu cihazdaki kopya silinmez.': 'Your account and all your cloud records will be permanently deleted; this can’t be undone. The copy on this device stays.',
    'Hesabın ve buluttaki kayıtların silindi.': 'Your account and cloud records were deleted.', 'Hesap silinemedi:': 'Couldn’t delete account:',
    'Bulut eşitleme bu sürümde henüz açılmadı. Kayıtların yalnızca bu cihazda tutuluyor.': 'Cloud sync isn’t enabled in this version yet. Your records are kept only on this device.',
  };

  // Ay ve gün adları (uygulama kodundaki dizilere uygulanır)
  const CAL = {
    en: {
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      monS: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      wdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    },
  };

  // Sayı ya da ad içeren kalıplar (tüm metne uygulanır)
  const PAT = {
    en: [
      [/^(.+) kategorisini sil$/, 'Delete category $1'],
      [/\b1 days\b/g, '1 day'], [/\b1 payments\b/g, '1 payment'], [/\b1 installments\b/g, '1 installment'], [/\b1 records\b/g, '1 record'],
      [/(\d+) ödemenin son günü/g, '$1 payments due'],
      [/(\d+) ödeme\b/g, (m, n) => `${n} payment${n === '1' ? '' : 's'}`],
      [/(\d+) borç\b/g, (m, n) => `${n} debt${n === '1' ? '' : 's'}`],
      [/(\d+) kayıt\b/g, (m, n) => `${n} record${n === '1' ? '' : 's'}`],
      [/(\d+) plan\b/g, (m, n) => `${n} plan${n === '1' ? '' : 's'}`],
      [/(\d+) gün\b/g, (m, n) => `${n} day${n === '1' ? '' : 's'}`],
      [/(\d+) ay\b/g, (m, n) => `${n} month${n === '1' ? '' : 's'}`],
    ],
  };
  // Metin içinde de çevrilebilecek kısa kelimeler (kategori/tür adları)
  const SHORT = { en: ['Maaş', 'Kira', 'Aidat', 'Gelir', 'Gider', 'Kredi', 'Diğer', 'Market', 'Fatura', 'Su', 'dün', 'bugün', 'yarın', 'Bugün', 'Dün', 'Yarın', 'borç', 'ör.', 'vade', 'toplam', 'Kasko', 'Vergi', 'Giyim', 'Sağlık', 'Ulaşım', 'Eğitim', 'Eğlence', 'Sigorta', 'Telefon', 'İnternet', 'Elektrik', 'Doğalgaz', 'Abonelik'] };

  const DICT = { en: EN };
  const D = DICT[lang] || null;
  // Metin içinde aranacak ifadeler: tek kelimelik kısa ifadeler (Su, Ay, Not…) yalnızca tam eşleşmede çevrilir
  const SH = new Set(SHORT[lang] || []);
  const PHRASES = D ? Object.keys(D).filter(k => k.length >= 6 || / /.test(k.trim()) || SH.has(k)).sort((a, b) => b.length - a.length) : [];
  const PATS = PAT[lang] || [];
  const L = '\\p{L}\\p{N}';
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const PH_RE = PHRASES.length ? new RegExp(`(?<![${L}])(?:${PHRASES.map(esc).join('|')})(?![${L}])`, 'gu') : null;

  function t(str) {
    if (!D || str == null) return str;
    const s = String(str);
    const core = s.trim();
    if (!core) return s;
    if (Object.prototype.hasOwnProperty.call(D, core)) return s.replace(core, D[core]);
    let o = PH_RE ? s.replace(PH_RE, m => D[m]) : s;
    for (const [re, r] of PATS) o = o.replace(re, r);
    return o;
  }

  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CODE']);
  function translateNode(n) {
    if (!D || !n) return;
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (p && (SKIP.has(p.nodeName) || p.closest?.('[data-noi18n]'))) return;
      const v = n.nodeValue, nv = t(v);
      if (nv !== v) n.nodeValue = nv;
      return;
    }
    if (n.nodeType !== 1 || SKIP.has(n.nodeName) && n.nodeName !== 'INPUT' && n.nodeName !== 'TEXTAREA') return;
    if (n.closest && n.closest('[data-noi18n]')) return;
    for (const a of ATTRS) {
      const v = n.getAttribute(a);
      if (v) { const nv = t(v); if (nv !== v) n.setAttribute(a, nv); }
    }
    if (SKIP.has(n.nodeName)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) translateNode(c);
  }
  let busy = false;
  function start() {
    if (!D) return;
    translateNode(document.documentElement);
    new MutationObserver(ms => {
      if (busy) return;
      busy = true;
      try {
        for (const m of ms) {
          if (m.type === 'childList') m.addedNodes.forEach(translateNode);
          else if (m.type === 'characterData') translateNode(m.target);
          else if (m.type === 'attributes') translateNode(m.target);
        }
      } finally { busy = false; }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // İngilizce sesli/yazılı komutları Türkçe ayrıştırıcının anladığı kelimelere çevirir
  const CMD_EN = [
    [/\bremind(?: me)?(?: to)?\b/gi, 'hatırlat'], [/\bdon'?t forget\b/gi, 'unutma'],
    [/\bpaid (?:me )?back\b|\brepaid\b|\bpaid off\b/gi, 'geri ödedi'], [/\bI lent\b|\blent\b|\bloaned\b/gi, 'borç verdim'], [/\bI borrowed\b|\bborrowed\b/gi, 'borç aldım'],
    [/\bsalary\b|\bpaycheck\b/gi, 'maaş'], [/\breceived\b|\bearned\b|\bgot paid\b|\bincome\b|\bcame in\b/gi, 'geldi'],
    [/\bspent\b|\bpaid\b|\bbought\b|\bexpense\b/gi, 'harcadım'],
    [/\bgroceries\b|\bgrocery\b|\bsupermarket\b|\bmarket\b/gi, 'market'], [/\bfuel\b|\bgas station\b|\bpetrol\b|\bgasoline\b/gi, 'benzin'],
    [/\brent\b/gi, 'kira'], [/\belectricity\b|\bpower bill\b/gi, 'elektrik'], [/\bwater bill\b/gi, 'su faturası'], [/\bnatural gas\b/gi, 'doğalgaz'],
    [/\bphone bill\b/gi, 'telefon faturası'], [/\binternet\b/gi, 'internet'], [/\bbills?\b/gi, 'fatura'], [/\bcredit card\b/gi, 'kredi kartı'],
    [/\brestaurant\b|\blunch\b|\bdinner\b|\bcoffee\b|\bfood\b/gi, 'yemek'], [/\btaxi\b|\bbus\b|\btransport\b/gi, 'taksi'], [/\bpharmacy\b|\bdoctor\b|\bmedicine\b/gi, 'eczane'],
    [/\bclothes\b|\bclothing\b|\bshoes\b/gi, 'giyim'], [/\bgroceries\b|\bgrocery\b|\bsupermarket\b|\bshopping\b/gi, 'market alışverişi'], [/\bbonus\b/gi, 'prim'],
    [/\btoday\b/gi, 'bugün'], [/\btomorrow\b/gi, 'yarın'], [/\byesterday\b/gi, 'dün'], [/\bevery day\b|\bdaily\b/gi, 'her gün'], [/\bevery week\b|\bweekly\b/gi, 'her hafta'],
    [/\bevery month\b|\bmonthly\b/gi, 'her ay'], [/\bevery year\b|\byearly\b/gi, 'her yıl'],
    [/\bon the (\d{1,2})(?:st|nd|rd|th)?(?: of every month)?\b/gi, 'her ayın $1\'inde'], [/\bat (\d{1,2})(?::(\d{2}))?\s*(?:am)?\b/gi, (m, h, mi) => `saat ${h}${mi ? ':' + mi : ''}`],
    [/\b(\d{1,2})(?::(\d{2}))?\s*pm\b/gi, (m, h, mi) => `saat ${(+h % 12) + 12}${mi ? ':' + mi : ''}`],
    [/\b(\d+(?:[.,]\d+)?)\s*k\b/gi, '$1 bin'], [/\bthousand\b/gi, 'bin'], [/\bmillion\b/gi, 'milyon'], [/\b(?:dollars?|bucks|euros?|pounds?|liras?|tl)\b/gi, 'lira'],
    [/\bto\b|\bon\b|\bfor\b|\bfrom\b|\bthe\b|\bme\b|\bmy\b|\bI\b/gi, ' '],
  ];
  function cmdToTr(s) { if (lang === 'tr') return s; let o = String(s || ''); for (const [re, r] of CMD_EN) o = o.replace(re, r); return o.replace(/\s+/g, ' ').trim(); }

  function setLang(l) { if (!LANGS[l] || l === lang) return; try { localStorage.setItem(KEY, l); } catch { /* yoksay */ } location.reload(); }

  document.documentElement.lang = lang;
  start();
  window.I18N = {
    lang, langs: LANGS, t, setLang, cmdToTr,
    locale: lang === 'tr' ? 'tr-TR' : 'en-US',
    speech: lang === 'tr' ? 'tr-TR' : 'en-US',
    cal: CAL[lang] || null,
  };
})();
