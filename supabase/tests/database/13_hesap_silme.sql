-- Hesap silme: delete_child_account, delete_my_parent_account ve velinin fotoğraf silme kuralı.
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333… (elif'e atanmış).
-- İşlem içinde eklenenler (sonda rollback ile silinir):
--   veli 1111…'in ikinci çocuğu 8888…
--   başka aile: veli 4444…, çocukları 5555… ve 9999…
--   askıdaki veli 6666…, çocuğu 7777…
begin;
create extension if not exists pgtap with schema extensions;
select plan(48);

insert into auth.users (id, email, raw_app_meta_data)
select id::uuid, email, '{"profile_created_by_server":true}'::jsonb from (values
  ('44444444-4444-4444-4444-444444444444', 'baska-veli@example.com'),
  ('55555555-5555-5555-5555-555555555555', 'baska-cocuk1@example.com'),
  ('66666666-6666-6666-6666-666666666666', 'askida-veli@example.com'),
  ('77777777-7777-7777-7777-777777777777', 'askida-cocuk@example.com'),
  ('88888888-8888-8888-8888-888888888888', 'ikinci-cocuk@example.com'),
  ('99999999-9999-9999-9999-999999999999', 'baska-cocuk2@example.com')
) as u (id, email);
insert into public.profiles (id, role, status, display_name) values
  ('44444444-4444-4444-4444-444444444444', 'veli',    'aktif',  'Başka Veli'),
  ('55555555-5555-5555-5555-555555555555', 'ogrenci', 'aktif',  'Başka Çocuk'),
  ('66666666-6666-6666-6666-666666666666', 'veli',    'askida', 'Askıdaki Veli'),
  ('77777777-7777-7777-7777-777777777777', 'ogrenci', 'aktif',  'Askı Çocuk'),
  ('88888888-8888-8888-8888-888888888888', 'ogrenci', 'aktif',  'İkinci Çocuk'),
  ('99999999-9999-9999-9999-999999999999', 'ogrenci', 'aktif',  'Diğer Çocuk');
insert into public.students (profile_id, parent_id) values
  ('55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444'),
  ('99999999-9999-9999-9999-999999999999', '44444444-4444-4444-4444-444444444444'),
  ('77777777-7777-7777-7777-777777777777', '66666666-6666-6666-6666-666666666666'),
  ('88888888-8888-8888-8888-888888888888', '11111111-1111-1111-1111-111111111111');

-- elif'in her tabloda bir satırı olsun; diğer çocukların da bir sorusu.
insert into public.consents (parent_id, child_id, kind, text_version) values
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'acik_riza', 'test'),
  ('44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555', 'acik_riza', 'test'),
  ('44444444-4444-4444-4444-444444444444', null, 'aydinlatma', 'test');
insert into public.questions (id, student_id, photo_path) values
  ('c0000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222/a.jpg'),
  ('c0000000-0000-0000-0000-000000000005', '55555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555/a.jpg'),
  ('c0000000-0000-0000-0000-000000000008', '88888888-8888-8888-8888-888888888888', '88888888-8888-8888-8888-888888888888/a.jpg');
insert into public.answers (question_id, tutor_id, body) values
  ('c0000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'Cevap');
insert into public.topic_progress (student_id, topic_id)
  select '22222222-2222-2222-2222-222222222222', id from public.topics where sort_order in (1, 2);
insert into public.sessions (tutor_id, student_id, starts_at, meeting_url) values
  ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', now(), 'https://zoom.us/j/1');
-- sahipsiz.jpg hiçbir soruya bağlı değildir.
insert into storage.objects (bucket_id, name) values
  ('soru-fotograflari', '22222222-2222-2222-2222-222222222222/a.jpg'),
  ('soru-fotograflari', '22222222-2222-2222-2222-222222222222/sahipsiz.jpg'),
  ('soru-fotograflari', '55555555-5555-5555-5555-555555555555/a.jpg');

-- Storage, SQL ile doğrudan silmeyi bir tetikleyiciyle engeller; Storage API kendi işleminde bu ayarı açar. Burada
-- da açılır ki aşağıdaki denemelerde yalnızca RLS kuralı sınansın.
select set_config('storage.allow_delete_query', 'true', true);

-- Belirtilen kullanıcının oturumuna geçer (rol ayrıca "set local role" ile değişir).
create function pg_temp.oturum(p_id text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true)
$$;

-- İşlev ayarları ---------------------------------------------------------------------------------------------
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('delete_child_account', 'delete_my_parent_account')
             and p.prosecdef and 'search_path=""' = any (p.proconfig)),
  2, 'iki işlev de security definer ve search_path boş');
select is(has_function_privilege('anon', 'public.delete_child_account(uuid)', 'execute'), false,
  'anon delete_child_account çalıştıramaz');
select is(has_function_privilege('anon', 'public.delete_my_parent_account()', 'execute'), false,
  'anon delete_my_parent_account çalıştıramaz');
select is(has_function_privilege('authenticated', 'public.delete_child_account(uuid)', 'execute'), true,
  'authenticated delete_child_account çalıştırabilir');
select is(has_function_privilege('authenticated', 'public.delete_my_parent_account()', 'execute'), true,
  'authenticated delete_my_parent_account çalıştırabilir');

-- Yetkisi olmayanlar hiçbir şey silemez ------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, '42501', null,
  'ziyaretçi çocuk hesabı silemez');
select throws_ok($$ select public.delete_my_parent_account() $$, '42501', null, 'ziyaretçi veli hesabı silemez');
delete from storage.objects where bucket_id = 'soru-fotograflari';
reset role;

set local role authenticated;
select pg_temp.oturum('44444444-4444-4444-4444-444444444444');
select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, '42501', 'YETKI_YOK',
  'başka veli elif''in hesabını silemez');
select throws_ok($$ select public.delete_child_account('33333333-3333-3333-3333-333333333333') $$, '42501', 'YETKI_YOK',
  'veli gönüllünün hesabını silemez');
select throws_ok($$ select public.delete_child_account('44444444-4444-4444-4444-444444444444') $$, '42501', 'YETKI_YOK',
  'veli bu işlevle kendi hesabını silemez');
select throws_ok($$ select public.delete_child_account(null) $$, '42501', 'YETKI_YOK', 'kimlik verilmezse reddedilir');
delete from storage.objects where name like '22222222-%';

select pg_temp.oturum('22222222-2222-2222-2222-222222222222');
select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, '42501', 'YETKI_YOK',
  'öğrenci kendi hesabını silemez');
select throws_ok($$ select public.delete_my_parent_account() $$, '42501', 'YETKI_YOK', 'öğrenci veli hesabı silme işlevini kullanamaz');
delete from storage.objects where bucket_id = 'soru-fotograflari';

select pg_temp.oturum('33333333-3333-3333-3333-333333333333');
select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, '42501', 'YETKI_YOK',
  'atanmış gönüllü öğrencinin hesabını silemez');
select throws_ok($$ select public.delete_my_parent_account() $$, '42501', 'YETKI_YOK', 'gönüllü veli hesabı silme işlevini kullanamaz');
delete from storage.objects where bucket_id = 'soru-fotograflari';

select pg_temp.oturum('66666666-6666-6666-6666-666666666666');
select throws_ok($$ select public.delete_child_account('77777777-7777-7777-7777-777777777777') $$, '42501', 'YETKI_YOK',
  'askıdaki veli kendi çocuğunun hesabını silemez');
select throws_ok($$ select public.delete_my_parent_account() $$, '42501', 'YETKI_YOK', 'askıdaki veli kendi hesabını silemez');
reset role;

select is((select count(*)::int from auth.users where id in (
    '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333',
    '44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555', '66666666-6666-6666-6666-666666666666',
    '77777777-7777-7777-7777-777777777777', '88888888-8888-8888-8888-888888888888', '99999999-9999-9999-9999-999999999999')),
  9, 'yetkisiz denemelerden sonra bütün hesaplar yerinde');
select is((select count(*)::int from storage.objects where bucket_id = 'soru-fotograflari'), 3,
  'ziyaretçi, başka veli, öğrenci ve gönüllü hiçbir fotoğraf silemedi');

-- Veli (1111…) elif'in hesabını siler ----------------------------------------------------------------------------
set local role authenticated;
select pg_temp.oturum('11111111-1111-1111-1111-111111111111');

select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, 'P0001', 'FOTOGRAF_VAR',
  'klasörde fotoğraf varken hesap silinmez');
select throws_ok($$ select public.delete_my_parent_account() $$, 'P0001', 'FOTOGRAF_VAR',
  'çocuğun klasöründe fotoğraf varken veli hesabı silinmez');
select is((select count(*)::int from public.students), 2, 'fotoğraf yüzünden duran silme hiçbir kaydı silmez');

-- Kural dışındaki satırları etkilemez: koşulsuz silme yalnızca kendi çocuğunun iki dosyasını siler.
delete from storage.objects where bucket_id = 'soru-fotograflari';
reset role;
select is((select array_agg(name)::text from storage.objects where bucket_id = 'soru-fotograflari'),
  '{55555555-5555-5555-5555-555555555555/a.jpg}',
  'veli çocuğunun bütün fotoğraflarını (soruya bağlı olmayan dahil) siler, başka çocuğunkine dokunamaz');

set local role authenticated;
select lives_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$,
  'veli kendi çocuğunun hesabını siler');
select throws_ok($$ select public.delete_child_account('22222222-2222-2222-2222-222222222222') $$, '42501', 'YETKI_YOK',
  'silinmiş hesap ikinci kez silinemez');
reset role;

select is((select count(*)::int from auth.users where id = '22222222-2222-2222-2222-222222222222'), 0, 'giriş hesabı silindi');
select is((select count(*)::int from auth.identities where user_id = '22222222-2222-2222-2222-222222222222'), 0, 'giriş kimliği silindi');
select is((select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 0, 'profil silindi');
select is((select count(*)::int from public.students where profile_id = '22222222-2222-2222-2222-222222222222'), 0, 'öğrenci kaydı silindi');
select is((select count(*)::int from public.consents where child_id = '22222222-2222-2222-2222-222222222222'), 0, 'açık rıza kaydı silindi');
select is((select count(*)::int from public.questions where student_id = '22222222-2222-2222-2222-222222222222'), 0, 'sorular silindi');
select is((select count(*)::int from public.answers where question_id = 'c0000000-0000-0000-0000-000000000002'), 0, 'cevaplar silindi');
select is((select count(*)::int from public.topic_progress where student_id = '22222222-2222-2222-2222-222222222222'), 0, 'telafi planı silindi');
select is((select count(*)::int from public.sessions where student_id = '22222222-2222-2222-2222-222222222222'), 0, 'dersler silindi');
select is((select count(*)::int from public.tutor_assignments where student_id = '22222222-2222-2222-2222-222222222222'), 0, 'gönüllü ataması silindi');

select is((select count(*)::int from auth.users where id in ('11111111-1111-1111-1111-111111111111',
    '88888888-8888-8888-8888-888888888888', '33333333-3333-3333-3333-333333333333')), 3,
  'velinin kendisi, diğer çocuğu ve gönüllü kalır');
select is((select count(*)::int from public.questions where student_id = '88888888-8888-8888-8888-888888888888'), 1,
  'diğer çocuğun sorusu kalır');

-- Başka veli (4444…) kendi hesabını siler: iki çocuğunun giriş hesapları da gider ---------------------------------
set local role authenticated;
select pg_temp.oturum('44444444-4444-4444-4444-444444444444');
delete from storage.objects where bucket_id = 'soru-fotograflari';
select lives_ok($$ select public.delete_my_parent_account() $$, 'veli kendi hesabını siler');
select throws_ok($$ select public.delete_my_parent_account() $$, '42501', 'YETKI_YOK', 'silinen velinin eski oturumu bir şey silemez');
reset role;

select is((select count(*)::int from auth.users where id = '44444444-4444-4444-4444-444444444444'), 0, 'velinin giriş hesabı silindi');
select is((select count(*)::int from auth.users where id in ('55555555-5555-5555-5555-555555555555',
    '99999999-9999-9999-9999-999999999999')), 0, 'iki çocuğun giriş hesapları da silindi');
select is((select count(*)::int from public.profiles where id in ('44444444-4444-4444-4444-444444444444',
    '55555555-5555-5555-5555-555555555555', '99999999-9999-9999-9999-999999999999')), 0, 'velinin ve çocukların profilleri silindi');
select is((select count(*)::int from public.consents where parent_id = '44444444-4444-4444-4444-444444444444'), 0, 'velinin onay kayıtları silindi');
select is((select count(*)::int from public.questions where student_id = '55555555-5555-5555-5555-555555555555'), 0, 'çocukların soruları silindi');
select is((select count(*)::int from storage.objects where bucket_id = 'soru-fotograflari'), 0, 'çocukların fotoğrafları silindi');
select is((select count(*)::int from auth.users where id in ('11111111-1111-1111-1111-111111111111',
    '88888888-8888-8888-8888-888888888888', '66666666-6666-6666-6666-666666666666', '77777777-7777-7777-7777-777777777777')), 4,
  'diğer aileler yerinde');

-- Çocuğu olmayan veli de hesabını silebilir ----------------------------------------------------------------------
set local role authenticated;
select pg_temp.oturum('11111111-1111-1111-1111-111111111111');
select public.delete_child_account('88888888-8888-8888-8888-888888888888');
select lives_ok($$ select public.delete_my_parent_account() $$, 'çocuğu kalmayan veli hesabını siler');
reset role;
select is((select count(*)::int from auth.users where id = '11111111-1111-1111-1111-111111111111'), 0, 'velinin hesabı silindi');

select * from finish();
rollback;
