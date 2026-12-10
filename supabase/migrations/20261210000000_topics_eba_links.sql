-- Ünitelere EBA bağlantıları (veli geri bildirimi, hafta 5).
-- eba_url: ünitenin EBA misafir sayfası (giriş gerektirmez; video, etkinlik ve özetler).
-- eba_start_title / eba_start_url: isteğe bağlı "Buradan başla" içeriği (doğrudan açılan bir video ya da etkinlik).
-- Bağlantılar öğrenci planında href olarak basılır; bu yüzden yalnızca https://eba.gov.tr/ adresleri kabul edilir.
-- Kaynak: week5/eba.txt, kontrol tarihi 10.12.2026.

alter table public.topics
  add column eba_url         text,
  add column eba_start_title text,
  add column eba_start_url   text,
  add constraint topics_eba_url_check
    check (eba_url is null or eba_url like 'https://eba.gov.tr/%'),
  add constraint topics_eba_start_url_check
    check (eba_start_url is null or eba_start_url like 'https://eba.gov.tr/%'),
  -- Başlık ve adres birlikte vardır ya da birlikte yoktur.
  add constraint topics_eba_start_pair_check
    check ((eba_start_title is null) = (eba_start_url is null)),
  add constraint topics_eba_start_title_check
    check (eba_start_title is null or btrim(eba_start_title) <> '');

-- Üniteler ada göre eşlenir. Eşleşmeyen satır kalırsa migration durur (yazım farkı sessizce atlanmasın).
do $$
declare
  v_updated int;
begin
  update public.topics t
  set eba_url = v.eba_url,
      eba_start_title = v.start_title,
      eba_start_url = v.start_url
  from (values
    ('Çarpanlar ve Katlar',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89105%2C89129',
     'Çarpan Ağacı Kullanarak Asal Çarpanlara Ayırma',
     'https://eba.gov.tr/icerik/6a25d2a8-69a2-4a9f-89d1-1a77c101e83f?type=INTERACTIVE&outcome_id=89129&framework_id=5409'),
    ('Üslü İfadeler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89105%2C89130',
     'Tam Sayıların Pozitif ve Negatif Kuvvetleri',
     'https://eba.gov.tr/icerik/321d27fa-a7bf-4bae-8846-07b062d8549e?type=VIDEO&outcome_id=89130&framework_id=5629'),
    ('Kareköklü İfadeler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89106%2C89141',
     'Tam Kare Doğal Sayılar ve Karekökleri',
     'https://eba.gov.tr/icerik/ed12971e-94f4-4606-bc15-f7cab58ab006?type=VIDEO&outcome_id=89141&framework_id=6164'),
    ('Veri Analizi',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89106%2C89142',
     'Bilginin Gücü',
     'https://eba.gov.tr/icerik/de2d8563-6566-4ffb-93d5-472bf407b2cb?type=VIDEO&outcome_id=89142&framework_id=6378'),
    ('Basit Olayların Olma Olasılığı',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89107%2C89146',
     'Eş Olasılıklı Çıktılar',
     'https://eba.gov.tr/icerik/540f7022-5a09-4477-8ccb-1a903bf1df45?type=VIDEO&outcome_id=89146&framework_id=5894'),
    ('Cebirsel İfadeler ve Özdeşlikler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89107%2C89147',
     'Bilgisayarlar da Yorulur mu?',
     'https://eba.gov.tr/icerik/d826762c-a1c1-445b-bca7-0f427f874b39?type=VIDEO&outcome_id=89147&framework_id=5674'),
    ('Doğrusal Denklemler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89108%2C89170',
     'Birinci Dereceden Bir Bilinmeyenli Denklemler',
     'https://eba.gov.tr/icerik/d27eb5fa-4d5f-41d5-8d84-fbb95a59fbe6?type=VIDEO&outcome_id=89170&framework_id=5638'),
    ('Eşitsizlikler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89108%2C89171',
     'Eşitsizlikler',
     'https://eba.gov.tr/icerik/0433cff9-ba5d-4a37-9c79-743f0f67ecd3?type=INTERACTIVE&outcome_id=89171&framework_id=6585'),
    ('Üçgenler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89109%2C89203',
     'Üçgende Yükseklik',
     'https://eba.gov.tr/icerik/7be87aaf-73dd-4c65-9c5c-8b95ec95cc2c?type=VIDEO&outcome_id=89203&framework_id=5808'),
    ('Eşlik ve Benzerlik',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89109%2C89204',
     'Yüz Tanıma Teknolojileri',
     'https://eba.gov.tr/icerik/1eb2720c-2097-4e87-975a-44a09b11816e?type=VIDEO&outcome_id=89204&framework_id=6698'),
    ('Dönüşüm Geometrisi',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89110%2C89216',
     'Şeklin Doğruya Göre Yansıması',
     'https://eba.gov.tr/icerik/0764ba9f-2d0a-4285-a901-a8375f273f96?type=VIDEO&outcome_id=89216&framework_id=6166'),
    ('Geometrik Cisimler',
     'https://eba.gov.tr/misafir/ders-detay/2-matematik?duzey=Ortaokul&okulTuru=6&sinif=14&genelMudurluk=33&program=268-ortaokul-matematik-dersi-ogretim-programi&kazanimlar=89110%2C89217',
     'Bal Peteklerinin Hikayesi',
     'https://eba.gov.tr/icerik/87daf119-b034-4b8f-beb2-2f4d76ba59cb?type=VIDEO&outcome_id=89217&framework_id=5871')
  ) as v (title, eba_url, start_title, start_url)
  where t.title = v.title;

  get diagnostics v_updated = row_count;
  if v_updated <> 12 then
    raise exception 'EBA bağlantıları: 12 ünite bekleniyordu, % ünite eşleşti', v_updated;
  end if;
end;
$$;
