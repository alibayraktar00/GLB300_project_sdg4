-- Hesap silme (KVKK; docs/kvkk-veri.md bölüm 4). Web uygulamasında gizli anahtar yoktur; bu yüzden create_child_account
-- gibi security definer işlevler kullanılır.
--
--   delete_child_account(p_child)   aktif veli, yalnızca kendi çocuğunun hesabını siler.
--   delete_my_parent_account()      aktif veli, çocuklarının hesaplarını ve ardından kendi hesabını siler.
--
-- Yalnızca auth.users satırı silinir; profil, öğrenci kaydı, onaylar, sorular, cevaplar, telafi planı, dersler ve
-- gönüllü atamaları var olan "on delete cascade" bağlarıyla gider.
--
-- Fotoğraflar: dosyalar tablolara bağlı değildir ve SQL ile silinemez (satır silinse de dosya depoda kalır). Web
-- uygulaması önce Storage API ile çocuğun klasörünü boşaltır, sonra bu işlevleri çağırır. Klasörde dosya kaldıysa
-- işlevler FOTOGRAF_VAR hatasıyla durur ve hiçbir şey silmez: hesap silindikten sonra o dosyaları silebilecek kimse kalmaz.

create function private.has_question_photos(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from storage.objects o
    where o.bucket_id = 'soru-fotograflari' and o.name like p_student::text || '/%'
  )
$$;

-- Yalnızca aşağıdaki işlevler (sahipleri olarak) çağırır.
revoke all on function private.has_question_photos(uuid) from public, anon, authenticated;

create function public.delete_child_account(p_child uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- "is distinct from true": sonuç null ise (ör. hesap askıda) de reddedilir.
  if private.is_parent_of(p_child) is distinct from true then
    raise exception 'YETKI_YOK' using errcode = '42501';
  end if;

  if private.has_question_photos(p_child) then
    raise exception 'FOTOGRAF_VAR' using errcode = 'P0001';
  end if;

  delete from auth.users where id = p_child;
end;
$$;

create function public.delete_my_parent_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent   uuid := (select auth.uid());
  v_children uuid[];
begin
  if (select private.active_role()) is distinct from 'veli' then
    raise exception 'YETKI_YOK' using errcode = '42501';
  end if;

  -- create_child_account da bu satırı kilitler: silme sırasında yeni bir çocuk hesabı açılıp geride kalamaz.
  perform 1 from public.profiles where id = v_parent for update;

  select coalesce(array_agg(s.profile_id), '{}') into v_children
  from public.students s where s.parent_id = v_parent;

  if exists (select 1 from unnest(v_children) as c (id) where private.has_question_photos(c.id)) then
    raise exception 'FOTOGRAF_VAR' using errcode = 'P0001';
  end if;

  -- Önce çocuklar: veli önce silinseydi students satırları gider, çocukların giriş hesapları sahipsiz kalırdı.
  delete from auth.users where id = any (v_children);
  delete from auth.users where id = v_parent;
end;
$$;

revoke all on function public.delete_child_account(uuid), public.delete_my_parent_account() from public, anon;
grant execute on function public.delete_child_account(uuid), public.delete_my_parent_account() to authenticated;

-- Aktif veli yalnızca kendi çocuklarının klasöründeki fotoğrafları siler (Storage API bu yetkiyle çalışır).
create policy "soru-fotograflari: veli çocuklarının fotoğraflarını siler" on storage.objects
  for delete to authenticated
  using (bucket_id = 'soru-fotograflari' and private.is_parent_of(private.photo_folder_student(name)));
