-- Kişisel telafi planı: topic_progress (RLS).
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333… (elif'e atanmış).
-- İşlem içinde eklenenler (sonda rollback ile silinir):
--   başka aile: veli 4444…, çocuğu 5555… (onun bir plan satırı var)
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

insert into auth.users (id, email, raw_app_meta_data) values
  ('44444444-4444-4444-4444-444444444444', 'baska-veli@example.com',    '{"profile_created_by_server":true}'),
  ('55555555-5555-5555-5555-555555555555', 'baska-ogrenci@example.com', '{"profile_created_by_server":true}');
insert into public.profiles (id, role, status, display_name) values
  ('44444444-4444-4444-4444-444444444444', 'veli',    'aktif', 'Başka Veli'),
  ('55555555-5555-5555-5555-555555555555', 'ogrenci', 'aktif', 'Başka Öğrenci');
insert into public.students (profile_id, parent_id) values
  ('55555555-5555-5555-5555-555555555555', '44444444-4444-4444-4444-444444444444');
insert into public.topic_progress (student_id, topic_id) values
  ('55555555-5555-5555-5555-555555555555', (select id from public.topics where sort_order = 1));

-- Tablo yapısı -----------------------------------------------------------------------------------------------
select col_is_pk('public', 'topic_progress', array['student_id', 'topic_id'], 'birincil anahtar (student_id, topic_id)');
select is((select column_default from information_schema.columns
           where table_schema = 'public' and table_name = 'topic_progress' and column_name = 'missed'),
  'true', 'missed varsayılan olarak true');
select col_not_null('public', 'topic_progress', 'missed', 'missed boş olamaz');
select col_is_null('public', 'topic_progress', 'completed_at', 'completed_at boş olabilir');
select fk_ok('public', 'topic_progress', 'student_id', 'public', 'students', 'profile_id', 'student_id öğrenciye bağlı');
select fk_ok('public', 'topic_progress', 'topic_id', 'public', 'topics', 'id', 'topic_id üniteye bağlı');
select is((select relrowsecurity from pg_class where oid = 'public.topic_progress'::regclass), true, 'RLS açık');

set local role authenticated;

-- Öğrenci (elif 2222…) ---------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select lives_ok($$
  insert into public.topic_progress (student_id, topic_id)
  select '22222222-2222-2222-2222-222222222222', id from public.topics where sort_order in (2, 3)
$$, 'öğrenci kendi planına ünite ekler');
select is((select count(*)::int from public.topic_progress), 2, 'öğrenci yalnızca kendi satırlarını görür');
select lives_ok($$
  update public.topic_progress set completed_at = now()
  where topic_id = (select id from public.topics where sort_order = 2)
$$, 'öğrenci kendi ünitesini "bitirdim" yapar');
select is((select count(*)::int from public.topic_progress where completed_at is not null), 1,
  'bitirme zamanı kaydedilir');
select lives_ok($$
  update public.topic_progress set missed = false where topic_id = (select id from public.topics where sort_order = 3)
$$, 'öğrenci üniteyi planından çıkarır');
select throws_ok($$
  insert into public.topic_progress (student_id, topic_id) values
    ('55555555-5555-5555-5555-555555555555', (select id from public.topics where sort_order = 4))
$$, '42501', null, 'öğrenci başka öğrencinin planına ünite ekleyemez');
select throws_ok($$
  update public.topic_progress set student_id = '55555555-5555-5555-5555-555555555555'
$$, '42501', null, 'öğrenci kendi satırını başka öğrenciye aktaramaz');

-- Başka öğrencinin satırı görünmez; güncelleme ve silme ona dokunmaz.
update public.topic_progress set completed_at = now() where student_id = '55555555-5555-5555-5555-555555555555';
delete from public.topic_progress where student_id = '55555555-5555-5555-5555-555555555555';
select lives_ok($$
  delete from public.topic_progress where topic_id = (select id from public.topics where sort_order = 3)
$$, 'öğrenci kendi satırını siler');
select is((select count(*)::int from public.topic_progress), 1, 'silinen satır öğrencinin listesinden çıkar');

-- Veli (1111…) -----------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select array_agg(student_id)::text from public.topic_progress),
  '{22222222-2222-2222-2222-222222222222}', 'veli yalnızca kendi çocuğunun satırlarını görür');
select throws_ok($$
  insert into public.topic_progress (student_id, topic_id) values
    ('22222222-2222-2222-2222-222222222222', (select id from public.topics where sort_order = 5))
$$, '42501', null, 'veli çocuğunun planına ünite ekleyemez');
update public.topic_progress set completed_at = null;
delete from public.topic_progress;
reset role;
select is((select count(*)::int from public.topic_progress
           where student_id = '22222222-2222-2222-2222-222222222222' and completed_at is not null),
  1, 'veli çocuğunun "bitirdim" bilgisini değiştiremez');
select is((select count(*)::int from public.topic_progress where student_id = '22222222-2222-2222-2222-222222222222'),
  1, 'veli çocuğunun satırını silemez');
set local role authenticated;

-- Başka veli (4444…) -----------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);

select is((select array_agg(student_id)::text from public.topic_progress),
  '{55555555-5555-5555-5555-555555555555}', 'başka veli yalnızca kendi çocuğunun satırını görür');
select is((select count(*)::int from public.topic_progress where student_id = '22222222-2222-2222-2222-222222222222'),
  0, 'başka veli elif''in planını görmez');
update public.topic_progress set completed_at = now() where student_id = '22222222-2222-2222-2222-222222222222';
delete from public.topic_progress where student_id = '22222222-2222-2222-2222-222222222222';

-- Başka öğrenci (5555…) --------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select is((select count(*)::int from public.topic_progress where student_id = '22222222-2222-2222-2222-222222222222'),
  0, 'başka öğrenci elif''in planını görmez');

-- Atanmış gönüllü (3333…) ------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select is((select count(*)::int from public.topic_progress), 0, 'gönüllü, atanmış olsa da hiçbir plan satırı görmez');
select throws_ok($$
  insert into public.topic_progress (student_id, topic_id) values
    ('22222222-2222-2222-2222-222222222222', (select id from public.topics where sort_order = 6))
$$, '42501', null, 'gönüllü plan satırı ekleyemez');
update public.topic_progress set missed = false;
delete from public.topic_progress;
reset role;

-- Başka veli, başka öğrenci ve gönüllü elif'in satırına dokunamadı; başka öğrencinin satırı da yerinde.
select is((select count(*)::int from public.topic_progress
           where student_id = '22222222-2222-2222-2222-222222222222' and missed and completed_at is not null),
  1, 'başkalarının güncelleme ve silme denemeleri elif''in satırını değiştirmez');
select is((select count(*)::int from public.topic_progress
           where student_id = '55555555-5555-5555-5555-555555555555' and completed_at is null),
  1, 'elif başka öğrencinin satırını değiştiremez ve silemez');

-- Hesabı aktif olmayan öğrenci -------------------------------------------------------------------------------
update public.profiles set status = 'askida' where id = '22222222-2222-2222-2222-222222222222';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.topic_progress), 0, 'askıdaki öğrenci kendi planını göremez');
select throws_ok($$
  insert into public.topic_progress (student_id, topic_id) values
    ('22222222-2222-2222-2222-222222222222', (select id from public.topics where sort_order = 7))
$$, '42501', null, 'askıdaki öğrenci ünite ekleyemez');
reset role;

-- Öğrenci silinince planı da silinir ---------------------------------------------------------------------------
delete from public.students where profile_id = '55555555-5555-5555-5555-555555555555';
select is((select count(*)::int from public.topic_progress where student_id = '55555555-5555-5555-5555-555555555555'),
  0, 'öğrenci kaydı silinince plan satırları da silinir');

-- Giriş yapmamış ziyaretçi -----------------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.topic_progress $$, '42501', null, 'ziyaretçi plan satırlarını okuyamaz');
reset role;

select * from finish();
rollback;
