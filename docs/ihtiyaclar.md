# İhtiyaç listesi

Projenin ihtiyaçları: Hafta 1'de üzerinde anlaşılan 8 ihtiyaç, Hafta 2 görüşmelerinden ve Hafta 4 veli
testlerinden gelenler. Durumlar, kodun 25 Aralık 2026 tarihindeki hâline göre yazıldı.

- **Kaynak:** Hafta 1 (ekip kararı), Hafta 2 (görüşmeler), Hafta 4 (veli testleri)
- **Durum:** Yapıldı (çalışıyor ve testi var) · Kısmen (bir bölümü var) · Planlandı (henüz kod yok)

| # | İhtiyaç | Kaynak | Durum |
|---|---------|--------|-------|
| 1 | Öğrenci hesabını veli açar | Hafta 1 | Yapıldı |
| 2 | Gönüllülerin öğrenci belgesi kontrol edilir | Hafta 1 | Kısmen |
| 3 | Her rol yalnızca kendi verisini görür | Hafta 1 | Yapıldı |
| 4 | Kaçırılan haftalardan küçük günlük hedefler çıkar | Hafta 1 | Yapıldı |
| 5 | Kötü günlerde 5 dakikalık seçenek | Hafta 1 | Yapıldı |
| 6 | Fotoğrafla soru gönderilir, adım adım cevap gelir | Hafta 1 | Kısmen |
| 7 | Haftada bir 30–40 dakikalık Meet/Zoom dersi | Hafta 1 | Kısmen |
| 8 | Mesajlarda telefon numarası ve sosyal medya hesabı paylaşılmaz; okunaklı ve erişilebilir ekranlar | Hafta 1 | Kısmen |
| 9 | İyi günlerde günlük hedefler yaklaşık 1 saat sürer | Hafta 2 | Yapıldı |
| 10 | İlk derse veli de katılır | Hafta 2 | Kısmen |
| 11 | Veli, gönüllü ile öğrenci arasındaki mesajları görür | Hafta 2 | Planlandı |
| 12 | Ekranlar önce telefon için tasarlanır | Hafta 2 | Yapıldı |
| 13 | Gönüllü önce öğrencinin temel bilgisini yoklar | Hafta 2 | Kısmen |
| 14 | Meet/Zoom derslerinin nasıl yapıldığı anlatılır | Hafta 4 | Yapıldı |
| 15 | Velinin derse nasıl katılacağı anlatılır | Hafta 4 | Yapıldı |
| 16 | Gönüllülerin nasıl kontrol edildiği anlatılır | Hafta 4 | Yapıldı |
| 17 | Kullanıcı adı ve şifre için daha açık yardım metni | Hafta 4 | Yapıldı |
| 18 | Çocuk cevap aldığında veliye bildirim gider | Hafta 4 | Planlandı |

## Notlar

1. Çocuk hesabını yalnızca veli açabilir: `/veli/cocuk-ekle` sayfası ve `create_child_account` migration'ı
   (`supabase/tests/database/05_cocuk_hesabi.sql`). Öğrenci `/giris/ogrenci` sayfasından kullanıcı adıyla giriş yapar.
2. Veritabanı hazır: gönüllü kaydolunca hesabı `beklemede` durumunda açılır, `tutors.student_id_verified` istemciden
   değiştirilemez. Kayıt formunun doğrulama kuralları da yazıldı (`web/src/lib/volunteer.ts`: yalnızca `.edu.tr`
   adresi kabul edilir). Eksik olanlar: gönüllü kayıt sayfası, belgenin yüklenmesi ve ekibin belgeyi inceleyip hesabı
   onaylayacağı ekran.
3. RLS, bugün var olan tüm tablolarda açık ve testleri var (`supabase/tests/database/`): profiller, onaylar, sorular ve
   cevaplar, gönüllü atamaları, telafi planı ve dersler. Mesaj tablosu eklenince ona da aynı kurallar yazılmalı.
4. Öğrenci `/ogrenci/plan` sayfasında kaçırdığı üniteleri seçer; planı yalnızca bu ünitelerden oluşur ve bitirdiklerini
   işaretler (`topic_progress`, test `11_telafi_plani.sql`). `/ogrenci/bugun` sayfası plandaki ilk bitmemiş üniteden günün
   hedefini çıkarır (`web/src/lib/daily-goal.ts`). Plan tarihlere ya da haftalara değil, ünitelere göredir. Hedefin
   adımları her ünitede aynıdır ve yapılıp yapılmadıkları kaydedilmez.
5. `/ogrenci/bugun` sayfasında "Bugün nasıl hissediyorsun?" sorusuna "Bugün yorgunum" diyen öğrenci, EBA bağlantısıyla
   tek bir 5 dakikalık tekrar adımı görür. Cevap kaydedilmez ve sunucuya gönderilmez
   (`web/src/features/daily-goal/DailyGoalSection.tsx`).
6. Öğrenci `/ogrenci/sorular` sayfasından fotoğrafla soru gönderir ve sorularını, durumlarını ve cevapları görür.
   Atanmış gönüllü `/gonullu/sorular` sayfasında soruları görür ve adım adım cevap yazar (panodan açılır); cevap
   eklenince soru "Cevaplandı" olur. Veli `/veli/sorular` sayfasında çocuklarının sorularını ve cevaplarını okur.
   Veritabanı: `tutor_assignments`, `questions`, `answers` tabloları ve gizli `soru-fotograflari` kovası
   (`20261213000000_questions.sql`, testleri `09_sorular.sql` ve `10_cevap_gonullu_silinince.sql`). Eksik olanlar:
   atamaları yapacak yönetici ekranı (şimdilik yalnızca seed'de bir atama var), gönüllünün sorunun hangi öğrenciden
   geldiğini görmesi (rumuz soru sayfasında gösterilmiyor) ve cevap gelince bildirim (bkz. 18).
7. Gönüllü `/gonullu/dersler` sayfasında Google Meet ya da Zoom bağlantısıyla ders planlar (varsayılan süre 40 dakika) ve
   dersin yapılıp yapılmadığını işaretler. Öğrenci yaklaşan derslerini `/ogrenci/bugun`, veli `/veli/dersler` sayfasında
   görür (`sessions`, test `12_dersler.sql`). Eksik olanlar: atama ekranı (bkz. 6) ve haftalık tekrar. Her ders tek tek
   eklenir; süre 15–90 dakika olabilir ve haftada bir ders yapılması denetlenmez.
8. Mesajlar: mesajlaşma henüz yok, bu yüzden mesaj filtresi de yok. Benzer bir kural yalnızca ad alanları için yazıldı:
   gönüllünün adında rakam ve `@` kullanılamaz (`web/src/lib/volunteer.ts`). Ancak gönüllü kayıt sayfası henüz
   olmadığı için bu kural uygulamada çalışmıyor. Gönüllüler için kural
   [gönüllü rehberinin 6. bölümünde](gonullu-rehberi.md#6-child-safety-and-communication-rules) yazıyor: telefon
   numarası, sosyal medya hesabı ve kişisel iletişim bilgisi paylaşılmaz. Soru notları ve gönüllü cevapları da
   serbest metindir ve bugün denetlenmiyor. Filtre henüz yazılmadı; yazılınca bunlara da uygulanmalı
   ([kişisel veriler belgesi](kvkk-veri.md), "Serbest metin riski").
   Ekranlar: tasarım belirteçlerinin kontrastı, 320 px genişlik, %200–%400 yazı boyutu, klavyeyle gezinme ve 4 tema e2e
   testlerle denetleniyor. axe (WCAG A/AA) testleri yalnızca giriş öncesi sayfalarda çalışıyor (ana sayfa, giriş,
   veli kaydı, 404, gizlilik, çerezler). Giriş yaptıktan sonra açılan sayfalar (veli paneli, çocuk ekleme, dersler,
   öğrencinin Bugün ve Plan sayfaları) axe testlerine henüz eklenmedi.
9. `/ogrenci/bugun` sayfasında "İyiyim" diyen öğrenci yaklaşık 1 saatlik, 3 küçük adımlı bir hedef görür: konuyu EBA'da
   izle, birkaç soru çöz, takıldığın sorunun fotoğrafını gönder. Süreler öneridir; ölçülmez.
10. "İlk derse velinin katılması gerekir" bilgisi `/veli/dersler` sayfasında yazıyor. Gönüllü rehberi de aynı şeyi
    söylüyor ([1. bölüm](gonullu-rehberi.md#1-before-starting-the-first-session),
    [4. bölüm](gonullu-rehberi.md#4-online-sessions-google-meet--zoom)). Uygulama bunu zorunlu tutmuyor: velinin
    ilk derse katılıp katılmadığı sorulmuyor ve kaydedilmiyor.
11. Mesajlaşma henüz yok. Açılış sayfası velinin soruları ve cevapları görebileceğini söylüyor; bu artık doğru:
    veli `/veli/sorular` sayfasında çocuklarının sorularını ve gönüllü cevaplarını okur (bkz. 6).
12. Playwright testleri Pixel 7 ve iPhone 15 üzerinde de çalışıyor. Düzen telefona göre yazıldı, geniş ekranlar
    için container query ile genişliyor.
13. [Gönüllü rehberinin](gonullu-rehberi.md) 1. bölümünde yazıyor ("Before Starting the First Session": konuyu
    anlatmadan önce öğrencinin seviyesini öğren, neyi bildiğini ve nerede zorlandığını sor). Uygulama bunu henüz
    istemiyor ya da denetlemiyor.
14. Açılış sayfasında ("Nasıl çalışır" bölümü) ve `/veli/dersler` sayfasında gösteriliyor; testi var.
15. `/veli/dersler` sayfasında gösteriliyor; testi var.
16. Açılış sayfasında, "Güvenli ve ücretsiz" bölümündeki "Gönüllüler nasıl seçilir?" kartında gösteriliyor; testi var.
17. Çocuk ekleme formunda kullanıcı adı ve şifre yardım metinleri ile "Çocuk nasıl giriş yapar?" açıklaması,
    öğrenci giriş sayfasında "Nasıl giriş yaparım?" kutusu var; testi var.
18. Cevaplar yapıldı (bkz. 6), bildirim yok: veli cevabı ancak `/veli/sorular` sayfasını açınca görür.
