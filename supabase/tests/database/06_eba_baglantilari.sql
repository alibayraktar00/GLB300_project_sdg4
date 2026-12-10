-- EBA bağlantıları: 12 ünitenin hepsinde EBA sayfası ve "Buradan başla" içeriği var; yalnızca eba.gov.tr kabul edilir.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

select has_column('public', 'topics', 'eba_url', 'topics.eba_url var');
select col_is_null('public', 'topics', 'eba_start_url', 'topics.eba_start_url boş olabilir');

select is(
  (select count(*)::int from public.topics where eba_url like 'https://eba.gov.tr/misafir/%'),
  12, '12 ünitenin hepsinde EBA misafir sayfası var');
select is(
  (select count(*)::int from public.topics where eba_start_title is not null and eba_start_url like 'https://eba.gov.tr/icerik/%'),
  12, '12 ünitenin hepsinde "Buradan başla" içeriği var');

-- Aktif öğrenci bağlantıları okuyabilir (tablo düzeyi okuma yetkisi yeni sütunları da kapsar).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);
select is(
  (select eba_start_title from public.topics where title = 'Veri Analizi'),
  'Bilginin Gücü', 'aktif öğrenci EBA başlığını okur');
reset role;

-- Kısıtlar: yalnızca https://eba.gov.tr/ adresi; başlık ve adres birlikte.
select throws_ok(
  $$update public.topics set eba_url = 'javascript:alert(1)' where sort_order = 1$$,
  '23514', null, 'eba.gov.tr dışı adres reddedilir');
select throws_ok(
  $$update public.topics set eba_start_title = null where sort_order = 1$$,
  '23514', null, 'adres varken başlık boş bırakılamaz');

select * from finish();
rollback;
