/**
 * Türkçe arayüz metinleri (plan 3.8). Metinler bileşenlere gömülmez, buradan alınır.
 * Flutter sürümündeki `app_tr.arb` metinleri buraya taşındı.
 *
 * Yazım kuralları (docs/tasarim-sistemi.md 11): ünlem işareti yok; baskı ve suçlama yok; hata mesajı edilgen
 * ve nötr; öğrenci metinlerinde hastalık, engel, tedavi, sağlık sözcüğü geçmez. Yasal metinler bu kuralın
 * bilinçli istisnasıdır; anahtarları `legal` ile başlar ve yalnızca yasal ekranlarda (velinin rıza ekranı,
 * gizlilik ve çerez sayfaları) gösterilir (tests/tasarim-kurallari.test.ts denetler).
 */
export const tr = {
  appName: 'Eğitim Köprüsü',
  skipLink: 'İçeriğe geç',

  home: {
    title: 'Eğitim Köprüsü',
    description:
      'Derslerine ara vermek zorunda kalan öğrenciler için kişiye özel çalışma planı ve gönüllü üniversite öğrencilerinden birebir destek.',
    chooseTitle: 'Başlayalım',
    guardian: { title: 'Veliyim', subtitle: 'Hesap açar, çocuğumun hesabını oluştururum.' },
    volunteer: { title: 'Gönüllüyüm', subtitle: 'Üniversite öğrencisi olarak destek vermek isterim.' },
    student: { title: 'Öğrenciyim', subtitle: 'Velimin verdiği kullanıcı adıyla giriş yaparım.' },
    studentNote: 'Öğrenci hesabını veli açar. Kullanıcı adı ve şifre veliden alınır.',
    howTitle: 'Nasıl çalışır',
    steps: [
      { icon: 'family_restroom', title: 'Veli hesap açar', text: 'Çocuğun hesabını veli oluşturur. Veli, çocuğunun gönderdiği soruları, aldığı cevapları ve ders geçmişini görebilir.' },
      { icon: 'wb_twilight', title: 'Kişisel telafi planı', text: 'Derslere ara verilen haftalarda işlenen konulardan, çocuğa özel kısa günlük hedefler çıkar.' },
      { icon: 'info', title: 'Soru sor, cevap al', text: 'Anlaşılmayan soru fotoğrafla gönderilir; gönüllü adım adım açıklar.' },
      { icon: 'play_arrow', title: 'Birebir ders', text: 'Aynı gönüllüyle, velinin onayıyla planlanan kısa görüntülü dersler.' },
    ],
    safetyTitle: 'Güvenli ve ücretsiz',
    safety: [
      { icon: 'check_circle', title: 'Güvenli iletişim', text: 'Tüm yazışmalar platform üzerinden yapılır. Görüntülü dersler için Google Meet veya Zoom bağlantıları kullanılabilir. Telefon numarası ve sosyal medya hesapları paylaşılmaz.' },
      { icon: 'family_restroom', title: 'Velinin gözü üzerinde', text: 'Veli soruları, cevapları ve ders geçmişini görür; derse istediği an katılabilir.' },
      { icon: 'volunteer_activism', title: 'Ücretsiz, reklamsız', text: 'Platform ücretsizdir. Reklam ve izleme yoktur.' },
    ],
    galleryLink: 'Bileşen galerisi (geliştirici)',
  },

  /** Veli geri bildirimiyle eklenen açıklamalar: açılış sayfasında ve velinin Dersler sayfasında gösterilir. */
  lessonInfo: {
    videoTitle: 'Görüntülü dersler nasıl yapılır?',
    videoText:
      'Dersler Google Meet veya Zoom üzerinden yapılır. Ders saati belirlendiğinde bağlantı platformdaki "Dersler" sayfasında görünür. Ekstra bir program kurmana gerek yok, bağlantıya tıklayarak derse katılabilirsin. Dersler yaklaşık 30–40 dakika sürer ve velinin izni olmadan kayıt altına alınmaz.',
    guardianJoinTitle: 'Veli derse nasıl katılır?',
    guardianJoinText:
      'Çocuğunun ders bağlantısını kendi "Dersler" sayfanda da görebilirsin. İlk derse velinin katılması gerekir. Sonraki derslere de istersen aynı bağlantı üzerinden katılabilirsin.',
    volunteerTitle: 'Gönüllüler nasıl seçilir?',
    volunteerText:
      'Gönüllüler üniversite öğrencilerinden oluşur ve başvuru sırasında üniversite e-posta adreslerini kullanırlar. Başvurular, öğrenci belgeleri proje ekibi tarafından kontrol edilene kadar beklemede kalır. Onay almayan gönüllüler hiçbir öğrenciyle eşleştirilmez. Ayrıca gönüllülerin, çocuklarla iletişim kurallarını anlatan kısa bir rehberi okuması gerekir.',
  },

  guardianLessons: {
    emptyTitle: 'Henüz planlanmış ders yok',
    emptyBody: 'Ders saati belirlendiğinde bağlantı burada görünür.',
    upcomingTitle: 'Yaklaşan dersler',
    loadError: 'Dersler şu anda yüklenemedi. Sayfayı yenileyip tekrar dene.',
    helpTitle: 'Dersler hakkında',
  },

  /** Ders kartı: gönüllü, öğrenci ve veli sayfalarında ortak. */
  sessionCard: {
    duration: (minutes: number) => `${minutes} dakika`,
    join: 'Derse katıl',
    openLink: 'Ders bağlantısını aç',
    /** Yalnızca ekran okuyucu: tekrar eden bağlantı adlarını ders zamanıyla ayırır ve yeni sekmeyi bildirir. */
    linkContext: (when: string) => `(${when}, yeni sekmede açılır)`,
    student: (name: string) => `Öğrenci: ${name}`,
    status: { planlandi: 'Planlandı', yapildi: 'Yapıldı', yapilmadi: 'Yapılmadı' },
  },

  studentToday: {
    sessionsTitle: 'Yaklaşan derslerin',
    sessionsEmpty: 'Planlanmış ders yok. Gönüllün ders planlayınca burada görünecek.',
    loadError: 'Dersler şu anda yüklenemedi. Biraz sonra tekrar deneyebilirsin.',
  },

  /** Bugün sayfasındaki günlük hedef. Cevap kaydedilmez ve sunucuya gönderilmez (DailyGoalSection). */
  dailyGoal: {
    title: 'Bugünkü hedefin',
    unit: (title: string) => `Sıradaki ünite: ${title}`,
    question: 'Bugün nasıl hissediyorsun?',
    questionHelp: 'Seçince hedefin aşağıda görünür. Cevabın kaydedilmez.',
    good: {
      choice: 'İyiyim',
      title: 'Yaklaşık 1 saat, 3 küçük adım',
      watch: "Konuyu EBA'da izle (yaklaşık 25 dakika).",
      solve: 'Bu üniteden birkaç soru çöz (yaklaşık 25 dakika).',
      ask: 'Takıldığın bir soru olursa fotoğrafını gönder (yaklaşık 10 dakika).',
      askLink: 'Sorularım sayfasını aç',
      note: 'Adımlar arasında mola verebilirsin. Üniteyi bitirince Plan sayfasında işaretleyebilirsin.',
    },
    tired: {
      choice: 'Bugün yorgunum',
      title: '5 dakikalık tekrar',
      review: "EBA'da bu ünitenin özetine 5 dakika göz at.",
      enough: 'Bugün için bu kadarı yeter. Dinlenmek de çalışmanın bir parçası.',
    },
    noPlan: 'Günlük hedefin planından oluşur. Önce kaçırdığın üniteleri seçelim.',
    noPlanLink: 'Planımı oluştur',
    finished: 'Tebrikler, planındaki bütün üniteleri bitirdin. Emeğinle gurur duyabilirsin.',
    finishedLink: 'Planıma bak',
    loadError: 'Hedefin şu anda yüklenemedi. Biraz sonra tekrar deneyebilirsin.',
  },

  tutorSessions: {
    title: 'Dersler',
    intro: 'Sana atanmış öğrencilerle ders planla. Dersler Google Meet ya da Zoom bağlantısıyla yapılır.',
    formTitle: 'Yeni ders',
    student: 'Öğrenci',
    studentPlaceholder: 'Öğrenci seç',
    date: 'Tarih',
    time: 'Saat',
    timeHelp: 'Türkiye saatiyle.',
    duration: 'Süre (dakika)',
    durationHelp: '15 ile 90 dakika arası.',
    link: 'Ders bağlantısı',
    linkHelp: 'Google Meet ya da Zoom bağlantısı; https:// ile başlar.',
    submit: 'Dersi ekle',
    sending: 'Ekleniyor',
    sent: 'Ders eklendi.',
    noStudentsTitle: 'Henüz atanmış öğrencin yok',
    noStudentsMessage: 'Sana bir öğrenci atanınca buradan ders planlayabilirsin.',
    upcomingTitle: 'Yaklaşan dersler',
    upcomingEmpty: 'Yaklaşan ders yok.',
    pastTitle: 'Geçmiş dersler',
    pastEmpty: 'Geçmiş ders yok.',
    attendance: (done: number, total: number, percent: string) => `Katılım: ${done} / ${total} ders (${percent})`,
    attendanceNone: 'Katılım: henüz işaretlenmiş ders yok',
    statusQuestion: 'Ders yapıldı mı?',
    markDone: 'Yapıldı',
    markMissed: 'Yapılmadı',
    errors: {
      studentRequired: 'Bir öğrenci seçilmeli.',
      dateInvalid: 'Geçerli bir tarih seçilmeli.',
      timeInvalid: 'Geçerli bir saat seçilmeli.',
      inPast: 'Ders zamanı ileri bir tarih ve saat olmalı.',
      durationInvalid: 'Süre 15 ile 90 dakika arasında bir tam sayı olmalı.',
      linkInvalid: 'Bağlantı https://meet.google.com/ ya da https://zoom.us/ ile başlamalı.',
      notAllowed: 'Bu öğrenci için ders eklenemiyor.',
      unavailable: 'Ders şu anda kaydedilemiyor. Biraz sonra tekrar deneyebilirsin.',
    },
  },

  auth: {
    loginTitle: 'Giriş yap',
    loginIntro: 'Veli ve gönüllüler e-posta adresiyle giriş yapar.',
    studentTitle: 'Öğrenci girişi',
    studentIntro: 'Velinin verdiği kullanıcı adı ve şifreyle giriş yapılır.',
    studentHelpTitle: 'Nasıl giriş yaparım?',
    studentHelpItems: [
      'Hesabını velin oluşturur. Kullanıcı adını ve şifreni sana velin verir.',
      'Kendi kullanıcı adın ve şifrenle girersin; velinin e-postası ve şifresiyle girmezsin.',
      'Şifreni kimseyle paylaşma.',
      'Site telefondan da açılır. Sorulardaki fotoğraflar gönderilmeden önce küçültülür, böylece daha az internet harcar.',
    ],
    email: 'E-posta adresi',
    username: 'Kullanıcı adı',
    password: 'Şifre',
    remember: 'Bu cihazda oturumum açık kalsın',
    rememberHelp: 'Bu cihaz başkaları tarafından da kullanılıyorsa bu kutuyu işaretleme. Aksi hâlde hesabın açık kalabilir (en fazla 30 gün).',
    submit: 'Giriş yap',
    studentLink: 'Öğrenciyim',
    adultLink: 'Veli ya da gönüllü girişi',
    signupPrompt: 'Veli hesabı aç',
    signOut: 'Çıkış yap',
    confirmFailed: 'Doğrulama bağlantısı geçersiz ya da süresi dolmuş. Hesabın doğrulandıysa giriş yapabilirsin.',
    statusTitle: 'Hesabın henüz aktif değil',
    statusBody: 'Hesabın henüz kullanıma açılmadı. Açılması için velinle veya proje yöneticisiyle iletişime geç.',
    welcome: (name: string) => `Hoş geldin, ${name}`,
    comingSoonTitle: 'Bu bölüm henüz hazır değil',
    comingSoonBody: 'Çok yakında burada olacak.',
    errors: {
      invalid: 'Bilgiler eşleşmedi. Yazdıklarını kontrol edip tekrar dene.',
      invalidEmailLogin: 'Bilgiler eşleşmedi. E-posta adresini ve şifreni kontrol edip tekrar dene.',
      invalidStudentLogin: 'Bilgiler eşleşmedi. Kullanıcı adını ve şifreni kontrol edip tekrar dene.',
      emailRequired: 'E-posta adresi yazılmalı.',
      emailInvalid: 'E-posta adresi geçerli görünmüyor.',
      usernameRequired: 'Kullanıcı adı yazılmalı.',
      passwordRequired: 'Şifre yazılmalı.',
      unavailable: 'Şu anda giriş yapılamıyor. Biraz bekleyip tekrar dene.',
    },
  },

  signup: {
    title: 'Veli hesabı aç',
    intro: 'Çocuğun hesabını sen açarsın. Önce kendi hesabını oluşturalım.',
    name: 'Adın',
    nameHelp: 'Sana nasıl hitap edeceğimizi bilmemiz için.',
    password: 'Şifre',
    passwordHelp: 'En az 10 karakter; harf ve rakam içermeli.',
    readNotice: 'Aydınlatma metnini okudum, anladım',
    readTerms: 'Kullanım koşullarını okudum',
    noticeLink: 'Aydınlatma metnini oku (yeni sekmede açılır)',
    termsLink: 'Kullanım koşullarını oku (yeni sekmede açılır)',
    submit: 'Devam et',
    otpTitle: 'E-postanı doğrula',
    otpIntro: 'E-posta adresine 6 haneli bir kod gönderildi. Kodu yazınca hesabın açılır.',
    otpLabel: 'Doğrulama kodu',
    otpSubmit: 'Hesabı aç',
    loginLink: 'Zaten hesabım var',
    checkEmailTitle: 'E-postanı kontrol et',
    checkEmailBody: (email: string) =>
      `${email} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca hesabın açılır ve panele geçersin.`,
    errors: {
      nameRequired: 'Adın yazılmalı.',
      nameInvalid: 'Ad yalnızca harf, boşluk, kesme işareti ve tire içerebilir.',
      passwordShort: 'Şifre en az 10 karakter olmalı.',
      passwordWeak: 'Şifre hem harf hem rakam içermeli.',
      notRead: 'Devam etmek için metni okuduğunu işaretlemelisin.',
      codeInvalid: 'Kod 6 haneli bir sayı olmalı.',
      codeWrong: 'Kod doğru değil ya da süresi dolmuş. Yeni kod istenebilir.',
      unavailable: 'Kayıt şu anda yapılamıyor. Biraz sonra tekrar denenebilir.',
    },
  },

  guardianPanel: {
    childrenTitle: 'Çocuklarım',
    emptyTitle: 'Henüz çocuk hesabı yok',
    emptyBody: 'Çocuğunun giriş yapabilmesi için önce onun hesabını oluştur.',
    childLine: (grade: number, username: string | null) =>
      username ? `${grade}. sınıf · Kullanıcı adı: ${username}` : `${grade}. sınıf`,
    loadError: 'Çocuk listesi şu anda yüklenemedi. Sayfayı yenileyip tekrar dene.',
    /** Yalnızca yüzde gösterilir; hangi ünitenin ne zaman bittiği gösterilmez (öğrenci geri bildirimi, hafta 7). */
    planProgress: (percent: string) => `Plan ilerlemesi: ${percent}`,
    planNotStarted: 'Plan ilerlemesi: henüz plan oluşturulmadı',
  },

  /** Hesap silme (veli paneli). Listeler veritabanındaki cascade bağlarıyla aynı olmalı (docs/kvkk-veri.md bölüm 4). */
  accountDeletion: {
    confirmWord: 'SİL',
    confirmLabel: 'Onaylamak için SİL yaz',
    irreversible: 'Bu işlem geri alınamaz.',
    deleting: 'Siliniyor',
    child: {
      title: 'Çocuğun hesabını sil',
      /** Yalnızca ekran okuyucu: birden çok çocukta düğmeleri ayırır. */
      context: (nickname: string) => `(${nickname})`,
      lead: (nickname: string) => `${nickname} için şunlar silinir:`,
      items: [
        'Giriş hesabı: kullanıcı adı ve şifre',
        'Rumuzu ve öğrenci kaydı',
        'Gönderdiği bütün soru fotoğrafları',
        'Soruları, notları ve gönüllülerin cevapları',
        'Telafi planı ve ilerlemesi',
        'Planlanmış ve geçmiş ders kayıtları',
        'Gönüllüyle eşleşmesi',
        'Bu çocuk için verdiğin açık rızanın kaydı',
      ],
      submit: 'Hesabı kalıcı olarak sil',
      success: 'Çocuğun hesabı ve verileri silindi.',
    },
    parent: {
      title: 'Hesabımı sil',
      lead: 'Hesabını silersen şunlar silinir:',
      items: [
        'Kendi hesabın: adın, e-posta adresin ve şifren',
        'Verdiğin onayların kayıtları',
        'Bütün çocuklarının giriş hesapları, rumuzları ve öğrenci kayıtları',
        'Çocuklarının gönderdiği bütün soru fotoğrafları',
        'Çocuklarının soruları, notları ve gönüllülerin cevapları',
        'Çocuklarının telafi planları, ders kayıtları ve gönüllü eşleşmeleri',
      ],
      submit: 'Hesabımı kalıcı olarak sil',
      success: 'Hesabınız ve çocuklarınızın verileri silindi.',
    },
    errors: {
      confirm: 'Silmek için kutuya SİL yazılmalı.',
      photos:
        'Fotoğrafların tamamı silinemedi, bu yüzden hesap silinmedi. Bazı fotoğraflar silinmiş olabilir. Biraz sonra tekrar dene.',
      account: 'Fotoğraflar silindi ama hesap silinemedi. Biraz sonra tekrar dene.',
      unavailable: 'Silme işlemi tamamlanamadı. Sayfayı yenileyip tekrar dene.',
    },
  },

  volunteer: {
    title: 'Gönüllü başvurusu',
    intro:
      'Üniversite öğrencisi olarak ders desteği vermek için başvurabilirsin. Başvuru birkaç adımdır; ilk adımda hesabını açıyoruz.',
    givenName: 'Adın',
    familyName: 'Soyadın',
    nameHelp: 'Öğrencilere yalnızca adın ve soyadının baş harfi gösterilir.',
    email: 'Üniversite e-posta adresi',
    emailHelp: 'Adres edu.tr ile bitmeli.',
    university: 'Üniversite',
    department: 'Bölüm',
    classYear: 'Sınıf',
    classYearOption: (year: number) => `${year}. sınıf`,
    readNotice: 'Gönüllü aydınlatma metnini okudum, anladım',
    readTerms: 'Kullanım koşullarını okudum',
    submit: 'Devam et',
    otpTitle: 'E-postanı doğrula',
    otpIntro: 'Üniversite e-posta adresine 6 haneli bir kod gönderildi. Kodu yazınca başvurun kaydedilir.',
    otpSubmit: 'Başvuruyu kaydet',
    errors: {
      givenNameRequired: 'Adın yazılmalı.',
      familyNameRequired: 'Soyadın yazılmalı.',
      nameInvalid: 'Yalnızca harf, boşluk, kesme işareti ve tire yazılabilir.',
      emailNotEdu: 'Gönüllü olmak için edu.tr uzantılı üniversite e-postası gerekli.',
      universityRequired: 'Üniversite yazılmalı.',
      universityInvalid: 'Üniversite adı yalnızca harf, boşluk, kesme işareti ve tire içerebilir.',
      departmentInvalid: 'Bölüm adı yalnızca harf, boşluk, kesme işareti ve tire içerebilir.',
      classYearInvalid: 'Sınıf seçilmeli.',
      profileFailed: 'Başvurun kaydedilemedi. Biraz sonra tekrar denenebilir.',
    },
  },

  child: {
    title: 'Çocuk hesabı ekle',
    intro: 'Çocuğun giriş yapacağı hesabı sen oluşturursun. Önce bilgileri yaz, sonra bir onay ekranı gelir.',
    nickname: 'Rumuz',
    nicknameHelp: 'Gönüllü bu adı görür. Gerçek ad yazmak gerekmez.',
    grade: 'Sınıf',
    gradeOption: (grade: number) => `${grade}. sınıf`,
    username: 'Kullanıcı adı',
    usernameHelp:
      'Çocuğun sisteme giriş yaparken kullanacağı isimdir. Gerçek adını veya soyadını yazmana gerek yok. Örneğin, "elif8" veya "mavikus" gibi bir kullanıcı adı seçebilirsin. Kullanıcı adı 3–30 karakter arasında olmalı. Küçük harf, rakam, nokta, tire ve alt çizgi kullanabilirsin.',
    password: 'Şifre',
    passwordHelp:
      'En az 10 karakterden oluşmalı ve hem harf hem de rakam içermeli. Şifreyi çocuğuna sen vereceksin. Daha sonra unutmamak için güvenli bir yere not edebilirsin.',
    loginHelpTitle: 'Çocuk nasıl giriş yapar?',
    loginHelpText:
      'Giriş sayfasında "Öğrenciyim" seçeneğine tıklar ve oluşturduğun kullanıcı adı ile şifreyi yazarak hesabına giriş yapar.',
    next: 'Devam et',
    back: 'Geri dön',
    submit: 'Hesabı oluştur',
    consentChoiceLabel: 'Seçimin',
    consentGive: 'Açık rıza veriyorum',
    consentRefuse: 'Açık rıza vermiyorum',
    refuseTitle: 'Bu rıza olmadan hesap açılamıyor',
    refuseBody:
      'Bu rıza olmadan çocuk hesabı açılamıyor, çünkü platformu kullanmak bu veriler üzerinde işlem yapılmasını gerektiriyor. İstersen geri dönüp fikrini değiştirebilirsin.',
    success: 'Çocuk hesabı oluşturuldu.',
    errors: {
      nicknameRequired: 'Rumuz yazılmalı.',
      nicknameInvalid:
        'Rumuz yalnızca harf, boşluk, kesme işareti ve tire içerebilir. Türkçe harfler kullanılabilir; é, ñ, ä gibi başka alfabelerin harfleri kullanılamaz.',
      gradeInvalid: 'Sınıf olarak 8. sınıf seçilmeli.',
      usernameRequired: 'Kullanıcı adı yazılmalı.',
      usernameInvalid: 'Kullanıcı adı 3-30 karakter olmalı; yalnızca küçük harf (ç, ş gibi harfler olmadan), rakam, nokta, tire ve alt çizgi.',
      consentRequired: 'Devam etmek için bir seçim yapılmalı.',
      usernameTaken: 'Bu kullanıcı adı kullanılamıyor. Başka bir ad denenebilir.',
      limit: 'Bu hesapla daha fazla çocuk eklenemiyor.',
      unavailable: 'Hesap şu anda oluşturulamıyor. Biraz sonra tekrar denenebilir.',
    },
  },

  studentPlan: {
    title: 'Telafi planım',
    emptyTitle: 'Üniteler henüz eklenmedi',
    emptyMessage: 'Ünite listesi hazır olunca burada görünecek. Daha sonra tekrar bakabilirsin.',
    /** 1. adım: kaçırılan üniteleri seçme. */
    chooseIntro: 'Planın yalnızca senin kaçırdığın ünitelerden oluşur. Önce bu üniteleri seçelim.',
    chooseTitle: 'Hangi konuları kaçırdın?',
    chooseHelp: 'Derslere ara verdiğin haftalarda işlenen üniteleri işaretle. Birden fazla seçebilirsin.',
    save: 'Kaydet',
    backToPlan: 'Plana dön',
    /** 2. adım: plan. */
    planIntro: 'Kaçırdığın üniteler, müfredat sırasıyla. Bitirdiğin üniteyi işaretleyebilirsin.',
    progressLabel: 'Plan ilerlemesi',
    progress: (done: number, total: number, percent: string) => `İlerleme: ${done} / ${total} konu (${percent})`,
    changeTopics: 'Konuları değiştir',
    done: 'Bitirdim',
    tiredNote: "Yorgun hissettiğin günlerde 5 dakikalık tekrar yeter: EBA'da ünitenin özetine bak.",
    ebaUnit: "EBA'da üniteyi aç",
    ebaStart: (title: string) => `Buradan başla: ${title}`,
    /** Yalnızca ekran okuyucu: tekrar eden bağlantı adlarını üniteyle ayırır ve yeni sekmeyi bildirir. */
    linkContext: (unit: string) => `(${unit}, yeni sekmede açılır)`,
    /** Yalnızca ekran okuyucu: her "Bitirdim" düğmesini ünitesiyle ayırır. */
    doneContext: (unit: string) => `(${unit})`,
    errors: {
      noneSelected: 'Planın için en az bir ünite seçmelisin.',
      unavailable: 'Şu anda kaydedilemedi. Biraz sonra tekrar deneyebilirsin.',
    },
  },

  studentQuestions: {
    title: 'Sorularım',
    intro: 'Takıldığın sorunun fotoğrafını gönder. Gönüllün adım adım cevaplayacak.',
    formTitle: 'Yeni soru',
    photo: 'Sorunun fotoğrafı',
    photoHelp: 'JPEG, PNG ya da WebP. Gönderirken küçültülür; fotoğrafın konum bilgisi silinir.',
    privacyHint: 'Fotoğrafta yüzün, adın veya okul bilgin görünmesin.',
    note: 'Kısa not',
    noteHelp: 'Örneğin hangi adımda takıldığın. En çok 500 karakter.',
    submit: 'Soruyu gönder',
    sending: 'Gönderiliyor',
    sent: 'Sorun gönderildi. Cevap gelince burada göreceksin.',
    listTitle: 'Gönderdiğin sorular',
    emptyTitle: 'Henüz soru göndermedin',
    emptyMessage: 'Gönderdiğin sorular ve cevapları burada görünecek.',
    errors: {
      photoRequired: 'Bir fotoğraf seçmelisin.',
      photoTooLarge: 'Fotoğraf çok büyük. Başka bir fotoğraf seçebilirsin.',
      photoUnreadable: 'Bu fotoğraf açılamadı. Başka bir fotoğraf seçebilirsin.',
      photoType: 'Yalnızca JPEG, PNG ya da WebP fotoğraf gönderilebilir.',
      noteTooLong: 'Not en çok 500 karakter olabilir.',
      unavailable: 'Soru şu anda gönderilemiyor. Biraz sonra tekrar deneyebilirsin.',
    },
  },

  /** Soru kartı: öğrenci, veli ve gönüllü sayfalarında ortak. */
  questionCard: {
    photoAlt: 'Sorunun fotoğrafı',
    photoMissing: 'Fotoğraf şu anda gösterilemiyor.',
    sentAt: (date: string) => `Gönderildi: ${date}`,
    status: { bekliyor: 'Cevap bekliyor', cevaplandi: 'Cevaplandı' },
    answerTitle: 'Gönüllünün cevabı',
    /** Cevabı yazan gönüllünün hesabı silinmiş (answers.tutor_id null). */
    formerTutor: 'Gönüllü (artık aktif değil)',
    ownAnswer: 'Senin cevabın',
    otherTutor: 'Başka bir gönüllünün cevabı',
  },

  tutorQuestions: {
    title: 'Sorular',
    intro: 'Sana atanmış öğrencilerin gönderdiği sorular. En yenisi en üstte.',
    homeLink: 'Öğrencilerin sorularını gör',
    emptyTitle: 'Henüz soru yok',
    emptyMessage: 'Sana atanmış öğrenciler soru gönderince burada görünecek.',
    answer: 'Cevabın',
    reminder: 'Sadece cevabı değil, çözüm adımlarını yaz.',
    submit: 'Cevabı gönder',
    sending: 'Gönderiliyor',
    sent: 'Cevabın gönderildi.',
    errors: {
      answerRequired: 'Cevap boş olamaz.',
      answerTooLong: 'Cevap en çok 5000 karakter olabilir.',
      notAllowed: 'Bu soruya cevap yazamazsın.',
      unavailable: 'Cevap şu anda gönderilemiyor. Biraz sonra tekrar deneyebilirsin.',
    },
  },

  guardianQuestions: {
    title: 'Çocuklarının soruları',
    intro: 'Çocuklarının gönderdiği sorular ve gönüllülerin cevapları. Bu sayfada değişiklik yapılamaz.',
    childLabel: (nickname: string) => `Öğrenci: ${nickname}`,
    emptyTitle: 'Henüz soru yok',
    emptyMessage: 'Çocukların soru gönderince sorular ve cevaplar burada görünecek.',
  },

  /**
   * Yasal metinler (açık rıza). Yalnızca sitenin gerçekten yaptığını anlatır; gönüllünün
   * gördükleri RLS kurallarından gelir (docs/kvkk-veri.md bölüm 2). Değişince `CONSENT_TEXT_VERSION` da değişir. `legal` öneki: sağlık sözcüğü kuralının
   * bilinçli istisnasıdır; yalnızca velinin ayrı rıza ekranında gösterilir.
   */
  legal: {
    ar1Title: 'Açık rıza beyanı',
    ar1Intro: (nickname: string) =>
      `Çocuğun dolaylı olarak sağlık durumuna işaret edebilecek verileri (${nickname})`,
    ar1Points: [
      'Site, derslere ara vermek zorunda kalan öğrenciler içindir. Çocuğunun siteyi kullanması, kaçırdığını işaretlediği üniteler ve soru notlarında ya da fotoğraflarında görünebilecek bilgiler dolaylı olarak bir sağlık durumuna işaret edebilir.',
      'Site hastalık, tanı ya da engel bilgisi sormaz. “Bugün nasıl hissediyorsun?” sorusunun cevabı kaydedilmez ve bize gönderilmez. Notların ve fotoğrafların içeriği otomatik olarak denetlenmez; bunlarda sağlık bilgisi paylaşılmamalıdır.',
      'Bu veriler telafi planı, soru-cevap, dersler ve gönüllü desteği için kullanılır.',
      'Çocuğuna atanan gönüllü şunları görebilir: rumuzu, hesabının durumu ve açılış tarihi, bütün soruları (fotoğraf, not, zaman ve durum), bu sorulara yazılan cevaplar ve kendi planladığı dersler.',
      'Gönüllü çocuğunun kullanıcı adını, kayıtlı sınıfını, velisini ve telafi planını göremez. Site yalnızca 8. sınıflar için olduğundan çocuğunun 8. sınıfta olduğunu bilir.',
      'Supabase projesinin yöneticisi olan ekip üyeleri bütün kayıtları ve fotoğrafları görebilir.',
      'Bu rıza olmadan çocuğun için hesap açılamaz.',
      'Rızanı sona erdirmek için Panel sayfasındaki “Çocuğun hesabını sil” bölümünden çocuğunun hesabını silersin. Hesap ve verileri hemen silinir; bu işlem geri alınamaz. Veritabanı yedekleri ve Supabase’in teknik kayıtları bu silmenin kapsamında değildir.',
    ],
    ar1Representative: (nickname: string) =>
      `${nickname} adlı çocuğun velisi veya vasisi (yasal temsilcisi) olduğumu beyan ederim.`,
    ar1Question: (nickname: string) =>
      `Bu bilgiler ışığında ${nickname} adlı çocuğumun yukarıda açıklanan verilerinin, belirtilen amaçla sınırlı olarak işlenmesine:`,
  },

  common: {
    ok: 'Tamam',
    close: 'Kapat',
    retry: 'Tekrar dene',
    back: 'Geri',
    homeLink: 'Ana sayfaya dön',
  },

  states: {
    loading: 'Yükleniyor',
    errorTitle: 'Şu an yüklenemedi',
    errorMessage: 'Bağlantıda bir sorun olabilir. Biraz sonra tekrar denenebilir.',
    emptyTitle: 'Henüz bir şey yok',
  },

  banner: {
    info: 'Bilgi',
    success: 'Başarılı',
    warning: 'Uyarı',
    error: 'Hata',
    dismiss: 'Mesajı kapat',
  },

  progress: {
    completed: 'tamamlandı',
  },

  notice: {
    regionLabel: 'Bildirimler',
  },

  shell: {
    navLabel: 'Ana gezinme',
    notifications: 'Bildirimler',
    settings: 'Ayarlar',
    pageActions: 'Sayfa eylemleri',
  },

  nav: {
    today: 'Bugün',
    plan: 'Plan',
    questions: 'Sorular',
    lessons: 'Dersler',
    guardianHome: 'Panel',
    account: 'Hesap',
    volunteerHome: 'Pano',
    students: 'Öğrenciler',
    calendar: 'Takvim',
    applications: 'Başvurular',
    matching: 'Eşleştirme',
    reports: 'Şikayetler',
    users: 'Kullanıcılar',
    audit: 'Denetim',
  },

  roles: {
    student: 'Öğrenci',
    guardian: 'Veli',
    volunteer: 'Gönüllü',
    admin: 'Yönetici',
  },

  footer: {
    label: 'Site altbilgisi',
    privacy: 'Gizlilik',
    cookies: 'Çerezler',
    terms: 'Koşullar',
  },

  /** `cerez-politikasi.md` §1 sonuç 3: bilgilendirme notu; tek düğme "Tamam", "Kabul et" yok. */
  cookieNotice: {
    label: 'Çerez bilgilendirmesi',
    text: 'Bu site yalnızca çalışması için gereken çerezleri ve cihaz belleğini kullanır. Reklam veya analitik yoktur.',
    detail: 'Ayrıntı:',
    link: 'Çerez Politikası',
    ok: 'Tamam',
  },

  /**
   * `/gizlilik`, `/cerezler` ve `/kosullar`. Yalnızca docs/kvkk-veri.md'de yazanı ve kodun yaptığını anlatır; ikisi birlikte
   * güncellenir. Olmayan bir özellik ya da hak yazılmaz. Metin değişince `CONSENT_TEXT_VERSION` da değişir.
   */
  legalPages: {
    noticeTitle: 'Bu bir öğrenci projesidir.',
    notice:
      'Bu metni proje ekibi yazdı; hukuki incelemeden geçmedi. Metin, sitenin 25 Aralık 2026 tarihindeki hâlini anlatır.',
    contactTitle: 'Bize ulaş',
    contact:
      'Bu site bir öğrenci projesinin test sürümüdür. Soruların için veya uygunsuz bir şey görürsen seni teste davet eden ekip üyesine yaz.',
    privacy: {
      title: 'Gizlilik Politikası',
      intro:
        'Eğitim Köprüsü, derslerine ara vermek zorunda kalan 8. sınıf öğrencilerine gönüllülerle destek olur. Burada hangi bilgileri sakladığımızı, neden sakladığımızı, kimin gördüğünü ve nasıl silebileceğini okuyabilirsin.',
      sections: [
        {
          title: 'Neleri saklıyoruz',
          items: [
            {
              term: 'Veli',
              text: 'adın, e-posta adresin, hesabının durumu ve açılış tarihi, verdiğin onayların türü, metin sürümü ve zamanı.',
            },
            {
              term: 'Çocuk',
              text: 'rumuzu, kullanıcı adı, sınıfı, hesabının durumu ve açılış tarihi, hangi veliye bağlı olduğu. Gerçek adı ve e-posta adresi istenmez.',
            },
            {
              term: 'Gönüllü',
              text: 'adı, e-posta adresi, üniversitesi, hesabının durumu ve açılış tarihi, öğrenci belgesinin doğrulanıp doğrulanmadığı ve hangi öğrencilerle çalıştığı. Belgenin kendisi saklanmaz.',
            },
            {
              term: 'Şifreler',
              text: 'yalnızca geri çevrilemeyen bir özeti saklanır; şifrenin kendisi saklanmaz.',
            },
            {
              term: 'Sorular',
              text: 'çocuğun gönderdiği fotoğraf, yazdığı not, gönderme zamanı, sorunun durumu, gönüllünün cevabı ve cevabın zamanı.',
            },
            {
              term: 'Telafi planı',
              text: 'çocuğun kaçırdığını işaretlediği üniteler ve bitirdiği zaman.',
            },
            {
              term: 'Dersler',
              text: 'dersin zamanı, süresi, Google Meet ya da Zoom bağlantısı ve yapılıp yapılmadığı. Derslerin görüntüsünü ve sesini saklamayız.',
            },
            {
              term: 'Teknik kayıtlar',
              text: 'giriş sistemimiz Supabase; son giriş zamanı, IP adresi ve tarayıcı bilgisi gibi kayıtlar tutar.',
            },
          ],
        },
        {
          title: 'Neleri saklamıyoruz',
          items: [
            { text: 'Çocuğun doğum tarihini, okulunu, adresini, telefonunu ya da T.C. kimlik numarasını sormayız.' },
            {
              text: 'Sağlık bilgisi sormayız. Çocuğun Bugün sayfasındaki “Bugün nasıl hissediyorsun?” sorusuna verdiği cevap kaydedilmez ve bize gönderilmez.',
            },
            {
              text: 'Fotoğraf gönderilmeden önce tarayıcıda yeniden kaydedilir; içindeki konum, cihaz ve çekim tarihi bilgisi silinir. Dosyanın özgün adı da saklanmaz.',
            },
          ],
          outro:
            'Notların, cevapların ve fotoğrafların içeriğini otomatik olarak denetlemiyoruz. Bu yüzden bunlarda ad, okul, telefon ya da sağlık bilgisi paylaşma.',
        },
        {
          title: 'Neden saklıyoruz',
          items: [
            { term: 'E-posta, kullanıcı adı ve şifre', text: 'giriş yapabilmen ve e-posta adresinin doğrulanması için.' },
            { term: 'Ad ve rumuz', text: 'sitede sana ve çocuğuna nasıl sesleneceğimizi bilmek için.' },
            { term: 'Onay kayıtları', text: 'hangi metni ne zaman onayladığını bilmek için.' },
            {
              term: 'Sorular, telafi planı ve dersler',
              text: 'çocuğun çalışmasını planlamak, sorularını cevaplamak ve dersleri düzenlemek için.',
            },
            {
              term: 'Üniversite, belge ve eşleşme bilgisi',
              text: 'gönüllüleri kontrol etmek ve her gönüllünün yalnızca kendi öğrencisini görmesini sağlamak için.',
            },
          ],
          outro: 'Sitede reklam, analiz ya da izleme aracı yoktur.',
        },
        {
          title: 'Kim görür',
          items: [
            {
              term: 'Veli',
              text: 'kendi bilgilerini ve yalnızca kendi çocuklarının rumuzunu, kullanıcı adını, sınıfını, sorularını, cevaplarını ve derslerini. Telafi planından panelde yalnızca ilerleme yüzdesi gösterilir.',
            },
            { term: 'Öğrenci', text: 'yalnızca kendi bilgilerini, sorularını, planını ve derslerini.' },
            {
              term: 'Gönüllü',
              text: 'yalnızca kendisine atanan öğrencinin rumuzunu, hesabının durumunu ve açılış tarihini, sorularını, fotoğraflarını, notlarını, cevaplarını ve kendi planladığı dersleri. Öğrencinin kullanıcı adını, kayıtlı sınıfını, velisini ve telafi planını göremez.',
            },
            {
              term: 'Proje ekibi',
              text: 'Supabase projesinin yöneticileri bütün kayıtları ve fotoğrafları görebilir. Şifreleri göremezler.',
            },
          ],
          outro:
            'Başka veliler, başka öğrenciler, atanmamış gönüllüler ve giriş yapmamış ziyaretçiler bu bilgileri göremez. Fotoğraflar herkese açık değildir; her biri 120 saniye geçerli, geçici bir bağlantıyla gösterilir.',
        },
        {
          title: 'Bilgiler nerede durur',
          items: [
            {
              term: 'Supabase',
              text: 'veritabanı, giriş sistemi ve soru fotoğrafları Almanya, Frankfurt bölgesindedir (eu-central-1).',
            },
            { term: 'Vercel', text: 'web sitesini yayınlar; sunucu işlevleri Frankfurt bölgesinde çalışır.' },
          ],
          outro:
            'Yani bilgiler Türkiye dışında saklanır. Google Meet, Zoom ve EBA ayrı sitelerdir; bağlantılarını açtığında onların kendi kuralları geçerlidir.',
        },
        {
          title: 'Hesap nasıl silinir',
          intro:
            'Hesabı aktif olan veli, Panel sayfasında bir çocuğunun hesabını (“Çocuğun hesabını sil”) ya da kendi hesabını bütün çocuklarınınkiyle birlikte (“Hesabımı sil”) silebilir. Onaylamak için SİL yazması gerekir.',
          items: [
            { text: 'Önce çocuğun gönderdiği bütün fotoğraflar silinir. Fotoğraflar silinemezse işlem durur ve hesap silinmez.' },
            {
              text: 'Sonra giriş hesabı, profil, sorular, notlar, cevaplar, telafi planı, dersler, gönüllü eşleşmesi ve o hesaba ait onay kayıtları silinir.',
            },
            { text: 'Silme hemen yapılır ve geri alınamaz.' },
            { text: 'Veritabanı yedekleri ve Supabase’in teknik kayıtları hesapla birlikte silinmez.' },
          ],
          outro:
            'Öğrenci ve gönüllü kendi hesabını siteden silemez. Gönüllü hesabını proje ekibi siler; gönüllünün yazdığı cevaplar kalır ama kimin yazdığı bilgisi silinir.',
        },
        {
          title: 'Henüz hazır olmayanlar',
          items: [
            { text: 'Bilgilerin ne kadar süre saklanacağı henüz belirlenmedi. Kullanılmayan hesaplar kendiliğinden silinmez.' },
            { text: 'Bilgilerinin bir kopyasını indirebileceğin bir sayfa yok.' },
            { text: 'Tek bir soruyu ya da fotoğrafı silmek için bir düğme yok.' },
            { text: 'Çocuğun için verdiğin açık rızayı yalnızca hesabını silerek sona erdirebilirsin.' },
          ],
        },
      ],
    },
    terms: {
      title: 'Kullanım Koşulları',
      intro:
        'Eğitim Köprüsü deneme sürümündedir. Derslerine ara vermek zorunda kalan 8. sınıf öğrencilerine gönüllü üniversite öğrencileriyle matematikte destek olmayı amaçlar.',
      sections: [
        {
          title: 'Deneme sürümü ne demek',
          items: [
            { text: 'Sitede hatalar olabilir; site değişebilir, durabilir ya da kapanabilir.' },
            { text: 'Her öğrenciye gönüllü bulunacağına ya da her soruya cevap geleceğine söz veremeyiz.' },
            { text: 'Cevapları gönüllüler yazar. Cevaplarda hata olabilir.' },
          ],
        },
        {
          title: 'Okulun ve doktorun yerini tutmaz',
          items: [
            { text: 'Site okulun, öğretmenin ya da resmî eğitimin yerine geçmez.' },
            { text: 'Site ve gönüllüler sağlık tavsiyesi vermez. Sağlıkla ilgili sorular için doktora başvur.' },
          ],
        },
        {
          title: 'Hesaplar',
          items: [
            { text: 'Çocuğun hesabını yalnızca velisi ya da vasisi açar. Çocuk kendi başına kayıt olamaz.' },
            { text: 'Şifreyi çocuğa velisi verir. Şifreler başka kimseyle paylaşılmamalıdır.' },
            { text: 'Veli, çocuğunun hesabını ya da kendi hesabını Panel sayfasından silebilir.' },
          ],
        },
        {
          title: 'İletişim bilgisi paylaşmak yasak',
          items: [
            {
              text: 'Soru notlarında, fotoğraflarda, cevaplarda ve derslerde telefon numarası, adres, e-posta adresi ya da sosyal medya hesabı paylaşma ve isteme.',
            },
            { text: 'Soru fotoğrafında çocuğun yüzü, adı ya da okul bilgisi görünmemelidir.' },
            { text: 'Dersler için yalnızca sitede paylaşılan Google Meet ya da Zoom bağlantısı kullanılır.' },
          ],
          outro: 'Notları, fotoğrafları ve cevapları otomatik olarak denetlemiyoruz. Uygunsuz bir şey görürsen bize yaz.',
        },
      ],
    },
    cookies: {
      title: 'Çerez ve Cihaz Belleği Politikası',
      intro:
        'Çerez, sitenin tarayıcına kaydettiği küçük bir bilgidir. Bu site yalnızca çalışması için gereken çerezleri kullanır.',
      sections: [
        {
          title: 'Kullandığımız çerezler',
          items: [
            {
              term: 'Oturum çerezi (sb-…-auth-token)',
              text: 'giriş yaptığında oturumunu açık tutar; uzunsa birkaç parçaya bölünür. Tarayıcı kapanınca silinir. “Bu cihazda oturumum açık kalsın” seçeneğini açarsan en fazla 30 gün kalır. Çıkış yapınca silinir.',
            },
            {
              term: 'Oturum tercihi (ek-kalici-oturum)',
              text: 'yalnızca “Bu cihazda oturumum açık kalsın” seçeneğini açarsan yazılır ve 30 gün kalır. Çıkış yapınca silinir.',
            },
            {
              term: 'E-posta doğrulama çerezleri (sb-…-code-verifier)',
              text: 'veli hesabı açılırken, e-postadaki doğrulama bağlantısını güvenle tamamlamak için yazılır. En geç tarayıcı kapanınca silinirler.',
            },
          ],
          outro: 'Bu çerezleri sayfadaki kodlar okuyamaz; yalnızca sitenin sunucusu okur.',
        },
        {
          title: 'Cihaz belleği',
          items: [
            {
              term: 'Çerez notu (ek-cerez-bilgi)',
              text: 'sayfanın altındaki çerez notunda “Tamam” düğmesine bastığını hatırlar, böylece not yeniden çıkmaz. Tarayıcının site verilerini silene kadar cihazında kalır ve bize gönderilmez.',
            },
          ],
        },
        {
          title: 'Kullanmadıklarımız',
          intro: 'Reklam, analiz ya da izleme çerezi kullanmıyoruz.',
        },
        {
          title: 'Çerezler nasıl silinir',
          intro:
            'Çıkış yaptığında oturum çerezleri silinir. Hepsini tarayıcının ayarlarından da silebilirsin; o zaman yeniden giriş yapman gerekir.',
        },
      ],
    },
  },

  form: {
    optional: 'isteğe bağlı',
    showPassword: 'Şifreyi göster',
  },

  error: {
    title: 'Bir sorun oluştu',
    body: 'Sayfa şu anda açılamadı. Biraz sonra tekrar denenebilir.',
    retry: 'Tekrar dene',
    home: 'Ana sayfaya dön',
  },

  notFound: {
    title: 'Sayfa bulunamadı',
    body: 'Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.',
    home: 'Ana sayfaya dön',
  },

  /** Yalnızca geliştirme galerisi (`/galeri`); üretimde görünmez. */
  gallery: {
    title: 'Bileşen galerisi',
    intro:
      'Yalnızca geliştirme ortamında görünür. Tema, yazı boyutu ve hareket ayarlarını değiştirip bileşenleri deneyin. Bu denemeler cihazda saklanmaz.',
    controls: {
      label: 'Önizleme ayarları',
      theme: 'Tema',
      themeSystem: 'Sistem',
      themeLight: 'Açık',
      themeDark: 'Koyu',
      highContrast: 'Yüksek kontrast',
      textSize: 'Yazı boyutu',
      reduceMotion: 'Animasyonları azalt',
    },
    sections: {
      colors: 'Renkler ve kontrast',
      type: 'Yazı ölçeği',
      buttons: 'Düğmeler',
      cards: 'Kartlar',
      choices: 'Seçilebilir kartlar',
      banners: 'Bilgi bantları',
      progress: 'İlerleme',
      states: 'Durumlar',
      form: 'Form öğeleri',
      notices: 'Bildirimler',
      shell: 'Gezinme iskeleti',
      motion: 'Hareket',
      icons: 'İkonlar',
    },
    themeNames: {
      light: 'Açık',
      dark: 'Koyu',
      hcLight: 'Açık yüksek kontrast',
      hcDark: 'Koyu yüksek kontrast',
    },
    sample: {
      pangram:
        'Öğrenci Şükran, çiçekli bahçede güneşin doğuşunu izlerken İpek de gözlüğünü takıp yanına geldi, ığdır elmasını paylaştılar.',
      primaryAction: 'Göreve başla',
      secondaryAction: 'Sonra bakarım',
      textAction: 'Tümünü gör',
      disabledAction: 'Henüz hazır değil',
      disabledReason: 'Devam etmek için bir seçenek işaretleyin.',
      loadingAction: 'Kaydediliyor',
      cardTitle: 'Kesirleri karşılaştırma',
      cardSubtitle: 'Matematik · 5. sınıf',
      staticCard: 'Dokunulamayan kart: yalnızca bilgi gösterir.',
      linkCardDescription: 'Kartın tamamı tek bir bağlantıdır.',
      choiceLegend: 'Bugün ne kadar vaktin var?',
      choiceShortTitle: '5 dakika',
      choiceShortBody: 'Kısa bir tekrar',
      choiceFullTitle: 'Tam ders',
      choiceFullBody: 'Konuyu baştan sona çalış',
      headerTitle: 'Bugünün görevi',
      bannerInfo: 'Plan ve özetler internet olmadan da açılır.',
      bannerSuccess: 'Sorun gönderildi. Cevap gelince haber vereceğiz.',
      bannerWarning: 'Konu sırası yaklaşıktır; okulundaki sıraya göre değişebilir.',
      bannerError: 'Gönderilemedi. Bağlantı gelince yeniden denenecek.',
      progressLabel: 'Plan ilerlemesi',
      progressCaption: '3 / 10 konu',
      emptyTitle: 'Henüz sorun yok',
      emptyMessage: 'İlk sorunu sorduğunda cevaplar burada görünür.',
      emptyAction: 'Soru sor',
      fieldLabel: 'Kullanıcı adı',
      fieldHint: 'Velinin verdiği ad',
      fieldHelp: 'Küçük harflerle yaz.',
      fieldError: 'Bu kullanıcı adı bulunamadı.',
      switchLabel: 'Büyük yazı',
      switchHelp: 'Bu ayar yalnızca bu cihazda saklanır.',
      showNotice: 'Bildirim göster',
      noticeMessage: 'Kaydedildi.',
      shellBody: 'Sayfa içeriği burada görünür.',
      shellPageTitle: 'Bugün',
      shellCompact: 'Telefon (360 px genişlik)',
      shellWide: 'Geniş ekran (1024 px genişlik)',
      shellRole: 'Rol',
      motionToggle: 'Kutuyu kaydır',
      motionHint: 'Animasyonları azalt kapalıyken kutu kayar; açıkken anında yer değiştirir.',
    },
  },
} as const;
