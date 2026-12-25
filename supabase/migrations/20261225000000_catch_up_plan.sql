-- Kişisel telafi planı (hafta 7): öğrenci kaçırdığı üniteleri işaretler, bitirdiklerini "Bitirdim" ile kapatır.
--
--   topic_progress  bir öğrencinin bir üniteyle ilgili kaydı.
--                   missed       : ünite planda mı (öğrenci "kaçırdım" diye işaretledi mi)?
--                   completed_at : öğrenci "Bitirdim" dediyse zamanı; değilse null.
--   Öğrenci bir üniteyi plandan çıkarınca satır silinmez, missed false olur. Böylece yeniden eklerse
--   "Bitirdim" bilgisi kaybolmaz.
--
-- Kim ne görür: öğrenci yalnızca kendi satırlarını okur, ekler, değiştirir ve siler. Veli çocuklarının
-- satırlarını yalnızca okur (veli panelinde yalnızca yüzde gösterilir). Gönüllü hiçbir satırı görmez.

create table public.topic_progress (
  student_id   uuid not null references public.students (profile_id) on delete cascade,
  topic_id     smallint not null references public.topics (id),
  missed       boolean not null default true,
  completed_at timestamptz null,
  primary key (student_id, topic_id)
);

create index topic_progress_topic_id_idx on public.topic_progress (topic_id);

-- Satır düzeyinde güvenlik --------------------------------------------------------------------------------

alter table public.topic_progress enable row level security;

revoke all on public.topic_progress from anon, authenticated;
grant select, insert, update, delete on public.topic_progress to authenticated;

-- Öğrenci: yalnızca aktif öğrenci, yalnızca kendi satırları (dört işlem için aynı kural).
create policy "topic_progress: öğrenci kendi satırlarını okur" on public.topic_progress
  for select to authenticated
  using ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

create policy "topic_progress: öğrenci kendi satırını ekler" on public.topic_progress
  for insert to authenticated
  with check ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

create policy "topic_progress: öğrenci kendi satırını günceller" on public.topic_progress
  for update to authenticated
  using ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()))
  with check ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

create policy "topic_progress: öğrenci kendi satırını siler" on public.topic_progress
  for delete to authenticated
  using ((select private.active_role()) = 'ogrenci' and student_id = (select auth.uid()));

-- Veli: aktif veli, yalnızca kendi çocuklarının satırlarını okur (questions ile aynı yardımcı işlev).
-- Ekleme, güncelleme ve silme kuralı yoktur; RLS bunları reddeder.
create policy "topic_progress: veli çocuklarının satırlarını okur" on public.topic_progress
  for select to authenticated
  using (private.is_parent_of(student_id));
