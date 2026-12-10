-- Öğrencinin rumuzu tabloda da denetlenir (profiles_student_nickname_check).
-- Önceden kural yalnızca create_child_account içindeydi; öğrenci kendi display_name alanını güncelleyerek
-- kuralı atlayabiliyordu. Seed: veli 1111…, öğrenci (elif) 2222…
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- Öğrenci olarak giriş yapmış kullanıcı (RLS güncellemeye izin verir; durduran kısıttır).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222"}', true);

select throws_ok($$ update public.profiles set display_name = 'Elif 0555' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzuna rakam (telefon numarası) yazamaz');
select throws_ok($$ update public.profiles set display_name = 'elif@ornek.com' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzuna e-posta adresi yazamaz');
select throws_ok($$ update public.profiles set display_name = 'www.ornek.com' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzuna bağlantı yazamaz');
select throws_ok($$ update public.profiles set display_name = '' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzu boş olamaz');
select throws_ok($$ update public.profiles set display_name = repeat('a', 31) where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzu 30 karakterden uzun olamaz');
select throws_ok($$ update public.profiles set display_name = ' Elif' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzu boşlukla başlayamaz');
select throws_ok($$ update public.profiles set display_name = 'Elif  Kaya' where id = auth.uid() $$,
  '23514', null, 'öğrenci rumuzunda art arda iki boşluk olamaz');

select lives_ok($$ update public.profiles set display_name = 'Mavi Kuş' where id = auth.uid() $$,
  'öğrenci rumuzunu kurala uygun bir adla değiştirebilir');
select lives_ok($$ update public.profiles set display_name = 'Ay-Işık’ın Kedisi' where id = auth.uid() $$,
  'tire, kesme işareti ve Türkçe harfler kabul edilir');

reset role;
select is((select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Ay-Işık’ın Kedisi', 'geçerli son değer kaydedildi');

-- Kısıt yetkili yazmaları da durdurur (yalnızca RLS ya da işlev denetimi değil).
select throws_ok($$ update public.profiles set display_name = 'Elif 0555'
                    where id = '22222222-2222-2222-2222-222222222222' $$,
  '23514', null, 'kural veritabanı sahibinin yazmasında da geçerli');

-- Kural yalnızca öğrencilere uygulanır: velinin adı 30 karakterden uzun olabilir.
select lives_ok($$ update public.profiles set display_name = 'Ayşe Yılmaz Kaya Demir Öztürk Şahin'
                   where id = '11111111-1111-1111-1111-111111111111' $$,
  'veli adı öğrenci rumuzu kuralına bağlı değil');

select * from finish();
rollback;
