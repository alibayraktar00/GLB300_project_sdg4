-- Velinin çocuk hesabı açması: public.create_child_account(kullanıcı adı, şifre, rumuz).
-- Öğrenci kendi başına kayıt olamaz (kayıt tetikleyicisi reddeder); hesabı yalnızca aktif veli, bu işlevle açar.
-- İşlev sunucu yetkisiyle (security definer) auth.users'a yazar; böylece web uygulamasına gizli anahtar gerekmez.
-- Kullanıcı adı, öğrenci girişindeki sentetik e-postaya çevrilir: <kullanıcı adı>@ogrenci.ornek.test
-- (web/src/lib/auth.ts, STUDENT_EMAIL_DOMAIN). Kurallar web/src/lib/child.ts ile aynıdır.

-- Velinin, çocuğunun hangi kullanıcı adıyla gireceğini görebilmesi için.
alter table public.students add column username text unique
  check (username ~ '^[a-z0-9][a-z0-9._-]{2,29}$');

-- Mevcut öğrenciler (ör. seed): kullanıcı adı e-postanın @ öncesidir.
update public.students s
set username = split_part(u.email, '@', 1)
from auth.users u
where u.id = s.profile_id and u.email like '%@ogrenci.ornek.test' and s.username is null;

create function public.create_child_account(p_username text, p_password text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent   uuid := (select auth.uid());
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_name     text := btrim(coalesce(p_display_name, ''));
  v_id       uuid := gen_random_uuid();
begin
  if (select private.active_role()) is distinct from 'veli' then
    raise exception 'YETKI_YOK' using errcode = '42501';
  end if;

  if v_username !~ '^[a-z0-9][a-z0-9._-]{2,29}$' then
    raise exception 'KULLANICI_ADI_GECERSIZ' using errcode = '22023';
  end if;

  -- Rumuz: yalnızca (Türkçe dahil) harf, tek boşluk, kesme işareti ve tire (gerçek ad ya da iletişim bilgisi yazılmasın).
  if char_length(v_name) not between 1 and 30 or v_name !~ '^[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]+([ ''’-][A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]+)*$' then
    raise exception 'RUMUZ_GECERSIZ' using errcode = '22023';
  end if;

  if p_password is null or char_length(p_password) not between 10 and 200
     or p_password !~ '[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]' or p_password !~ '[0-9]' then
    raise exception 'SIFRE_ZAYIF' using errcode = '22023';
  end if;

  -- Aynı anda iki istek sınırı aşmasın diye velinin satırı kilitlenir.
  perform 1 from public.profiles where id = v_parent for update;
  if (select count(*) from public.students where parent_id = v_parent) >= 5 then
    raise exception 'COCUK_SINIRI' using errcode = 'P0001';
  end if;

  begin
    -- profile_created_by_server: kayıt tetikleyicisi bu kullanıcıyı atlar; profil aşağıda eklenir.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
      v_username || '@ogrenci.ornek.test',
      extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"],"profile_created_by_server":true}', '{}', now(), now(),
      '', '', '', ''
    );
  exception when unique_violation then
    raise exception 'KULLANICI_ADI_ALINMIS' using errcode = '23505';
  end;

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', v_username || '@ogrenci.ornek.test', 'email_verified', true),
    now(), now(), now()
  );

  insert into public.profiles (id, role, status, display_name) values (v_id, 'ogrenci', 'aktif', v_name);
  insert into public.students (profile_id, parent_id, username) values (v_id, v_parent, v_username);

  return v_id;
end;
$$;

revoke all on function public.create_child_account(text, text, text) from public, anon;
grant execute on function public.create_child_account(text, text, text) to authenticated;
