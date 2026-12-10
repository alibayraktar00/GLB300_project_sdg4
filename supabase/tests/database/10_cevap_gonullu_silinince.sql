-- Gönüllünün hesabı silinince cevapları kalır, yazarı boş (null) olur.
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333… (elif'e atanmış).
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

select col_is_null('public', 'answers', 'tutor_id', 'answers.tutor_id boş olabilir');
select is((select confdeltype::text from pg_constraint where conname = 'answers_tutor_id_fkey'),
  'n', 'gönüllü silinince cevabın yazarı null olur (on delete set null)');

-- Soru (postgres olarak) ve gönüllünün cevabı (istemci olarak).
insert into storage.objects (bucket_id, name) values
  ('soru-fotograflari', '22222222-2222-2222-2222-222222222222/soru.jpg');
insert into public.questions (id, student_id, photo_path) values
  ('d0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
   '22222222-2222-2222-2222-222222222222/soru.jpg');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select lives_ok($$
  insert into public.answers (question_id, body) values ('d0000000-0000-0000-0000-000000000001', '1. adım: …')
$$, 'atanmış gönüllü cevap yazar');
select throws_ok($$
  insert into public.answers (question_id, tutor_id, body) values ('d0000000-0000-0000-0000-000000000001', null, 'Yazarsız')
$$, '42501', null, 'istemci yazarsız cevap ekleyemez');
reset role;

-- Yönetici gönüllünün hesabını siler (Supabase paneli: auth.users satırı silinir).
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';

select is((select count(*)::int from public.answers where question_id = 'd0000000-0000-0000-0000-000000000001'),
  1, 'gönüllü silinince cevabı silinmez');
select is((select tutor_id from public.answers where question_id = 'd0000000-0000-0000-0000-000000000001'),
  null::uuid, 'cevabın yazarı null olur');
select is((select status from public.questions where id = 'd0000000-0000-0000-0000-000000000001'),
  'cevaplandi', 'soru "cevaplandi" kalır');

-- Öğrenci ve velisi cevabı görmeye devam eder.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where tutor_id is null), 1, 'öğrenci yazarı silinmiş cevabı görür');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is((select count(*)::int from public.answers where tutor_id is null), 1, 'veli yazarı silinmiş cevabı görür');
reset role;

select * from finish();
rollback;
