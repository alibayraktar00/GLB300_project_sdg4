-- Gönüllünün hesabı silinince cevapları kalır (önceden cevaplar da siliniyordu ve öğrenci açıklamayı kaybediyordu).
-- answers.tutor_id artık boş olabilir: gönüllü silinince null olur; uygulama böyle cevapları
-- "Gönüllü (artık aktif değil)" olarak gösterir.
--
-- İstemci yine de yazarsız cevap ekleyemez: tutor_id sütununa yazma yetkisi yoktur (varsayılan auth.uid()) ve
-- ekleme kuralı tutor_id = auth.uid() ister.

alter table public.answers alter column tutor_id drop not null;

alter table public.answers drop constraint answers_tutor_id_fkey;
alter table public.answers
  add constraint answers_tutor_id_fkey
  foreign key (tutor_id) references public.tutors (profile_id) on delete set null;
