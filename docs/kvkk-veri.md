# Kişisel veriler: ne saklıyoruz, kim görüyor, nasıl silinir

## Summary (English)

- **What we store.** Parents: name, email, hashed password. Children: a nickname (not a real name; the database
  only accepts letters), a username, grade 8, a hashed password and the link to their parent. Children have no
  email address: the system uses a made-up `<username>@ogrenci.ornek.test` address that cannot receive mail.
  Volunteers: name, email, hashed password, university, and a "student ID verified" flag. Parents' consents
  (privacy notice, terms of use, and explicit consent for each child) are recorded with the text version and time. We store no health data,
  no date of birth, no school, no phone number, no address and no national ID number. **Photo questions:** a
  child can send a photo of a maths question with an optional note (max 500 characters). The browser re-encodes
  the photo before upload (JPEG, longest side at most 1600 px), which removes all metadata, including GPS location;
  the original file and its name never reach the server, and the photo is stored under a random file name. We also
  store the question's status, the volunteers' answers, and which volunteer works with which child. **Catch-up plan and
  lessons:** which units a child missed and when they finished them, and each lesson's time, length, Google Meet or
  Zoom link and whether it took place. There is no messages table yet.
- **Who sees what (enforced by row-level security).** Each user sees only their own profile. An active parent also
  sees their own children's nickname, username and grade. A child's questions, photos, notes and answers are
  visible only to the child, their parent and an active volunteer assigned to that child; nobody else using the app
  can see them (parents on `/veli/sorular`, read-only; volunteers on `/gonullu/sorular`, where they write answers).
  Assigned active volunteers also see the child's profile row (nickname, account status), but not the username or the
  parent. The catch-up plan is visible to the child and the parent only; lessons to the child, the parent and the
  volunteer who planned them. The note and the answers are free
  text that nothing checks yet for phone numbers or social media accounts (planned with the message filter, need #8,
  Week 6). Photos sit in a
  private storage bucket and are shown only through signed links that expire after 120 seconds. Parents see their own consent records. Suspended or pending accounts see
  only their own profile (and a parent's own consent records). Clients can
  write only the rows listed in section 2, and cannot change role, status or the verification flag.
- **Where.** The Supabase project (database, login and photo storage) is in eu-central-1 (Central EU,
  Frankfurt), confirmed in the Supabase dashboard on 11 December 2026. The web app's server functions also run in
  Frankfurt (`fra1`, set in `web/vercel.json`). Storing data in Germany is a cross-border transfer under KVKK and
  needs legal review before the app goes live.
- **Deletion.** On `/veli/panel` an active parent can delete one child's account, or their own account together with
  all their children's accounts, after typing SİL. The app first deletes every file in the child's photo folder
  (including photos not linked to a question); if that fails, no account is deleted. Then a database function deletes
  the login, and the database removes everything linked to it: profile, consents, questions, answers, catch-up plan,
  lessons and volunteer assignments. It is immediate and cannot be undone. Volunteers cannot delete their own account
  yet; an administrator can do it in the Supabase dashboard. Deleting a volunteer deletes the lessons they planned but
  keeps their answers, shown as "Gönüllü (artık aktif değil)". Database backups and Supabase logs are not
  covered, and their retention is not set. **Caution:** an administrator who deletes a user in the dashboard skips
  the photo step, and deleting a parent there leaves the children's logins behind.
- **Fixed:** the nickname rule is now enforced by the database on every write to a student's profile, not only
  when the account is created. Parents' consents are now saved (`consents` table); the database refuses a parent
  sign-up or a child account without them.
- **Missing before going live:** account deletion for volunteers, a way
  to withdraw consent without deleting the account, legal review of the privacy, cookie, terms and
  consent texts (they describe what the site does, but are still a draft), retention periods, a way for people to request a copy of their data, a legal basis for the transfer
  abroad, a plan for storing volunteers' student ID documents, and cleaning up unlinked photos: if saving a question
  fails after its photo was uploaded, the photo stays in storage with no question until the account is deleted.

---

Bu belge, kodun 25 Aralık 2026 tarihindeki hâlini anlatır. Kaynaklar: `supabase/migrations/` içindeki
migration'lar, `web/src/app/kayit/veli/actions.ts`, `web/src/app/{ogrenci,gonullu,veli}/sorular/`, `web/src/lib/photo-reencode.ts`,
`web/src/features/account-deletion/` ve `web/vercel.json`. Bu bir hukuk metni değildir. Velilere
gösterilen metin `/gizlilik` ve `/cerezler` sayfalarındadır (`web/src/strings/tr.ts`, `legalPages`); bu belge değişince
o metinler de güncellenmelidir.

## 1. Ne saklıyoruz

### Veli

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Ad | `profiles.display_name` | Kayıtta yazılır, zorunludur |
| E-posta adresi | `auth.users` (Supabase Auth) | Giriş ve hesap doğrulama için |
| Şifre | `auth.users` | Yalnızca özeti (hash) saklanır, şifrenin kendisi saklanmaz |
| Rol, durum, kayıt tarihi | `profiles.role`, `status`, `created_at` | Rol `veli`, hesap `aktif` olarak açılır |
| Onaylar | `consents` | Her onay bir satır: türü (`aydinlatma`, `kullanim_kosullari`, `acik_riza`), açık rızada hangi çocuk için olduğu, metnin sürümü (`text_version`) ve zamanı (`accepted_at`). Kayıtta iki satır, her çocuk hesabında bir açık rıza satırı yazılır |

### Öğrenci (çocuk)

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Rumuz | `profiles.display_name` | Gerçek ad istenmez. Veritabanı yalnızca harf, boşluk, kesme işareti ve tire kabul eder, en çok 30 karakter; rakam, `@` ve bağlantı yazılamaz. Kural hem hesap açılırken hem de sonraki her değişiklikte denetlenir |
| Kullanıcı adı | `students.username` | Veli seçer (ör. `elif8`); 3–30 karakter, küçük harf, rakam, `.`, `_`, `-` |
| Sınıf | `students.grade` | Her zaman 8 |
| Velisi | `students.parent_id` | Velinin hesap numarası (UUID) |
| Şifre | `auth.users` | Veli belirler; yalnızca özeti (hash) saklanır |
| Giriş adresi | `auth.users.email` | Gerçek e-posta değildir: sistem `<kullanıcı adı>@ogrenci.ornek.test` adresini kendisi üretir. Bu adrese posta gitmez |

Çocuğun hesabını yalnızca aktif bir veli açabilir (`create_child_account`). Bir veli en çok 5 çocuk hesabı açabilir.
Çocuk kendi başına kayıt olamaz; veritabanı bunu reddeder.

### Gönüllü

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Ad | `profiles.display_name` | |
| E-posta adresi, şifre özeti | `auth.users` | |
| Üniversite | `tutors.university` | |
| Öğrenci belgesi doğrulandı mı | `tutors.student_id_verified` | Yalnızca evet/hayır. Belgenin kendisi saklanmaz; belge yükleme henüz yok |
| Durum | `profiles.status` | Kayıt olunca `beklemede` |

Gönüllü kayıt sayfası henüz yok. Şimdilik `tutors` tablosunda yalnızca test verisi (`supabase/seed.sql`) var.

### Fotoğraflı sorular

Öğrenci, takıldığı matematik sorusunun fotoğrafını `/ogrenci/sorular` sayfasından gönderir.

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Sorunun fotoğrafı | Storage, gizli `soru-fotograflari` kovası | Yüklemeden önce tarayıcıda yeniden kodlanır: en uzun kenarı en çok 1600 px olan bir JPEG (kalite 0,85). Fotoğrafın içindeki bilgilerin (EXIF) hepsi, konum (GPS), cihaz ve çekim tarihi dahil, bu sırada silinir (`web/src/lib/photo-reencode.ts`). Sunucuya özgün dosya gitmez; tarayıcı fotoğrafı açamazsa hiçbir şey gönderilmez. Sunucu ayrıca dosyanın gerçekten JPEG, PNG ya da WebP olduğunu (ilk baytlarından) ve en çok 3,5 MB olduğunu denetler |
| Dosya yolu | `questions.photo_path` | `<öğrenci kimliği>/<rastgele ad>.jpg`. Özgün dosya adı (ör. `Elif okul.jpg`) saklanmaz |
| Not | `questions.note` | İsteğe bağlı, en çok 500 karakter. Öğrencinin kendi yazdığı serbest metindir; içinde kişisel bilgi olup olmadığı denetlenmez (aşağıdaki not) |
| Durum, gönderilme zamanı | `questions.status`, `created_at` | `bekliyor` ya da `cevaplandi`. Durumu yalnızca veritabanı değiştirir (cevap eklenince) |
| Cevap | `answers.body`, `tutor_id`, `created_at` | Gönüllünün `/gonullu/sorular` sayfasında yazdığı cevap (en çok 5000 karakter) ve hangi gönüllünün yazdığı. Gönüllünün hesabı silinince `tutor_id` boş olur, cevap kalır |
| Gönüllü ataması | `tutor_assignments` | Hangi gönüllünün hangi öğrenciyle çalıştığı. Yalnızca sunucu tarafında (Supabase paneli ya da gizli anahtarla) yazılır; uygulamada atama ekranı henüz yok |

Formda, fotoğraf alanının üstünde "Fotoğrafta yüzün, adın veya okul bilgin görünmesin." uyarısı var. Fotoğrafın
içeriği (ör. defterde yazan bir ad) otomatik denetlenmez.

**Serbest metin riski:** öğrencinin notu ve gönüllünün cevabı serbest metindir. Bugün içlerinde telefon numarası,
sosyal medya hesabı ya da başka iletişim bilgisi olup olmadığını hiçbir şey denetlemiyor. Bu denetim, mesaj
filtresiyle birlikte Hafta 6'da yapılacak: [ihtiyaç listesi, 8. ihtiyaç](ihtiyaclar.md) (mesajlarda telefon
numarası ve sosyal medya hesabı paylaşılmaz). Filtre yalnızca mesajlara değil, soru notlarına ve cevaplara da
uygulanmalı.

### Telafi planı ve dersler

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Kaçırılan üniteler, bitirme zamanı | `topic_progress` | Öğrenci kendisi işaretler. Veli panelinde yalnızca yüzde gösterilir |
| Ders zamanı, süresi, bağlantısı, durumu | `sessions` | Gönüllü ekler. Görüşme Google Meet ya da Zoom'da yapılır; görüntü ve ses bizde saklanmaz, yalnızca dersin yapılıp yapılmadığı tutulur |

### Bilerek saklamadıklarımız

- Çocuğun gerçek adı ve soyadı (rumuz yeterli)
- Sağlık bilgisi, engellilik bilgisi (hiçbir tabloda böyle bir alan yok)
- Bugün sayfasındaki "Bugün nasıl hissediyorsun?" sorusunun cevabı: sunucuya gönderilmez, adrese, çereze ya da
  localStorage'a yazılmaz; hangi hedefin görüneceğini tarayıcıda yalnızca CSS seçer
  (`web/src/features/daily-goal/DailyGoalSection.tsx`)
- Doğum tarihi, okul, adres, telefon numarası, T.C. kimlik numarası
- Ses kaydı
- Soru fotoğrafının özgün dosyası, özgün dosya adı ve içindeki bilgiler (EXIF, konum dahil)
- Çocuğun e-posta adresi

Mesaj tablosu **henüz yok**. Eklendiğinde bu belge de güncellenmeli.

### Tarayıcıda ve sunucu loglarında

- **Çerezler:** oturum çerezleri (Supabase oturumu) ve "Bu cihazda oturumum açık kalsın" tercihi. Kutu
  işaretlenirse oturum 30 gün açık kalır; işaretlenmezse tarayıcı kapanınca biter. Veli kaydında ayrıca e-posta
  doğrulaması için geçici bir çerez (`...-code-verifier`) yazılır.
- **localStorage:** yalnızca çerez notunun kapatıldığı bilgisi (`ek-cerez-bilgi`). Görünüm tercihi (`ek-gorunum`) için
  kod hazır ama ayar ekranı henüz yok; bu yüzden bugün yazılmıyor. Ekran eklenince `/cerezler` de güncellenmeli.
- Reklam, analiz ya da izleme aracı yok.
- Web uygulamasının kendi logları kişisel veri içermez. CSP raporlarındaki adresler kısaltılarak loglanır
  (`web/src/lib/csp-report.ts`).
- Supabase Auth, kendi tablolarında ve loglarında teknik kayıtlar tutar (ör. son giriş zamanı, oturumların IP adresi
  ve tarayıcı bilgisi). Bunların ne kadar süre saklanacağını henüz biz ayarlamadık.

## 2. Kim neyi görür

Kurallar veritabanında, satır düzeyinde güvenlik (RLS) ile uygulanır. Web uygulamasında bir hata olsa bile
veritabanı başka birinin satırını vermez. Kurallar `supabase/tests/database/` altındaki testlerle denetlenir.

| Kim | Ne görür | Ne değiştirebilir |
|-----|----------|-------------------|
| Veli | Kendi profili; aktifse kendi çocuklarının rumuzu, kullanıcı adı, sınıfı ve hesap durumu, soruları, fotoğrafları, notları ve cevapları (`/veli/sorular`, yalnızca okunur); telafi planları ve dersleri; kendi onay kayıtları | Kendi adı (aktifse). Çocuğunun hesabını ya da kendi hesabını siler (bölüm 4). Onay kayıtlarını değiştiremez ve silemez. Çocuğu adına soru gönderemez |
| Öğrenci (aktif) | Kendi profili ve kendi öğrenci kaydı (velisinin hesap numarası dahil; velinin adı ya da e-postası dahil değil); kendi soruları, fotoğrafları ve gelen cevaplar; kendi telafi planı ve dersleri | Kendi telafi planı. Kendi rumuzu (rumuz kuralına uyması şartıyla). Yalnızca kendi adına soru gönderir ve yalnızca kendi klasörüne fotoğraf yükler |
| Gönüllü (aktif) | Kendi profili ve üniversite kaydı; kendi atamaları; kendisine atanmış öğrencilerin soruları, fotoğrafları, notları ve cevapları; bu öğrencilerin rumuzu ve kendi planladığı dersler | Kendi adı ve üniversitesi. Atandığı öğrenciye ders ekler ve dersin durumunu işaretler. Yalnızca kendisine atanmış öğrencinin sorusuna, kendi adına cevap yazar (`/gonullu/sorular`). Cevabı sonradan değiştiremez ve silemez |
| Beklemedeki ya da askıya alınmış hesap | Yalnızca kendi profili (gönüllü ise kendi üniversite kaydı, veli ise kendi onay kayıtları da) | Hiçbir şey |
| Giriş yapmamış ziyaretçi | Hiçbir kişisel veri | Hiçbir şey |

Ayrıca:

- Hiç kimse başka bir velinin, başka bir velinin çocuğunun ya da bir gönüllünün bilgilerini göremez.
- **Sorular ve fotoğraflar:** bir öğrencinin sorularını, fotoğraflarını, notlarını ve cevaplarını yalnızca
  öğrencinin kendisi, velisi ve o öğrenciye atanmış **aktif** gönüllü görür. Başka bir veli, başka bir öğrenci,
  atanmamış gönüllü, hesabı beklemede ya da askıda olan gönüllü (atanmış olsa bile) ve giriş yapmamış ziyaretçi
  göremez (test: `supabase/tests/database/09_sorular.sql`).
- **Gönüllü, öğrencinin yalnızca profil satırını görür:** aktif gönüllü, atandığı öğrencinin rumuzunu ve hesap
  durumunu okur (ders planlarken öğrenciyi seçmek için; `20261225100000_sessions.sql`). Kullanıcı adını, sınıfını, velisini
  ve telafi planını göremez (`students` tablosunu hiç okuyamaz, test `01_profil_okuma.sql`).
- **Fotoğraflar gizli bir kovadadır** (`soru-fotograflari`, herkese açık değil). Sayfa her açıldığında fotoğraf için
  **120 saniye** geçerli, imzalı bir adres üretilir (`web/src/server/questions.ts`). Bu adres yalnızca yukarıdaki
  kişilerin oturumuyla üretilebilir. Süre dolunca adres çalışmaz; ancak süresi içinde adresi eline geçiren biri
  fotoğrafı açabilir ve tarayıcıya yüklenmiş fotoğraf tarayıcı önbelleğinde kalabilir.
- Soruları ve cevapları kimse tek tek değiştiremez ya da silemez. Fotoğrafları yalnızca aktif veli, yalnızca kendi
  çocuklarının klasöründe silebilir; uygulama bunu hesap silerken kullanır. Atamaları yalnızca sunucu tarafı yazar.
- Supabase projesinin yöneticileri, panelden tüm tabloları ve fotoğrafları görebilir.
- Kimse kendi rolünü, hesap durumunu ya da "belge doğrulandı" bilgisini değiştiremez.
- Uygulamadan doğrudan yazılabilen satırlar: öğrencinin sorusu ve telafi planı, gönüllünün cevabı ve dersi. Çocuk
  hesabı yalnızca `create_child_account` ile açılır; hesaplar yalnızca `delete_child_account` ve
  `delete_my_parent_account` ile silinir (bölüm 4).
- Onay kayıtlarını yalnızca veritabanı yazar: veli kaydında kayıt tetikleyicisi, çocuk hesabında
  `create_child_account`. Kimse uygulama üzerinden onay satırı ekleyemez, değiştiremez, silemez. Öğrenci ve
  gönüllü hiçbir onay kaydını göremez.
- Çocuğun şifresini sistemde kimse göremez, yalnızca özeti saklanır. Şifreyi bilen tek kişi, onu belirleyen velidir.

## 3. Veriler nerede saklanır

- **Veritabanı ve giriş sistemi:** Supabase. Proje eu-central-1 bölgesinde (Central EU, Frankfurt). Bu, 11 Aralık
  2026'da Supabase panelinden kontrol edildi.
- **Soru fotoğrafları:** Supabase Storage, aynı projede (gizli `soru-fotograflari` kovası).
- **Web uygulaması:** Vercel. Sunucu işlevleri Frankfurt'ta çalışır (`web/vercel.json`: `"regions": ["fra1"]`).
- Veriler Almanya'da tutulduğu için bu, KVKK açısından **yurt dışına veri aktarımıdır** ve uygulama canlıya
  geçmeden önce hukuk açısından incelenmelidir (bkz. "Eksikler", madde 7).

## 4. Hesap ve veriler nasıl silinir

### Velinin uygulamadan silmesi

Aktif bir veli `/veli/panel` sayfasında şunları yapabilir:

- **"Çocuğun hesabını sil":** tek bir çocuğun hesabını siler.
- **"Hesabımı sil":** kendi hesabını ve **bütün** çocuklarının hesaplarını siler.

Sayfa nelerin silineceğini ve işlemin geri alınamayacağını yazar; veli onaylamak için SİL yazar. Silme hemen yapılır,
bekleme süresi yoktur. Adımlar (`web/src/features/account-deletion/actions.ts`):

1. **Fotoğraflar.** Çocuğun `soru-fotograflari` kovasındaki klasöründe ne varsa Storage API ile silinir; hiçbir soruya
   bağlı olmayan dosyalar da dahil. Sonra klasörün boşaldığı denetlenir. Fotoğraflar silinemezse işlem durur, hiçbir
   hesap silinmez ve veli hatayı görür (o ana kadar silinen fotoğraflar geri gelmez).
2. **Hesap.** `delete_child_account` ya da `delete_my_parent_account` (`20261225200000_account_deletion.sql`) giriş
   hesabını (`auth.users`) siler. Klasörde hâlâ fotoğraf varsa işlev de durur (`FOTOGRAF_VAR`).
3. **Çıkış.** Veli kendi hesabını sildiyse oturumu kapatılır ve ana sayfada sonuç gösterilir.

Giriş hesabıyla birlikte (`on delete cascade`) silinenler:

| Silinen | Tablo |
|---------|-------|
| Profil, öğrenci kaydı | `profiles`, `students` |
| Onay kayıtları (çocuk silinince o çocuğun açık rızası, veli silinince hepsi) | `consents` |
| Sorular, notlar ve gelen cevaplar | `questions`, `answers` |
| Telafi planı | `topic_progress` |
| Dersler | `sessions` |
| Gönüllü ataması | `tutor_assignments` |

Hepsi velinin kendi oturumuyla yapılır; web uygulamasında gizli anahtar yoktur. Başka bir veli, öğrenci, gönüllü,
askıdaki veli ve ziyaretçi hiçbir şey silemez (test: `supabase/tests/database/13_hesap_silme.sql`).

**Onayın kanıtı da silinir.** Onay kayıtlarının hesap silindikten sonra bir süre saklanıp saklanmayacağı henüz
kararlaştırılmadı (bkz. "Eksikler", madde 4).

### Gönüllü hesabı

Gönüllü kendi hesabını uygulamadan silemez; bir yönetici Supabase panelinden (Authentication → Users) siler. Üniversite
kaydı (`tutors`), atamaları ve planladığı dersler de silinir. **Yazdığı cevaplar silinmez:** cevabın yazarı
(`answers.tutor_id`) boş olur (`20261214000000_answers_keep_after_tutor_deleted.sql`, test
`10_cevap_gonullu_silinince.sql`) ve uygulama yazarı "Gönüllü (artık aktif değil)" olarak gösterir. Böyle bir cevap
yalnızca soruyla ya da öğrencinin hesabıyla birlikte silinir.

### Dikkat: panelden silme

Yönetici bir öğrenciyi ya da veliyi Supabase panelinden silerse yukarıdaki adımlar çalışmaz:

- **Fotoğraflar kalır.** Önce Storage → `soru-fotograflari` → öğrencinin kimliğiyle adlanan klasör elle silinmelidir.
- Veli silinince çocukların **giriş hesapları ve rumuzları** (`auth.users`, `profiles`) **kalır**. Önce çocukların
  hesapları silinmelidir.

### Silinmeyenler

Supabase Auth logları ve veritabanı yedekleri hesapla birlikte silinmez; ne kadar saklanacakları henüz ayarlanmadı.
Çerez notunun kapatıldığı bilgisi (localStorage) de cihazda kalır. Tek bir soruyu silme uygulamada yok.

## 5. Yayına çıkmadan önce eksikler

1. ~~**Silme talebi**~~ — **veli için düzeltildi.** Veli, çocuğunun hesabını ya da kendi hesabını çocuklarınınkiyle
   birlikte `/veli/panel` sayfasından siler (bölüm 4). Hâlâ eksik olanlar:
   - **Gönüllü** kendi hesabını silemiyor.
   - **Şifre yeniden sorulmuyor:** `docs/plan.md` hesap silmeden önce şifre ya da kod istenmesini öngörüyor; bugün
     yalnızca SİL yazılıyor.
   - **Hesabı askıda olan veli** silemez; yöneticiye başvurması gerekir.
2. ~~**Veli onayının kaydı**~~ — **düzeltildi.** Onaylar artık `consents` tablosuna yazılıyor (migration
   `20261212000000_consents.sql`, test `supabase/tests/database/08_onaylar.sql`):
   - Veli kaydında "aydınlatma metnini okudum" ve "kullanım koşullarını okudum" için iki satır. Kayıt tetikleyicisi
     onay sürümü olmadan veli kaydını reddeder; Supabase Auth'a formu atlayarak doğrudan istek atan da onaysız
     hesap açamaz.
   - Çocuk hesabı açılırken o çocuk için bir açık rıza satırı. `create_child_account` rıza sürümü olmadan hesap
     açmaz; satır hesapla aynı işlemde yazılır.
   - Metin sürümü web uygulamasındaki `CONSENT_TEXT_VERSION` sabitidir (`web/src/lib/consent.ts`), şu an
     `2026-12-taslak-3`. `2026-12-taslak` ile onaylayanlar yer tutucu sayfaları görmüştü; ilk iki sürümde açık rıza
     metni yanlıştı ve kullanım koşulları yoktu.

   Hâlâ eksik olanlar:
   - **Rızanın geri alınması:** hesabı silmeden rızayı geri almanın bir yolu yok. Çocuğun hesabı silinince
     o çocuk için verilen rıza kaydı da silinir.
   - **Sürüm, gerçek metinle bağlı değil:** metinler hukuki incelemeden geçmediği için kaydedilen sürüm bir
     taslak adı (madde 3). Metin her değiştiğinde `CONSENT_TEXT_VERSION` de değiştirilmeli. Veritabanı yalnızca
     sürümün biçimini denetler, hangi sürümün geçerli olduğunu bilmez: Supabase Auth'a doğrudan istek atan biri
     biçimi doğru herhangi bir sürüm yazdırabilir.
   - **Gönüllü onayları:** gönüllü kayıt sayfası henüz olmadığı için gönüllünün onayları kaydedilmiyor; tablo
     şimdilik yalnızca veliler için.
   - **Var olan hesaplar:** bu değişiklikten önce açılan veli ve çocuk hesaplarının onay kaydı yok (yerel test
     verisi `supabase/seed.sql` dahil).
3. **Aydınlatma metni, koşullar ve açık rıza:** `/gizlilik`, `/cerezler` ve `/kosullar` artık sitenin gerçekte ne yaptığını anlatıyor.
   Hâlâ eksik olanlar:
   - **Hukuki inceleme** yapılmadı; sayfalar bunu açıkça söylüyor.
   - **İletişim adresi** örnek bir adres (`yourteam@example.com`) ve posta alamaz: `web/src/lib/contact.ts` içindeki
     `CONTACT_EMAIL` gerçek adresle değiştirilmeli.
   - ~~**Kullanım koşulları**~~ — **eklendi:** `/kosullar`. Veli kaydındaki iki onay kutusunun altında `/gizlilik` ve
     `/kosullar` bağlantıları var.
   - ~~**Açık rıza metni**~~ — **düzeltildi:** çocuk ekleme ekranındaki metin (`tr.legal`) artık yalnızca sitenin yaptığını
     anlatıyor. Rıza, çocuğun hesabı `/veli/panel` sayfasından silinerek sona erer (bölüm 4).
4. **Saklama süreleri:** hiçbir veri için saklama süresi belirlenmedi. Uzun süre kullanılmayan hesaplar
   otomatik silinmiyor. Supabase Auth loglarının ve yedeklerin süresi de ayarlanmadı.
5. **Bilgi ve kopya talebi:** KVKK'ya göre kişi, hakkında hangi verilerin tutulduğunu sorabilir. Bunun için bir
   yol (ekran ya da e-posta adresi ve sorumlu kişi) yok.
6. ~~**Rumuz kuralının sonradan da uygulanması**~~ — **düzeltildi.** Rumuz kuralı artık `profiles` tablosunda bir
   kısıt (`profiles_student_nickname_check`, migration `20261211000000_student_nickname_check.sql`). Öğrenci kendi
   rumuzunu değiştirse de kurala uymayan bir ad kaydedilemez. Test: `supabase/tests/database/07_rumuz_kurali.sql`.
   Kural yalnızca öğrenci profillerine uygulanır: veli ve gönüllü adları için veritabanında hâlâ yalnızca "boş
   olamaz" kuralı var.
7. **Yurt dışı aktarım:** veriler Frankfurt'ta tutulduğu için KVKK'nın yurt dışı aktarım kurallarına uygun bir
   hukuki dayanak gerekiyor. Supabase ve Vercel ile veri işleme sözleşmeleri de kontrol edilmeli. Bu konu hukuk
   açısından canlıya geçmeden önce incelenmeli.
8. **Gönüllü belgeleri:** öğrenci belgesi yükleme yapıldığında belgenin nerede tutulacağı, kimin göreceği ve
   doğrulandıktan sonra ne zaman silineceği önceden belirlenmeli.
9. **Soru, mesaj ve ders verileri:** sorular için RLS kuralları yazıldı ve test edildi (`09_sorular.sql`); saklama
   süresi henüz yok (bkz. madde 4). Dersler için de aynısı yapıldı (`12_dersler.sql`). Hepsi hesapla birlikte silinir
   (bölüm 4). Mesaj tablosu eklenince onun için de aynısı yapılmalı.
10. **Sahipsiz fotoğraflar** (Hafta 6 planı, henüz yapılmadı). Soru gönderilirken önce fotoğraf yüklenir, sonra soru
    satırı yazılır. Satır yazılamazsa (ör. bağlantı kesilirse) fotoğraf kovada hiçbir soruya bağlı olmadan kalır;
    öğrencinin silme yetkisi olmadığı için uygulama onu geri alamaz. Dosya, veli hesabı silene kadar
    kalır (bölüm 4); hesap panelden silinirse süresiz kalır. Plan:
    1. **Hemen geri alma:** öğrenciye, kendi klasöründeki ve **hiçbir soruya bağlı olmayan** bir dosyayı silme
       yetkisi veren dar bir Storage kuralı. Soru satırı yazılamazsa sunucu eylemi fotoğrafı hemen siler
       (`web/src/app/ogrenci/sorular/actions.ts`).
    2. **Düzenli temizlik:** saatte bir çalışan bir Supabase Edge Function. Kovada, 1 saatten eski olup
       `questions.photo_path` ile eşleşmeyen dosyaları Storage API ile siler; böylece 1. adımın kaçırdıkları ve
       silinen hesap ya da soruların fotoğrafları da temizlenir. Dosyalar SQL ile `storage.objects`'ten silinmez
       (dosyanın kendisi depoda kalır). Web uygulamasında gizli anahtar olmadığı kuralı korunur: gizli anahtar
       yalnızca Edge Function'da bulunur.
    3. **Testler:** 1. adımın kuralı için pgTAP (öğrenci soruya bağlı fotoğrafını ve başkasının fotoğrafını
       silemez); sahipsiz dosyaları bulan sorgu için pgTAP; eylemin geri alma adımı için birim testi.
    4. Temizlik yalnızca kaç dosya silindiğini loglar, dosya yollarını ya da öğrenci kimliklerini loglamaz.
