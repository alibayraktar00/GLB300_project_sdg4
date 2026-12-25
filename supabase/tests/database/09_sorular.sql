-- Fotoğrafla soru: tutor_assignments, questions, answers ve soru-fotograflari kovası (RLS).
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333… (elif'e atanmış).
-- İşlem içinde eklenenler (sonda rollback ile silinir):
--   başka aile: veli 4444…, çocuğu 5555… (onun bir sorusu ve fotoğrafı var)
--   gönüllü 6666…: aktif ama kimseye atanmamış
--   gönüllü 7777…: elif'e atanmış ama hesabı beklemede
begin;
create extension if not exists pgtap with schema extensions;
select plan(49);

insert into auth.users (id, email, raw_app_meta_data) values
  ('44444444-4444-4444-4444-444444444444', 'baska-veli@example.com',    '{"profile_created_by_server":true}'),
  ('55555555-5555-5555-5555-555555555555', 'baska-ogrenci@example.com', '{"profile_created_by_server":true}'),
  ('66666666-6666-6666-6666-666666666666', 'atanmamis@example.com',     '{"profile_created_by_server":true}'),
  ('77777777-7777-7777-7777-777777777777', 'beklemede@example.com',     '{"profile_created_by_server":true}');
insert into public.profiles (id, role, status, display_name) values
  ('44444444-4444-4444-4444-444444444444', 'veli',    'aktif',     'Başka Veli'),
  ('55555555-5555-5555-5555-555555555555', 'ogrenci', 'aktif',     'Başka Öğrenci'),
  ('66666666-6666-6666-6666-666666666666', 'gonullu', 'aktif',     'Atanmamış Gönüllü'),
  ('77777777-7777-7777-7777-777777777777', 'gonullu', 'beklemede', 'Bekleyen Gönüllü');
insert into public.students (profile_id, parent_id) values
  ('55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444');
insert into public.tutors (profile_id, university) values
  ('66666666-6666-6666-6666-666666666666', 'Ankara Üniversitesi'),
  ('77777777-7777-7777-7777-777777777777', 'Ankara Üniversitesi');
insert into public.tutor_assignments (tutor_id, student_id) values
  ('77777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222');
insert into public.questions (id, student_id, photo_path) values
  ('c0000000-0000-0000-0000-000000000005', '55555555-5555-5555-5555-555555555555',
   '55555555-5555-5555-5555-555555555555/baska.jpg');
insert into storage.objects (bucket_id, name) values
  ('soru-fotograflari', '55555555-5555-5555-5555-555555555555/baska.jpg');

-- Kova ayarları ----------------------------------------------------------------------------------------------
select is((select public from storage.buckets where id = 'soru-fotograflari'), false, 'soru fotoğrafı kovası gizlidir');
select is((select file_size_limit from storage.buckets where id = 'soru-fotograflari'), 5242880::bigint,
  'kova en çok 5 MB kabul eder');
select is((select allowed_mime_types from storage.buckets where id = 'soru-fotograflari'),
  array['image/jpeg', 'image/png', 'image/webp'], 'kova yalnızca JPEG, PNG ve WebP kabul eder');
-- Tek silme kuralı velinindir (20261225200000_account_deletion.sql; davranışı 13_hesap_silme.sql'de sınanır).
select is((select array_agg(cmd || ' ' || policyname)::text from pg_policies
           where schemaname = 'storage' and tablename = 'objects' and cmd in ('UPDATE', 'DELETE', 'ALL')
             and (coalesce(qual, '') || coalesce(with_check, '')) like '%soru-fotograflari%'),
  array['DELETE soru-fotograflari: veli çocuklarının fotoğraflarını siler']::text,
  'soru fotoğrafları için güncelleme kuralı yoktur; tek silme kuralı velinin kuralıdır');

set local role authenticated;

-- Öğrenci (elif 2222…) ---------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select lives_ok($$
  insert into storage.objects (bucket_id, name) values
    ('soru-fotograflari', '22222222-2222-2222-2222-222222222222/soru1.jpg')
$$, 'öğrenci kendi klasörüne fotoğraf yükler');
select throws_ok($$
  insert into storage.objects (bucket_id, name) values
    ('soru-fotograflari', '55555555-5555-5555-5555-555555555555/sahte.jpg')
$$, '42501', null, 'öğrenci başka öğrencinin klasörüne yükleyemez');
select throws_ok($$
  insert into storage.objects (bucket_id, name) values
    ('soru-fotograflari', '22222222-2222-2222-2222-222222222222/alt/derin.jpg')
$$, '42501', null, 'öğrenci kendi klasöründe alt klasör açamaz');
select is((select array_agg(name)::text from storage.objects where bucket_id = 'soru-fotograflari'),
  '{22222222-2222-2222-2222-222222222222/soru1.jpg}', 'öğrenci yalnızca kendi fotoğraflarını görür');

select lives_ok($$
  insert into public.questions (student_id, photo_path, note) values
    ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222/soru1.jpg',
     'Üslü ifadeler, 3. soru')
$$, 'öğrenci kendi sorusunu ekler');
-- authenticated id sütununa yazamaz; sorunun id'si fotoğraf yolundan bulunur ve sonraki testler için saklanır.
select set_config('test.soru_id', (select id::text from public.questions
  where photo_path = '22222222-2222-2222-2222-222222222222/soru1.jpg'), true);
select is((select status from public.questions where id = current_setting('test.soru_id')::uuid),
  'bekliyor', 'yeni soru "bekliyor" durumundadır');
select throws_ok($$
  insert into public.questions (student_id, photo_path) values
    ('55555555-5555-5555-5555-555555555555', '55555555-5555-5555-5555-555555555555/sahte.jpg')
$$, '42501', null, 'öğrenci başka öğrenci adına soru ekleyemez');
select throws_ok($$
  insert into public.questions (student_id, photo_path) values
    ('22222222-2222-2222-2222-222222222222', '55555555-5555-5555-5555-555555555555/baska.jpg')
$$, '23514', null, 'öğrenci başka öğrencinin fotoğrafını sorusuna bağlayamaz');
select throws_ok($$
  insert into public.questions (student_id, photo_path, status) values
    ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222/x.jpg', 'cevaplandi')
$$, '42501', null, 'öğrenci soru durumunu kendisi belirleyemez');
select throws_ok($$
  insert into public.questions (student_id, photo_path, note) values
    ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222/y.jpg', repeat('a', 501))
$$, '23514', null, 'not en çok 500 karakterdir');
select is((select array_agg(id)::text from public.questions),
  array[current_setting('test.soru_id')::uuid]::text, 'öğrenci yalnızca kendi sorularını görür');
select throws_ok($$ update public.questions set note = 'değişti' $$, '42501', null, 'öğrenci soruyu değiştiremez');
select throws_ok($$ delete from public.questions $$, '42501', null, 'öğrenci soruyu silemez');
select throws_ok($$
  insert into public.answers (question_id, body) values (current_setting('test.soru_id')::uuid, 'Kendi cevabım')
$$, '42501', null, 'öğrenci cevap yazamaz');
select throws_ok($$
  insert into public.tutor_assignments (tutor_id, student_id) values
    ('66666666-6666-6666-6666-666666666666', '22222222-2222-2222-2222-222222222222')
$$, '42501', null, 'öğrenci kendine gönüllü atayamaz');

-- Atanmış gönüllü (3333…) ------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select is((select array_agg(id)::text from public.questions),
  array[current_setting('test.soru_id')::uuid]::text, 'gönüllü yalnızca kendisine atanmış öğrencinin sorularını görür');
select is((select array_agg(name)::text from storage.objects where bucket_id = 'soru-fotograflari'),
  '{22222222-2222-2222-2222-222222222222/soru1.jpg}', 'gönüllü yalnızca atanmış öğrencinin fotoğraflarını görür');
select is((select count(*)::int from public.tutor_assignments), 1, 'gönüllü kendi atamasını görür');

select lives_ok($$
  insert into public.answers (question_id, body) values
    (current_setting('test.soru_id')::uuid, 'Önce tabanları eşitleyelim: 2³ · 2² = 2⁵.')
$$, 'atanmış gönüllü cevap yazar');
select is((select tutor_id::text from public.answers where question_id = current_setting('test.soru_id')::uuid),
  '33333333-3333-3333-3333-333333333333', 'cevabın yazarı oturumdaki gönüllüdür');
select is((select status from public.questions where id = current_setting('test.soru_id')::uuid),
  'cevaplandi', 'cevap eklenince soru "cevaplandi" olur');
select throws_ok($$
  insert into public.answers (question_id, body) values ('c0000000-0000-0000-0000-000000000005', 'Başka öğrenciye')
$$, '42501', null, 'gönüllü atanmadığı öğrencinin sorusuna cevap yazamaz');
select throws_ok($$
  insert into public.answers (question_id, tutor_id, body) values
    (current_setting('test.soru_id')::uuid, '66666666-6666-6666-6666-666666666666', 'Başkası adına')
$$, '42501', null, 'gönüllü başka gönüllü adına cevap yazamaz');
select throws_ok($$ update public.questions set status = 'bekliyor' $$, '42501', null,
  'gönüllü soru durumunu değiştiremez');
select throws_ok($$ update public.answers set body = 'değişti' $$, '42501', null, 'gönüllü cevabı değiştiremez');
select throws_ok($$ delete from public.answers $$, '42501', null, 'gönüllü cevabı silemez');
select throws_ok($$
  insert into storage.objects (bucket_id, name) values
    ('soru-fotograflari', '33333333-3333-3333-3333-333333333333/foto.jpg')
$$, '42501', null, 'gönüllü fotoğraf yükleyemez');
select throws_ok($$
  insert into public.tutor_assignments (tutor_id, student_id) values
    ('33333333-3333-3333-3333-333333333333', '55555555-5555-5555-5555-555555555555')
$$, '42501', null, 'gönüllü kendine öğrenci atayamaz');

-- Veli (1111…) -----------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select array_agg(id)::text from public.questions),
  array[current_setting('test.soru_id')::uuid]::text, 'veli yalnızca kendi çocuğunun sorularını görür');
select is((select count(*)::int from public.answers), 1, 'veli çocuğunun sorusuna gelen cevabı görür');
select is((select array_agg(name)::text from storage.objects where bucket_id = 'soru-fotograflari'),
  '{22222222-2222-2222-2222-222222222222/soru1.jpg}', 'veli yalnızca çocuğunun fotoğraflarını görür');
select throws_ok($$
  insert into public.questions (student_id, photo_path) values
    ('22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222/veli.jpg')
$$, '42501', null, 'veli çocuğu adına soru ekleyemez');
select is((select count(*)::int from public.tutor_assignments), 0, 'veli atama tablosunu görmez');

-- Öğrenci cevabı görür; başka aile görmez -------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.answers), 1, 'öğrenci kendi sorusuna gelen cevabı görür');

select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select is((select array_agg(id)::text from public.questions),
  '{c0000000-0000-0000-0000-000000000005}', 'başka veli yalnızca kendi çocuğunun sorusunu görür');
select is((select count(*)::int from public.answers), 0, 'başka veli elif''in cevabını görmez');

select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select is((select count(*)::int from public.questions where student_id = '22222222-2222-2222-2222-222222222222'),
  0, 'başka öğrenci elif''in sorusunu görmez');

-- Atanmamış ve beklemedeki gönüllü ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated"}', true);
select is((select count(*)::int from public.questions), 0, 'atanmamış gönüllü hiçbir soru görmez');
select is((select count(*)::int from storage.objects where bucket_id = 'soru-fotograflari'),
  0, 'atanmamış gönüllü hiçbir fotoğraf görmez');
select throws_ok($$
  insert into public.answers (question_id, body) values (current_setting('test.soru_id')::uuid, 'Atanmadan')
$$, '42501', null, 'atanmamış gönüllü cevap yazamaz');

select set_config('request.jwt.claims', '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}', true);
select is((select count(*)::int from public.questions), 0, 'hesabı beklemedeki gönüllü atanmış olsa da soru görmez');
select is((select count(*)::int from storage.objects where bucket_id = 'soru-fotograflari'),
  0, 'hesabı beklemedeki gönüllü fotoğraf görmez');
reset role;

-- Giriş yapmamış ziyaretçi -----------------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.questions $$, '42501', null, 'ziyaretçi soruları okuyamaz');
select throws_ok($$ select count(*) from public.answers $$, '42501', null, 'ziyaretçi cevapları okuyamaz');
select is((select count(*)::int from storage.objects where bucket_id = 'soru-fotograflari'),
  0, 'ziyaretçi fotoğraf göremez');
reset role;

select * from finish();
rollback;
