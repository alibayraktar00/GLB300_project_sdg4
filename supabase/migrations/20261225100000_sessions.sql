-- Ders takvimi (hafta 7). Dersler platform dışında, Google Meet ya da Zoom bağlantısıyla yapılır; burada yalnızca
-- plan (zaman, süre, bağlantı) ve dersin yapılıp yapılmadığı saklanır.
--
--   sessions  gönüllünün bir öğrenciyle planladığı ders. status: planlandi / yapildi / yapilmadi.
--
-- Kim ne yapar:
--   - Aktif gönüllü yalnızca kendisine atanmış (tutor_assignments) öğrenci için ders ekler, kendi eklediği bu
--     dersleri görür ve yalnızca durumunu (status) değiştirir.
--   - Aktif öğrenci kendi derslerini, aktif veli çocuklarının derslerini yalnızca okur.
--   - Kimse ders silemez; dersler yalnızca öğrenci ya da gönüllü kaydı silinince (cascade) silinir.
--
-- Ayrıca: gönüllü, kendisine atanmış öğrencinin profilini (rumuzunu) okuyabilir. Ders formunda öğrenciyi seçmek
-- için gerekir; veliye çocuk eklerken "Gönüllü bu adı görür" diye zaten söylenir.

create table public.sessions (
  id               uuid primary key default gen_random_uuid(),
  tutor_id         uuid not null default auth.uid() references public.tutors (profile_id) on delete cascade,
  student_id       uuid not null references public.students (profile_id) on delete cascade,
  starts_at        timestamptz not null,
  duration_minutes int not null default 40 check (duration_minutes between 15 and 90),
  -- Bağlantı öğrenci ve veli sayfalarında href olarak basılır: yalnızca Google Meet ve Zoom adresleri.
  meeting_url      text not null check (
    char_length(meeting_url) <= 500
    and meeting_url !~ '\s'
    and meeting_url ~ '^https://(meet\.google\.com/|zoom\.us/|[a-z0-9-]+\.zoom\.us/)'
  ),
  status           text not null default 'planlandi' check (status in ('planlandi', 'yapildi', 'yapilmadi')),
  created_at       timestamptz not null default now()
);

create index sessions_student_id_starts_at_idx on public.sessions (student_id, starts_at);
create index sessions_tutor_id_starts_at_idx on public.sessions (tutor_id, starts_at);

-- Satır düzeyinde güvenlik --------------------------------------------------------------------------------

alter table public.sessions enable row level security;

revoke all on public.sessions from anon, authenticated;

grant select on public.sessions to authenticated;
-- Gönüllü yalnızca bu sütunları yazar: tutor_id oturumdur (varsayılan auth.uid()), durum "planlandi" başlar.
grant insert (student_id, starts_at, duration_minutes, meeting_url) on public.sessions to authenticated;
-- Planlandıktan sonra yalnızca durum değişir (zaman, bağlantı ve öğrenci değiştirilemez).
grant update (status) on public.sessions to authenticated;
-- delete yetkisi verilmez.

create policy "sessions: gönüllü atandığı öğrencinin dersini ekler" on public.sessions
  for insert to authenticated
  with check (tutor_id = (select auth.uid()) and private.is_assigned_tutor(student_id));

create policy "sessions: gönüllü atandığı öğrencinin derslerini okur" on public.sessions
  for select to authenticated
  using (tutor_id = (select auth.uid()) and private.is_assigned_tutor(student_id));

create policy "sessions: gönüllü ders durumunu günceller" on public.sessions
  for update to authenticated
  using (tutor_id = (select auth.uid()) and private.is_assigned_tutor(student_id))
  with check (tutor_id = (select auth.uid()) and private.is_assigned_tutor(student_id));

create policy "sessions: öğrenci kendi derslerini okur" on public.sessions
  for select to authenticated
  using ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

create policy "sessions: veli çocuklarının derslerini okur" on public.sessions
  for select to authenticated
  using (private.is_parent_of(student_id));

-- profiles: aktif gönüllü atandığı öğrencilerin profilini okur (ders formundaki rumuz için).
create policy "profiles: gönüllü atandığı öğrencileri okur" on public.profiles
  for select to authenticated
  using (private.is_assigned_tutor(id));
