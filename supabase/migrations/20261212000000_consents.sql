-- Velinin onaylarının kaydı (docs/kvkk-veri.md, "Eksikler" 2).
-- Önceden kayıt formundaki iki kutu ve çocuk hesabındaki açık rıza zorunluydu ama hiçbir yere yazılmıyordu.
-- Artık her onay bir satırdır: kim, hangi çocuk için (varsa), hangi metin, metnin hangi sürümü, ne zaman.
--
--   aydinlatma          veli kaydında "Aydınlatma metnini okudum, anladım"
--   kullanim_kosullari  veli kaydında "Kullanım koşullarını okudum"
--   acik_riza           çocuk hesabı açılırken "Açık rıza veriyorum" (o çocuk için)
--
-- Satırları yalnızca veritabanı işlevleri yazar (kayıt tetikleyicisi ve create_child_account). İstemci ekleyemez,
-- değiştiremez, silemez; veli yalnızca kendi satırlarını okur. Metin sürümü web uygulamasındaki
-- CONSENT_TEXT_VERSION sabitinden gelir (web/src/lib/consent.ts).

create table public.consents (
  id           uuid primary key default gen_random_uuid(),
  parent_id    uuid not null references public.profiles (id) on delete cascade,
  child_id     uuid references public.profiles (id) on delete cascade,
  kind         text not null check (kind in ('aydinlatma', 'kullanim_kosullari', 'acik_riza')),
  text_version text not null check (text_version ~ '^[a-z0-9][a-z0-9._-]{0,39}$'),
  accepted_at  timestamptz not null default now(),
  -- Açık rıza bir çocuk içindir; aydınlatma metni ve kullanım koşulları velinin kendisi içindir.
  constraint consents_child_matches_kind check ((kind = 'acik_riza') = (child_id is not null))
);

create index consents_parent_id_idx on public.consents (parent_id);
create index consents_child_id_idx on public.consents (child_id);

alter table public.consents enable row level security;

revoke all on public.consents from anon, authenticated;
grant select on public.consents to authenticated;

create policy "consents: veli kendi onaylarını okur" on public.consents
  for select to authenticated
  using (parent_id = (select auth.uid()));

-- Kayıt tetikleyicisi: veli kaydında onay sürümü zorunlu, iki onay satırı yazılır --------------------------
-- Önceki sürümle (20261113120000_signup_profile_trigger.sql) aynı; yalnızca velinin onay kayıtları eklendi.
-- Onay sürümü raw_user_meta_data.consent_version içinde gelir. Gelmezse kayıt tamamen geri alınır: onaysız veli
-- hesabı açılamaz (Supabase Auth'a formu atlayarak doğrudan istek atan da açamaz).

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role    text := new.raw_user_meta_data ->> 'role';
  v_name    text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  v_version text := btrim(coalesce(new.raw_user_meta_data ->> 'consent_version', ''));
begin
  if (new.raw_app_meta_data ->> 'profile_created_by_server') = 'true' then
    return new;
  end if;

  if v_role is null or v_role not in ('veli', 'gonullu') then
    raise exception 'Bu rolle kayıt olunamaz.' using errcode = '22023';
  end if;

  if v_name = '' then
    raise exception 'display_name zorunludur.' using errcode = '22023';
  end if;

  if v_role = 'veli' and v_version !~ '^[a-z0-9][a-z0-9._-]{0,39}$' then
    raise exception 'ONAY_YOK' using errcode = '22023';
  end if;

  insert into public.profiles (id, role, status, display_name)
  values (new.id, v_role, case v_role when 'veli' then 'aktif' else 'beklemede' end, v_name);

  if v_role = 'veli' then
    insert into public.consents (parent_id, kind, text_version) values
      (new.id, 'aydinlatma', v_version),
      (new.id, 'kullanim_kosullari', v_version);
  end if;

  return new;
end;
$$;

-- create_child_account: açık rıza sürümü zorunlu, rıza satırı hesapla aynı işlemde yazılır -----------------
-- Önceki sürümle (20261204000000_create_child_account.sql) aynı; p_consent_version parametresi ve rıza kaydı
-- eklendi. Eski üç parametreli sürüm kaldırılır: rızasız çocuk hesabı açmanın yolu kalmaz.

drop function public.create_child_account(text, text, text);

create function public.create_child_account(
  p_username text, p_password text, p_display_name text, p_consent_version text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent   uuid := (select auth.uid());
  v_username text := lower(btrim(coalesce(p_username, '')));
  v_name     text := btrim(coalesce(p_display_name, ''));
  v_version  text := btrim(coalesce(p_consent_version, ''));
  v_id       uuid := gen_random_uuid();
begin
  if (select private.active_role()) is distinct from 'veli' then
    raise exception 'YETKI_YOK' using errcode = '42501';
  end if;

  -- Açık rıza: sürüm gelmezse hesap açılmaz.
  if v_version !~ '^[a-z0-9][a-z0-9._-]{0,39}$' then
    raise exception 'RIZA_YOK' using errcode = '22023';
  end if;

  if v_username !~ '^[a-z0-9][a-z0-9._-]{2,29}$' then
    raise exception 'KULLANICI_ADI_GECERSIZ' using errcode = '22023';
  end if;

  -- Rumuz: yalnızca (Türkçe dahil) harf, tek boşluk, kesme işareti ve tire (gerçek ad ya da iletişim bilgisi yazılmasın).
  -- Aynı kural profiles_student_nickname_check kısıtında ve web/src/lib/child.ts'de.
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
  insert into public.consents (parent_id, child_id, kind, text_version) values (v_parent, v_id, 'acik_riza', v_version);

  return v_id;
end;
$$;

revoke all on function public.create_child_account(text, text, text, text) from public, anon;
grant execute on function public.create_child_account(text, text, text, text) to authenticated;
