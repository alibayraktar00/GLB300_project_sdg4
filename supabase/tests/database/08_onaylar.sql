-- Velinin onay kayıtları (public.consents).
-- Seed: veli 1111…, onun çocuğu elif 2222…, gönüllü 3333…; seed velisinin onay kaydı yoktur (tetikleyiciyi atlar).
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Veli kaydı: iki onay satırı yazılır ------------------------------------------------------------------------
select lives_ok($$
  insert into auth.users (id, email, raw_user_meta_data) values
    ('b0000000-0000-0000-0000-000000000001', 'onayli-veli@example.com',
     '{"role":"veli","display_name":"Onaylı Veli","consent_version":"2026-12-taslak"}')
$$, 'onay sürümüyle veli kayıt olabilir');
select is((select string_agg(kind || '/' || text_version || '/' || coalesce(child_id::text, '-'), ',' order by kind)
           from public.consents where parent_id = 'b0000000-0000-0000-0000-000000000001'),
  'aydinlatma/2026-12-taslak/-,kullanim_kosullari/2026-12-taslak/-',
  'veli kaydında aydınlatma metni ve kullanım koşulları onayı sürümüyle kaydedilir');

select throws_ok($$
  insert into auth.users (id, email, raw_user_meta_data) values
    ('b0000000-0000-0000-0000-000000000002', 'onaysiz-veli@example.com', '{"role":"veli","display_name":"Onaysız Veli"}')
$$, '22023', 'ONAY_YOK', 'onay sürümü olmadan veli kayıt olamaz');
select throws_ok($$
  insert into auth.users (id, email, raw_user_meta_data) values
    ('b0000000-0000-0000-0000-000000000003', 'bozuk-surum@example.com',
     '{"role":"veli","display_name":"Bozuk Sürüm","consent_version":"Taslak 1"}')
$$, '22023', 'ONAY_YOK', 'biçimi bozuk onay sürümüyle veli kayıt olamaz');
select is((select count(*)::int from auth.users where id in (
    'b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003')),
  0, 'onaysız kayıt auth.users''a da yazılmaz');

-- Gönüllü kaydı şimdilik onay satırı yazmaz (gönüllü kayıt sayfası henüz yok).
select lives_ok($$
  insert into auth.users (id, email, raw_user_meta_data) values
    ('b0000000-0000-0000-0000-000000000004', 'gonullu2@example.com', '{"role":"gonullu","display_name":"Yeni Gönüllü"}')
$$, 'gönüllü kaydı onay sürümü istemez');
select is((select count(*)::int from public.consents where parent_id = 'b0000000-0000-0000-0000-000000000004'),
  0, 'gönüllü kaydında onay satırı yazılmaz');

-- Çocuk hesabı: açık rıza satırı hesapla birlikte yazılır --------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111"}', true);

select lives_ok($$ select public.create_child_account('riza.cocuk', 'sifre12345', 'Rıza Kuşu', '2026-12-taslak') $$,
  'veli açık rıza sürümüyle çocuk hesabı açar');
select throws_ok($$ select public.create_child_account('rizasiz.bir', 'sifre12345', 'Rızasız', null) $$,
  '22023', 'RIZA_YOK', 'rıza sürümü olmadan çocuk hesabı açılamaz');
select throws_ok($$ select public.create_child_account('rizasiz.iki', 'sifre12345', 'Rızasız', '  ') $$,
  '22023', 'RIZA_YOK', 'boş rıza sürümüyle çocuk hesabı açılamaz');
select throws_ok($$ select public.create_child_account('eski.imza', 'sifre12345', 'Eski') $$,
  '42883', null, 'rızasız eski üç parametreli işlev artık yok');

-- Veli yalnızca kendi satırlarını görür: kendi çocuğu için tek açık rıza; başka velinin (b…01) iki satırı görünmez.
select is((select count(*)::int from public.consents), 1, 'veli yalnızca kendi onay satırlarını görür');
select is((select count(*)::int from public.consents c join public.students s on s.profile_id = c.child_id
           where s.username = 'riza.cocuk' and c.kind = 'acik_riza' and c.text_version = '2026-12-taslak'
             and c.parent_id = '11111111-1111-1111-1111-111111111111'),
  1, 'açık rıza satırı velinin ve yeni çocuğun hesabına bağlıdır');

-- İstemci yazamaz, değiştiremez, silemez.
select throws_ok($$ insert into public.consents (parent_id, kind, text_version)
                    values ('11111111-1111-1111-1111-111111111111', 'aydinlatma', '2026-12-taslak') $$,
  '42501', null, 'veli onay satırı ekleyemez');
select throws_ok($$ update public.consents set text_version = 'baska' $$,
  '42501', null, 'veli onay satırını değiştiremez');
select throws_ok($$ delete from public.consents $$,
  '42501', null, 'veli onay satırını silemez');

-- Öğrenci ve gönüllü hiçbir onay satırı görmez.
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
select is((select count(*)::int from public.consents), 0, 'öğrenci onay satırlarını görmez');
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333"}', true);
select is((select count(*)::int from public.consents), 0, 'gönüllü onay satırlarını görmez');
reset role;

set local role anon;
select throws_ok($$ select count(*) from public.consents $$, '42501', null, 'giriş yapmamış ziyaretçi okuyamaz');
reset role;

-- Tablo kuralı: açık rıza bir çocuk içindir, diğer onaylar velinin kendisi içindir.
select throws_ok($$ insert into public.consents (parent_id, kind, text_version)
                    values ('11111111-1111-1111-1111-111111111111', 'acik_riza', '2026-12-taslak') $$,
  '23514', null, 'çocuğu belirtilmeyen açık rıza kaydedilemez');
select throws_ok($$ insert into public.consents (parent_id, child_id, kind, text_version)
                    values ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
                            'aydinlatma', '2026-12-taslak') $$,
  '23514', null, 'aydınlatma onayı bir çocuğa bağlanamaz');

select * from finish();
rollback;
