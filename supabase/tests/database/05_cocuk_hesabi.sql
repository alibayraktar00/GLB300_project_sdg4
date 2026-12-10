-- Velinin çocuk hesabı açması (public.create_child_account). Son parametre açık rıza metninin sürümüdür
-- (rıza kaydı 08_onaylar.sql'de denetlenir).
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333…
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Anonim kullanıcı işlevi çağıramaz.
set local role anon;
select throws_ok($$ select public.create_child_account('anonim.cocuk', 'sifre12345', 'Anonim', '2026-12-taslak') $$,
  '42501', null, 'anonim kullanıcı çocuk hesabı açamaz');
reset role;

-- Gönüllü çocuk hesabı açamaz.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
select throws_ok($$ select public.create_child_account('gonullu.cocuk', 'sifre12345', 'Deneme', '2026-12-taslak') $$,
  '42501', 'YETKI_YOK', 'gönüllü çocuk hesabı açamaz');

-- Öğrenci çocuk hesabı açamaz.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
select throws_ok($$ select public.create_child_account('ogrenci.cocuk', 'sifre12345', 'Deneme', '2026-12-taslak') $$,
  '42501', 'YETKI_YOK', 'öğrenci çocuk hesabı açamaz');

-- Veli (1111…)
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', true);

select lives_ok($$ select public.create_child_account('  Ahmet.K  ', 'sifre12345', 'Küçük Ayı', '2026-12-taslak') $$,
  'veli çocuk hesabı açabilir');
select is((select username from public.students where username = 'ahmet.k'),
  'ahmet.k', 'kullanıcı adı küçük harfe çevrilip kırpılarak kaydedilir');
select is((select p.role || '/' || p.status || '/' || p.display_name
           from public.students s join public.profiles p on p.id = s.profile_id where s.username = 'ahmet.k'),
  'ogrenci/aktif/Küçük Ayı', 'öğrenci profili aktif olarak oluşur');
select is((select count(*)::int from public.students where parent_id = '11111111-1111-1111-1111-111111111111'),
  2, 'veli artık iki çocuğunu görür');

select throws_ok($$ select public.create_child_account('ahmet.k', 'sifre12345', 'Başka', '2026-12-taslak') $$,
  '23505', 'KULLANICI_ADI_ALINMIS', 'aynı kullanıcı adı ikinci kez alınamaz');
select throws_ok($$ select public.create_child_account('elif', 'sifre12345', 'Başka', '2026-12-taslak') $$,
  '23505', 'KULLANICI_ADI_ALINMIS', 'başka bir öğrencinin kullanıcı adı alınamaz');
select throws_ok($$ select public.create_child_account('a@b', 'sifre12345', 'Deneme', '2026-12-taslak') $$,
  '22023', 'KULLANICI_ADI_GECERSIZ', 'geçersiz kullanıcı adı reddedilir');
select throws_ok($$ select public.create_child_account('telefon.yok', 'sifre12345', 'Ara 0555 123', '2026-12-taslak') $$,
  '22023', 'RUMUZ_GECERSIZ', 'rumuzda rakam (telefon numarası) yazılamaz');
select throws_ok($$ select public.create_child_account('zayif.sifre', 'sadeceharf', 'Deneme', '2026-12-taslak') $$,
  '22023', 'SIFRE_ZAYIF', 'rakamsız şifre reddedilir');

-- En fazla 5 çocuk: üç tane daha açılır, altıncı reddedilir.
select public.create_child_account('cocuk.uc', 'sifre12345', 'Üç', '2026-12-taslak');
select public.create_child_account('cocuk.dort', 'sifre12345', 'Dört', '2026-12-taslak');
select public.create_child_account('cocuk.bes', 'sifre12345', 'Beş', '2026-12-taslak');
select throws_ok($$ select public.create_child_account('cocuk.alti', 'sifre12345', 'Altı', '2026-12-taslak') $$,
  'P0001', 'COCUK_SINIRI', 'bir veli en fazla 5 çocuk hesabı açabilir');

-- İstemci students tablosuna doğrudan yazamaz (yalnızca işlev üzerinden).
select throws_ok($$ insert into public.students (profile_id, parent_id) values
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'veli students tablosuna doğrudan ekleme yapamaz');

reset role;
-- Açılan hesabın giriş bilgileri: sentetik e-posta ve şifre özeti (düz şifre saklanmaz).
select is((select count(*)::int from auth.users u join public.students s on s.profile_id = u.id
           where s.username = 'ahmet.k' and u.email = 'ahmet.k@ogrenci.ornek.test'
             and u.encrypted_password = extensions.crypt('sifre12345', u.encrypted_password)),
  1, 'giriş e-postası ve şifre özeti doğru oluşur');

select * from finish();
rollback;
