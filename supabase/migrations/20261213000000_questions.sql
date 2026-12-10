-- Fotoğrafla soru (docs/ihtiyaclar.md, 6. ihtiyaç; docs/gonullu-rehberi.md, 3. bölüm): ilk bölüm.
--
--   tutor_assignments  hangi gönüllü hangi öğrenciyle çalışır. Yalnızca sunucu (service_role) yazar.
--   questions          öğrencinin sorusu: fotoğraf yolu, kısa not, durum (bekliyor / cevaplandi).
--   answers            gönüllünün cevabı. Cevap eklenince soru, tetikleyiciyle "cevaplandi" olur.
--   soru-fotograflari  gizli Storage kovası. Öğrenci yalnızca kendi kimliğiyle adlanan klasöre yükler.
--
-- Kim ne görür: öğrenci kendi sorularını, veli çocuklarının sorularını, aktif gönüllü kendisine atanmış
-- öğrencilerin sorularını görür. Cevaplar ve fotoğraflar da aynı kuralla görünür. İstemci hiçbir satırı
-- değiştiremez ya da silemez.

-- Gönüllü–öğrenci ataması ---------------------------------------------------------------------------------

create table public.tutor_assignments (
  tutor_id   uuid not null references public.tutors (profile_id) on delete cascade,
  student_id uuid not null references public.students (profile_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tutor_id, student_id)
);

create index tutor_assignments_student_id_idx on public.tutor_assignments (student_id);

-- Sorular ve cevaplar -------------------------------------------------------------------------------------

create table public.questions (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (profile_id) on delete cascade,
  photo_path text not null unique,
  note       text check (char_length(note) <= 500),
  status     text not null default 'bekliyor' check (status in ('bekliyor', 'cevaplandi')),
  created_at timestamptz not null default now(),
  -- Kovadaki yol: "<öğrenci kimliği>/<dosya adı>". Öğrenci başka bir öğrencinin fotoğrafını gösteremez.
  constraint questions_photo_path_in_own_folder
    check (photo_path ~ ('^' || student_id::text || '/[A-Za-z0-9._-]{1,100}$'))
);

create index questions_student_id_created_at_idx on public.questions (student_id, created_at desc);

create table public.answers (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  tutor_id    uuid not null default auth.uid() references public.tutors (profile_id) on delete cascade,
  body        text not null check (char_length(btrim(body)) between 1 and 5000),
  created_at  timestamptz not null default now()
);

create index answers_question_id_idx on public.answers (question_id);

-- Yardımcı işlevler ---------------------------------------------------------------------------------------
-- security definer: students ve tutor_assignments tablolarını çağıranın RLS'ine takılmadan okur.

-- Oturumdaki kullanıcı bu öğrencinin velisi mi (aktif veli)?
create function private.is_parent_of(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.active_role()) = 'veli' and exists (
    select 1 from public.students s where s.profile_id = p_student and s.parent_id = (select auth.uid())
  )
$$;

-- Oturumdaki kullanıcı bu öğrenciye atanmış aktif gönüllü mü?
create function private.is_assigned_tutor(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.active_role()) = 'gonullu' and exists (
    select 1 from public.tutor_assignments a where a.student_id = p_student and a.tutor_id = (select auth.uid())
  )
$$;

-- Öğrencinin kendisi, velisi ya da atanmış gönüllüsü mü? (Sorular ve fotoğraflar için okuma kuralı.)
create function private.can_see_student(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select ((select private.active_role()) = 'ogrenci' and p_student = (select auth.uid()))
      or private.is_parent_of(p_student)
      or private.is_assigned_tutor(p_student)
$$;

revoke all on function private.is_parent_of(uuid), private.is_assigned_tutor(uuid), private.can_see_student(uuid)
  from public;
grant execute on function private.is_parent_of(uuid), private.is_assigned_tutor(uuid), private.can_see_student(uuid)
  to authenticated;

-- Cevap eklenince soru "cevaplandi" olur. İstemcinin questions üzerinde güncelleme yetkisi yoktur; durumu
-- yalnızca bu işlev değiştirir.
create function private.mark_question_answered()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.questions set status = 'cevaplandi' where id = new.question_id;
  return new;
end;
$$;

revoke all on function private.mark_question_answered() from public;

create trigger answers_mark_question_answered
  after insert on public.answers
  for each row execute function private.mark_question_answered();

-- Satır düzeyinde güvenlik --------------------------------------------------------------------------------

alter table public.tutor_assignments enable row level security;
alter table public.questions         enable row level security;
alter table public.answers           enable row level security;

revoke all on public.tutor_assignments, public.questions, public.answers from anon, authenticated;

grant select on public.tutor_assignments, public.questions, public.answers to authenticated;
-- Yalnızca bu sütunlar istemciden yazılabilir: durum ve tarih varsayılan değerini alır, cevabın yazarı oturumdur.
grant insert (student_id, photo_path, note) on public.questions to authenticated;
grant insert (question_id, body)            on public.answers   to authenticated;

-- tutor_assignments: aktif gönüllü kendi atamalarını okur. Yazma yalnızca sunucuda.
create policy "tutor_assignments: gönüllü kendi atamalarını okur" on public.tutor_assignments
  for select to authenticated
  using ((select private.active_role()) = 'gonullu' and tutor_id = (select auth.uid()));

-- questions: öğrenci, velisi ve atanmış gönüllü okur; yalnızca aktif öğrenci kendi adına soru ekler.
create policy "questions: öğrenci, velisi ve gönüllüsü okur" on public.questions
  for select to authenticated
  using (private.can_see_student(student_id));

create policy "questions: öğrenci kendi sorusunu ekler" on public.questions
  for insert to authenticated
  with check ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

-- answers: sorusu görülebilen cevap görülebilir (questions RLS'i alt sorguda da uygulanır).
create policy "answers: sorusunu görebilen okur" on public.answers
  for select to authenticated
  using (exists (select 1 from public.questions q where q.id = answers.question_id));

-- Yalnızca öğrenciye atanmış aktif gönüllü, kendi adına cevap yazar.
create policy "answers: atanmış gönüllü cevap yazar" on public.answers
  for insert to authenticated
  with check (
    tutor_id = (select auth.uid())
    and private.is_assigned_tutor((select q.student_id from public.questions q where q.id = answers.question_id))
  );

-- Storage: soru fotoğrafları ------------------------------------------------------------------------------
-- Gizli kova; yalnızca JPEG, PNG, WebP ve en çok 5 MB. Fotoğraflar kısa süreli imzalı adreslerle gösterilir.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soru-fotograflari', 'soru-fotograflari', false, 5 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp']);

-- Klasör adı (yolun ilk parçası) bir kimlik değilse kimse okuyamaz; uuid'e çevirme hatası da önlenir.
create function private.photo_folder_student(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_name, '/', 1)::uuid end
$$;

revoke all on function private.photo_folder_student(text) from public;
grant execute on function private.photo_folder_student(text) to authenticated;

-- Aktif öğrenci yalnızca "<kendi kimliği>/<dosya>" yoluna yükler (alt klasör yok).
create policy "soru-fotograflari: öğrenci kendi klasörüne yükler" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'soru-fotograflari'
    and (select private.active_role()) = 'ogrenci'
    and name ~ ('^' || (select auth.uid())::text || '/[A-Za-z0-9._-]{1,100}$')
  );

-- Öğrenci, velisi ve atanmış gönüllüsü okur (imzalı adres de bu yetkiyle üretilir). Güncelleme ve silme yok.
create policy "soru-fotograflari: öğrenci, velisi ve gönüllüsü okur" on storage.objects
  for select to authenticated
  using (bucket_id = 'soru-fotograflari' and private.can_see_student(private.photo_folder_student(name)));
