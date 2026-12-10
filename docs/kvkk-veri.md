# Kişisel veriler: ne saklıyoruz, kim görüyor, nasıl silinir

## Summary (English)

- **What we store.** Parents: name, email, hashed password. Children: a nickname (not a real name; the database
  only accepts letters), a username, grade 8, a hashed password and the link to their parent. Children have no
  email address: the system uses a made-up `<username>@ogrenci.ornek.test` address that cannot receive mail.
  Volunteers: name, email, hashed password, university, and a "student ID verified" flag. We store no health data,
  no date of birth, no school, no phone number, no address, no national ID number and no photos. There are no
  questions, messages or lessons tables yet.
- **Who sees what (enforced by row-level security).** Each user sees only their own profile. An active parent also
  sees their own children's nickname, username and grade. Children and volunteers see no one else's data.
  Volunteers cannot see any child yet. Suspended or pending accounts see only their own profile. Clients cannot
  insert or delete rows, and cannot change role, status or the verification flag.
- **Where.** The plan is a Supabase project in Frankfurt (eu-central-1), and the web app's server functions run in
  Frankfurt (`fra1`, set in `web/vercel.json`). The Supabase project's actual region is not recorded in this
  repository: it must be checked in the Supabase dashboard. Frankfurt is outside Türkiye, so this is a
  cross-border transfer under KVKK.
- **Deletion.** Nobody can delete an account from the app. An administrator can delete the user in the Supabase
  dashboard; the database then removes the profile and the student or volunteer details. **Caution:** deleting a
  parent does *not* delete the children's accounts: the children's logins and nicknames stay behind.
- **Fixed:** the nickname rule is now enforced by the database on every write to a student's profile, not only
  when the account is created.
- **Missing before going live:** a deletion request flow (one that also deletes the children's accounts), a record
  of the parent's consent (the app requires it, but nothing is saved), a privacy notice (the page is a placeholder), retention periods, a way for people to
  request a copy of their data, a legal basis for the transfer abroad, and a plan for
  storing volunteers' student ID documents.

---

Bu belge, kodun 10 Aralık 2026 tarihindeki hâlini anlatır. Kaynaklar: `supabase/migrations/` içindeki
migration'lar, `web/src/app/kayit/veli/actions.ts` ve `web/vercel.json`. Bu bir hukuk metni değildir. Velilere
gösterilecek aydınlatma metni henüz yazılmadı (bkz. "Eksikler").

## 1. Ne saklıyoruz

### Veli

| Bilgi | Nerede | Not |
|-------|--------|-----|
| Ad | `profiles.display_name` | Kayıtta yazılır, zorunludur |
| E-posta adresi | `auth.users` (Supabase Auth) | Giriş ve hesap doğrulama için |
| Şifre | `auth.users` | Yalnızca özeti (hash) saklanır, şifrenin kendisi saklanmaz |
| Rol, durum, kayıt tarihi | `profiles.role`, `status`, `created_at` | Rol `veli`, hesap `aktif` olarak açılır |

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

### Bilerek saklamadıklarımız

- Çocuğun gerçek adı ve soyadı (rumuz yeterli)
- Sağlık bilgisi, engellilik bilgisi (hiçbir tabloda böyle bir alan yok)
- Doğum tarihi, okul, adres, telefon numarası, T.C. kimlik numarası
- Fotoğraf, ses kaydı
- Çocuğun e-posta adresi

Soru, mesaj ve ders tabloları **henüz yok**. Bunlar eklendiğinde bu belge de güncellenmeli: fotoğraflı sorular ve
mesajlar, çocuk hakkında en çok bilgi taşıyacak veriler olacak.

### Tarayıcıda ve sunucu loglarında

- **Çerezler:** oturum çerezleri (Supabase oturumu) ve "Bu cihazda oturumum açık kalsın" tercihi. Kutu
  işaretlenirse oturum 30 gün açık kalır; işaretlenmezse tarayıcı kapanınca biter.
- **localStorage:** görünüm tercihi (tema, yazı boyutu), ancak kullanıcı değiştirirse yazılır; çerez notunun
  kapatıldığı bilgisi.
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
| Veli (aktif) | Kendi profili; kendi çocuklarının rumuzu, kullanıcı adı, sınıfı ve hesap durumu | Kendi adı |
| Öğrenci (aktif) | Kendi profili ve kendi öğrenci kaydı (velisinin hesap numarası dahil; velinin adı ya da e-postası dahil değil) | Kendi rumuzu (rumuz kuralına uyması şartıyla) |
| Gönüllü (aktif) | Kendi profili ve üniversite kaydı | Kendi adı ve üniversitesi |
| Beklemedeki ya da askıya alınmış hesap | Yalnızca kendi profili (gönüllü ise kendi üniversite kaydı da) | Hiçbir şey |
| Giriş yapmamış ziyaretçi | Hiçbir kişisel veri | Hiçbir şey |

Ayrıca:

- Hiç kimse başka bir velinin, başka bir velinin çocuğunun ya da bir gönüllünün bilgilerini göremez.
- **Gönüllüler bugün hiçbir çocuğun bilgisini göremez.** Eşleştirme henüz yok.
- Kimse kendi rolünü, hesap durumunu ya da "belge doğrulandı" bilgisini değiştiremez.
- Uygulama üzerinden satır eklenemez ve silinemez. Çocuk hesabı yalnızca `create_child_account` işleviyle açılır.
- Çocuğun şifresini sistemde kimse göremez, yalnızca özeti saklanır. Şifreyi bilen tek kişi, onu belirleyen velidir.

## 3. Veriler nerede saklanır

- **Veritabanı ve giriş sistemi:** Supabase. Plana göre proje Frankfurt'ta (eu-central-1) açılacak
  (`docs/plan.md`, 3.1). Projenin gerçekte hangi bölgede açıldığı bu depoda kayıtlı değil; Supabase panelinden
  kontrol edilmeli.
- **Web uygulaması:** Vercel. Sunucu işlevleri Frankfurt'ta çalışır (`web/vercel.json`: `"regions": ["fra1"]`).
- Frankfurt Türkiye dışında olduğu için bu, KVKK açısından **yurt dışına veri aktarımıdır** (bkz. "Eksikler").

## 4. Hesap ve veriler nasıl silinir

**Bugün uygulamada hesap silme yok.** Ne kullanıcı ne de veli, uygulama içinden bir hesabı silebilir.

Bir yönetici, Supabase panelinden (Authentication → Users) kullanıcıyı silebilir. Veritabanı bağlantıları
(`on delete cascade`) sayesinde şunlar da otomatik silinir:

- Kullanıcının profili (`profiles`)
- Öğrenciyse öğrenci kaydı (`students`), gönüllüyse üniversite kaydı (`tutors`)

**Dikkat:** Bir **veli** silindiğinde çocuklarının öğrenci kayıtları (`students`) silinir, ancak çocukların **giriş
hesapları ve rumuzları** (`auth.users` ve `profiles`) **kalır**. Bu yüzden veli silinmeden önce çocuk hesaplarının
her biri ayrıca silinmelidir.

Bugün silinmeyen ya da süresi belirsiz olan başka kayıtlar da var: Supabase Auth logları, veritabanı yedekleri ve
tarayıcıdaki çerezler ile localStorage.

## 5. Yayına çıkmadan önce eksikler

1. **Silme talebi:** veli kendi hesabının ve çocuklarının hesaplarının silinmesini uygulamadan isteyebilmeli. Silme
   işlemi çocukların giriş hesaplarını da silmeli (yukarıdaki "Dikkat" notu).
2. **Veli onayının kaydı:** kayıt formunda "aydınlatma metnini okudum" ve "kullanım koşullarını okudum" kutuları
   zorunlu, ama işaretlendikleri **hiçbir yere kaydedilmiyor**: ne tarih ne de metnin sürümü. Çocuk hesabı açılırken
   veli "Açık rıza veriyorum" seçeneğini seçmeden devam edemiyor (`web/src/lib/child.ts`). Ancak bu seçim
   veritabanına gönderilmiyor (`create_child_account` rızayı almıyor), bu yüzden hangi velinin hangi çocuk için ne
   zaman rıza verdiği kayıtlı değil. Rızanın geri alınması da mümkün değil.
3. **Aydınlatma metni ve gizlilik sayfası:** `/gizlilik` ve `/cerezler` şu an yer tutucu sayfalar. Veli,
   okumadığı bir metni okuduğunu işaretlemiş oluyor.
4. **Saklama süreleri:** hiçbir veri için saklama süresi belirlenmedi. Uzun süre kullanılmayan hesaplar
   otomatik silinmiyor. Supabase Auth loglarının ve yedeklerin süresi de ayarlanmadı.
5. **Bilgi ve kopya talebi:** KVKK'ya göre kişi, hakkında hangi verilerin tutulduğunu sorabilir. Bunun için bir
   yol (ekran ya da e-posta adresi ve sorumlu kişi) yok.
6. ~~**Rumuz kuralının sonradan da uygulanması**~~ — **düzeltildi.** Rumuz kuralı artık `profiles` tablosunda bir
   kısıt (`profiles_student_nickname_check`, migration `20261211000000_student_nickname_check.sql`). Öğrenci kendi
   rumuzunu değiştirse de kurala uymayan bir ad kaydedilemez. Test: `supabase/tests/database/07_rumuz_kurali.sql`.
   Kural yalnızca öğrenci profillerine uygulanır: veli ve gönüllü adları için veritabanında hâlâ yalnızca "boş
   olamaz" kuralı var.
7. **Yurt dışı aktarım:** veriler Frankfurt'ta tutulacağı için KVKK'nın yurt dışı aktarım kurallarına uygun bir
   hukuki dayanak gerekiyor. Supabase ve Vercel ile veri işleme sözleşmeleri de kontrol edilmeli. Bu konu hukuk
   açısından incelenmeli.
8. **Gönüllü belgeleri:** öğrenci belgesi yükleme yapıldığında belgenin nerede tutulacağı, kimin göreceği ve
   doğrulandıktan sonra ne zaman silineceği önceden belirlenmeli.
9. **Soru, mesaj ve ders verileri:** bu tablolar eklenince her biri için RLS kuralları, saklama süresi ve silme
   davranışı yazılmalı, bu belge de güncellenmeli.
