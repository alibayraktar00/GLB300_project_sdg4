-- Ders takvimi: sessions (RLS, sütun yetkileri, kısıtlar) ve gönüllünün atandığı öğrencinin profilini okuması.
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333… (elif'e atanmış).
-- İşlem içinde eklenenler (sonda rollback ile silinir):
--   başka aile: veli 4444…, çocuğu 5555…
--   gönüllü 6666…: aktif, yalnızca 5555'e atanmış (elif'e atanmamış)
--   gönüllü 7777…: elif'e atanmış ama hesabı beklemede
--   ders d…01: elif, gönüllü 3333, geçmişte · ders d…05: 5555, gönüllü 6666
begin;
create extension if not exists pgtap with schema extensions;
select plan(47);

insert into auth.users (id, email, raw_app_meta_data) values
  ('44444444-4444-4444-4444-444444444444', 'baska-veli@example.com',    '{"profile_created_by_server":true}'),
  ('55555555-5555-5555-5555-555555555555', 'baska-ogrenci@example.com', '{"profile_created_by_server":true}'),
  ('66666666-6666-6666-6666-666666666666', 'atanmamis@example.com',     '{"profile_created_by_server":true}'),
  ('77777777-7777-7777-7777-777777777777', 'beklemede@example.com',     '{"profile_created_by_server":true}');
insert into public.profiles (id, role, status, display_name) values
  ('44444444-4444-4444-4444-444444444444', 'veli',    'aktif',     'Başka Veli'),
  ('55555555-5555-5555-5555-555555555555', 'ogrenci', 'aktif',     'Başka Öğrenci'),
  ('66666666-6666-6666-6666-666666666666', 'gonullu', 'aktif',     'Başka Gönüllü'),
  ('77777777-7777-7777-7777-777777777777', 'gonullu', 'beklemede', 'Bekleyen Gönüllü');
insert into public.students (profile_id, parent_id) values
  ('55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444');
insert into public.tutors (profile_id, university) values
  ('66666666-6666-6666-6666-666666666666', 'Ankara Üniversitesi'),
  ('77777777-7777-7777-7777-777777777777', 'Ankara Üniversitesi');
insert into public.tutor_assignments (tutor_id, student_id) values
  ('66666666-6666-6666-6666-666666666666', '55555555-5555-5555-5555-555555555555'),
  ('77777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222');
insert into public.sessions (id, tutor_id, student_id, starts_at, meeting_url) values
  ('d0000000-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333',
   '22222222-2222-2222-2222-222222222222', now() - interval '2 days', 'https://meet.google.com/abc-defg-hij'),
  ('d0000000-0000-0000-0000-000000000005', '66666666-6666-6666-6666-666666666666',
   '55555555-5555-5555-5555-555555555555', now() + interval '1 day', 'https://zoom.us/j/123456789');

-- Tablo yapısı ve kısıtlar (postgres olarak) -----------------------------------------------------------------
select is((select relrowsecurity from pg_class where oid = 'public.sessions'::regclass), true, 'RLS açık');
select is((select duration_minutes from public.sessions where id = 'd0000000-0000-0000-0000-000000000001'), 40,
  'süre varsayılan olarak 40 dakika');
select is((select status from public.sessions where id = 'd0000000-0000-0000-0000-000000000001'), 'planlandi',
  'durum varsayılan olarak "planlandi"');

-- Kısıt denemeleri için yardımcı: elif'e 3333 adına bir satır eklemeyi dener.
create function pg_temp.ders_ekle(p_url text, p_duration int default 40, p_status text default 'planlandi')
returns void language sql as $$
  insert into public.sessions (tutor_id, student_id, starts_at, duration_minutes, meeting_url, status) values
    ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', now() + interval '3 days',
     p_duration, p_url, p_status)
$$;

select lives_ok($$ select pg_temp.ders_ekle('https://zoom.us/j/1', 15) $$, '15 dakika kabul edilir');
select lives_ok($$ select pg_temp.ders_ekle('https://us02web.zoom.us/j/1', 90) $$,
  'Zoom alt alan adı ve 90 dakika kabul edilir');
select throws_ok($$ select pg_temp.ders_ekle('https://zoom.us/j/1', 14) $$, '23514', null, 'süre 15 dakikadan kısa olamaz');
select throws_ok($$ select pg_temp.ders_ekle('https://zoom.us/j/1', 91) $$, '23514', null, 'süre 90 dakikadan uzun olamaz');
select throws_ok($$ select pg_temp.ders_ekle('http://meet.google.com/abc') $$, '23514', null, 'https olmayan bağlantı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('https://ornek.com/ders') $$, '23514', null,
  'Meet ve Zoom dışı bağlantı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('https://meet.google.com.ornek.com/abc') $$, '23514', null,
  'Meet adına benzeyen başka alan adı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('https://kotuzoom.us/j/1') $$, '23514', null,
  'zoom.us ile biten başka alan adı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('javascript:alert(1)') $$, '23514', null, 'javascript: bağlantısı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('https://meet.google.com/abc def') $$, '23514', null,
  'boşluk içeren bağlantı reddedilir');
select throws_ok($$ select pg_temp.ders_ekle('https://zoom.us/j/1', 40, 'iptal') $$, '23514', null,
  'durum yalnızca planlandi, yapildi ya da yapilmadi olabilir');
delete from public.sessions where meeting_url in ('https://zoom.us/j/1', 'https://us02web.zoom.us/j/1');

set local role authenticated;

-- Atanmış gönüllü (3333…) ------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select lives_ok($$
  insert into public.sessions (student_id, starts_at, duration_minutes, meeting_url) values
    ('22222222-2222-2222-2222-222222222222', now() + interval '1 day', 30, 'https://meet.google.com/yeni-ders')
$$, 'gönüllü atandığı öğrenciye ders ekler');
select is((select tutor_id::text from public.sessions where meeting_url = 'https://meet.google.com/yeni-ders'),
  '33333333-3333-3333-3333-333333333333', 'dersin gönüllüsü oturumdaki gönüllüdür');
select throws_ok($$
  insert into public.sessions (student_id, starts_at, meeting_url) values
    ('55555555-5555-5555-5555-555555555555', now() + interval '1 day', 'https://meet.google.com/baska')
$$, '42501', null, 'gönüllü atanmadığı öğrenciye ders ekleyemez');
select throws_ok($$
  insert into public.sessions (tutor_id, student_id, starts_at, meeting_url) values
    ('66666666-6666-6666-6666-666666666666', '22222222-2222-2222-2222-222222222222', now(), 'https://meet.google.com/x')
$$, '42501', null, 'gönüllü başka gönüllü adına ders ekleyemez');
select throws_ok($$
  insert into public.sessions (student_id, starts_at, meeting_url, status) values
    ('22222222-2222-2222-2222-222222222222', now(), 'https://meet.google.com/y', 'yapildi')
$$, '42501', null, 'gönüllü yeni dersin durumunu kendisi belirleyemez');
select is((select count(*)::int from public.sessions), 2, 'gönüllü yalnızca atandığı öğrenciyle kendi derslerini görür');
select lives_ok($$
  update public.sessions set status = 'yapildi' where id = 'd0000000-0000-0000-0000-000000000001'
$$, 'gönüllü dersin durumunu değiştirir');
select is((select status from public.sessions where id = 'd0000000-0000-0000-0000-000000000001'), 'yapildi',
  'durum "yapildi" olur');
select throws_ok($$ update public.sessions set starts_at = now() $$, '42501', null, 'gönüllü ders zamanını değiştiremez');
select throws_ok($$ update public.sessions set meeting_url = 'https://zoom.us/j/2' $$, '42501', null,
  'gönüllü ders bağlantısını değiştiremez');
select throws_ok($$ update public.sessions set student_id = '55555555-5555-5555-5555-555555555555' $$, '42501', null,
  'gönüllü dersi başka öğrenciye aktaramaz');
select throws_ok($$ delete from public.sessions $$, '42501', null, 'gönüllü ders silemez');
select is((select array_agg(display_name order by id)::text from public.profiles),
  '{"Elif Yılmaz","Mehmet Demir"}', 'gönüllü atandığı öğrencinin rumuzunu okur');

-- Atanmamış gönüllü (6666…, yalnızca 5555'e atanmış) ---------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
select throws_ok($$
  insert into public.sessions (student_id, starts_at, meeting_url) values
    ('22222222-2222-2222-2222-222222222222', now() + interval '1 day', 'https://meet.google.com/izinsiz')
$$, '42501', null, 'atanmamış gönüllü öğrenciye ders ekleyemez');
select is((select array_agg(id)::text from public.sessions), '{d0000000-0000-0000-0000-000000000005}',
  'atanmamış gönüllü elif''in derslerini görmez');
update public.sessions set status = 'yapilmadi' where student_id = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 0,
  'atanmamış gönüllü öğrencinin profilini okuyamaz');

-- Hesabı beklemedeki gönüllü (7777…, elif'e atanmış) ---------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select throws_ok($$
  insert into public.sessions (student_id, starts_at, meeting_url) values
    ('22222222-2222-2222-2222-222222222222', now() + interval '1 day', 'https://meet.google.com/beklemede')
$$, '42501', null, 'hesabı beklemedeki gönüllü ders ekleyemez');
select is((select count(*)::int from public.sessions), 0, 'hesabı beklemedeki gönüllü ders görmez');

-- Öğrenci (elif 2222…) ---------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.sessions), 2, 'öğrenci kendi derslerini görür');
select is((select count(*)::int from public.sessions where student_id <> '22222222-2222-2222-2222-222222222222'), 0,
  'öğrenci başka öğrencinin dersini görmez');
select throws_ok($$
  insert into public.sessions (tutor_id, student_id, starts_at, meeting_url) values
    ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', now(), 'https://meet.google.com/o')
$$, '42501', null, 'öğrenci ders ekleyemez');
update public.sessions set status = 'yapilmadi';
select throws_ok($$ delete from public.sessions $$, '42501', null, 'öğrenci ders silemez');

-- Başka öğrenci (5555…) --------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select is((select array_agg(id)::text from public.sessions), '{d0000000-0000-0000-0000-000000000005}',
  'başka öğrenci yalnızca kendi dersini görür');

-- Veli (1111…) -----------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.sessions where student_id = '22222222-2222-2222-2222-222222222222'), 2,
  'veli çocuğunun derslerini görür');
select is((select count(*)::int from public.sessions where student_id <> '22222222-2222-2222-2222-222222222222'), 0,
  'veli başka ailenin dersini görmez');
select throws_ok($$
  insert into public.sessions (tutor_id, student_id, starts_at, meeting_url) values
    ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', now(), 'https://meet.google.com/v')
$$, '42501', null, 'veli ders ekleyemez');
update public.sessions set status = 'yapilmadi';
select throws_ok($$ delete from public.sessions $$, '42501', null, 'veli ders silemez');

-- Başka veli (4444…) -----------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is((select array_agg(id)::text from public.sessions), '{d0000000-0000-0000-0000-000000000005}',
  'başka veli yalnızca kendi çocuğunun dersini görür');
reset role;

-- Öğrenci, veli ve atanmamış gönüllünün güncelleme denemeleri hiçbir satırı değiştirmedi.
select is((select array_agg(status order by starts_at)::text from public.sessions
           where student_id = '22222222-2222-2222-2222-222222222222'),
  '{yapildi,planlandi}', 'yalnızca atanmış gönüllü ders durumunu değiştirebildi');

-- Ziyaretçi --------------------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.sessions $$, '42501', null, 'ziyaretçi dersleri okuyamaz');
reset role;

-- Silme yalnızca cascade ile -------------------------------------------------------------------------------------
delete from public.students where profile_id = '55555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.sessions where student_id = '55555555-5555-5555-5555-555555555555'), 0,
  'öğrenci kaydı silinince dersleri de silinir');
delete from public.tutors where profile_id = '33333333-3333-3333-3333-333333333333';
select is((select count(*)::int from public.sessions where tutor_id = '33333333-3333-3333-3333-333333333333'), 0,
  'gönüllü kaydı silinince dersleri de silinir');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'sessions'
           and cmd in ('DELETE', 'ALL')), 0, 'sessions için silme kuralı yoktur');

select * from finish();
rollback;
