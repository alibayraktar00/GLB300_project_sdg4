-- Öğrencinin rumuzu (profiles.display_name) için kural artık tablonun kendisinde.
-- Önceden kural yalnızca create_child_account içinde denetleniyordu. Giriş yapmış öğrenci ise kendi display_name
-- alanını güncelleyebildiği için (grant update (display_name)) kuralı atlayabiliyordu (docs/kvkk-veri.md).
--
-- Kural create_child_account'takiyle aynıdır: 1–30 karakter; yalnızca (Türkçe dahil) harf, harf grupları arasında
-- tek boşluk, kesme işareti ya da tire. Rakam, @, nokta, bağlantı yazılamaz (gerçek ad ya da iletişim bilgisi
-- yazılmasın). Yalnızca öğrenci profillerine uygulanır: veli ve gönüllü adlarının kuralları başkadır.
--
-- create_child_account kendi denetimini korur: geçersiz rumuzda yine anlaşılır RUMUZ_GECERSIZ hatasını verir.
-- Bu kısıt, o işlev dışında yapılan her yazmayı (öğrencinin kendi güncellemesi, elle eklenen satır) durdurur;
-- ihlalde hata kodu 23514 (check_violation) olur.
--
-- Kural bir yardımcı işleve değil, doğrudan kısıta yazıldı: kısıttaki işlevler yazan kullanıcının yetkisiyle
-- çalışır, böylece authenticated rolüne ek yetki vermek gerekmez.
-- Kuralı değiştirirken create_child_account'u ve web/src/lib/child.ts'yi de güncelleyin.

alter table public.profiles
  add constraint profiles_student_nickname_check
  check (
    role <> 'ogrenci'
    or (
      char_length(display_name) between 1 and 30
      and display_name ~ '^[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]+([ ''’-][A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]+)*$'
    )
  );
