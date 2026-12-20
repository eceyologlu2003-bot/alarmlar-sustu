export type Level = "Yeni başladım" | "Deneyimliyim";
export type Role = "Nöbetçi yazılımcı" | "Test mühendisi" | "Güvenlik uzmanı";
export type Goal = "Mimari öğrenmek" | "Test öğrenmek" | "KVKK öğrenmek";
export type DecisionId = "arch" | "test" | "kvkk";
export type ChoiceKey = "A" | "B";

export interface ChoiceOption {
  key: ChoiceKey;
  label: string;
  whatHappened: string;
  whyItHappened: string;
}

export interface DecisionStep {
  id: DecisionId;
  number: number;
  label: string;
  shortTitle: string;
  category: string;
  goalMatch: Goal;
  clockTime: string;
  imagePath: string;
  imageAlt: string;
  title: string;
  roleNarration: Record<Role, string>;
  contextLine: string;
  optionA: ChoiceOption;
  optionB: ChoiceOption;
  timeoutWhatHappened: string;
  timeoutWhyItHappened: string;
  failureSummary: string;
}

export interface DecisionRecord {
  decisionId: DecisionId;
  label: string;
  choice: ChoiceKey;
  timedOut: boolean;
}

export const HERO_IMAGE = "/src/assets/images/scene_hero_nicu_1797612564180.jpg";

export const LEVEL_OPTIONS: Array<{
  value: Level;
  hint: string;
  testId: string;
}> = [
  {
    value: "Yeni başladım",
    hint: "Her kararda yönlendirici yapay zeka ipucu açık olur.",
    testId: "level-beginner",
  },
  {
    value: "Deneyimliyim",
    hint: "Her karar için 60 saniye süren olur; süre dolarsa B seçilir.",
    testId: "level-experienced",
  },
];

export const ROLE_OPTIONS: Array<{
  value: Role;
  testId: string;
}> = [
  { value: "Nöbetçi yazılımcı", testId: "role-oncall" },
  { value: "Test mühendisi", testId: "role-qa" },
  { value: "Güvenlik uzmanı", testId: "role-security" },
];

export const GOAL_OPTIONS: Array<{
  value: Goal;
  testId: string;
}> = [
  { value: "Mimari öğrenmek", testId: "goal-arch" },
  { value: "Test öğrenmek", testId: "goal-test" },
  { value: "KVKK öğrenmek", testId: "goal-kvkk" },
];

export const DECISIONS: DecisionStep[] = [
  {
    id: "arch",
    number: 1,
    label: "Karar 1 (Mimari)",
    shortTitle: "Karar 1: Mimari",
    category: "Mimari",
    goalMatch: "Mimari öğrenmek",
    clockTime: "03:00",
    imagePath: "/src/assets/images/scene_failover_rack_1797612562883.jpg",
    imageAlt: "Ada Hastanesi veri merkezinde ana ve yedek sunucu kabinleri",
    title: "Alarm servisi sessizce durdu",
    roleNarration: {
      "Nöbetçi yazılımcı":
        "Saat 03:00. Kurgusal Ada Hastanesi yenidoğan yoğun bakımında 12 bebek monitörlere bağlı. Alarm servisinin ana süreci yanıt vermiyor; konsol tamamen sessiz. Nöbetçi yazılımcı olarak alarm akışının kesintisiz sürmesini sağlaman gerekiyor.",
      "Test mühendisi":
        "Saat 03:00. Kurgusal Ada Hastanesi yenidoğan yoğun bakımında 12 bebek monitörlere bağlı. Sağlık kontrolleri düşüyor ve alarm servisi sinyal üretmiyor. Test mühendisi olarak kesinti sürerken ilk güvenli adımı seçmelisin.",
      "Güvenlik uzmanı":
        "Saat 03:00. Kurgusal Ada Hastanesi yenidoğan yoğun bakımında 12 bebek monitörlere bağlı. Erişilebilirlik kritik düzeyde: ana alarm servisi durdu ve merkezi izleme sustu. Güvenlik uzmanı olarak sürekliliği korumak için ilk hamleni seç.",
    },
    contextLine: "Durum: ana alarm servisi yanıt vermiyor.",
    optionA: {
      key: "A",
      label: "Yedek sunucuya geç",
      whatHappened:
        "Trafik saniyeler içinde yedek sunucuya aktarıldı. 12 monitörden gelen alarm akışı kesintisiz izlenmeye devam etti.",
      whyItHappened:
        "Yedek sunucuya geçiş (failover) tek arıza noktasını ortadan kaldırır. Böylece ana düğüm durduğunda bile sistem kör nokta bırakmadan çalışır.",
    },
    optionB: {
      key: "B",
      label: "Servisi yeniden başlatıp bekle",
      whatHappened:
        "Servis yeniden başlatılırken sistem birkaç dakika sessiz kaldı. Bu sürede gelen monitör uyarıları merkezi ekrana düşmedi.",
      whyItHappened:
        "Tek sunucuyu yeniden başlatmak geri dönüş süresince kör nokta bırakır. Kritik sağlık sistemlerinde tek arıza noktasına güvenmek büyük risk yaratır.",
    },
    timeoutWhatHappened:
      "60 saniye dolduğu için karar gecikti ve servis yeniden başlatma varsayılanı (B) işlendi. Bu sürede alarm akışında kör nokta oluştu.",
    timeoutWhyItHappened:
      "Kriz anında zamanında yedek sunucuya geçilmemesi tek arıza noktasını aktif bırakır ve izleme kesintisini uzatır.",
    failureSummary: "Karar 1 (Mimari) — Servis kesintisi sırasında kör nokta oluştu",
  },
  {
    id: "test",
    number: 2,
    label: "Karar 2 (Test)",
    shortTitle: "Karar 2: Test",
    category: "Test",
    goalMatch: "Test öğrenmek",
    clockTime: "03:08",
    imagePath: "/src/assets/images/scene_staging_lab_1797612564381.jpg",
    imageAlt: "Gece vardiyasında simülasyon dalga formlarının göründüğü mühendis masası",
    title: "Hızlı düzeltme hazır, nasıl yayınlansın?",
    roleNarration: {
      "Nöbetçi yazılımcı":
        "Ana servisteki bellek sızıntısını kapatan küçük bir düzeltme yazdın. Nöbetçi yazılımcı olarak bu kodu nasıl devreye alacağına karar vermen gerekiyor.",
      "Test mühendisi":
        "Geliştirici ekip alarm servisindeki hatayı kapattığını söyleyen bir yama gönderdi. Test mühendisi olarak bu yamayı hangi adımla devreye alacağına karar ver.",
      "Güvenlik uzmanı":
        "Alarm servisindeki hatayı kapatan bir yama hazırlandı. Güvenlik uzmanı olarak bu değişikliğin nasıl yayınlanacağına karar ver.",
    },
    contextLine: "Durum: alarm servisi için yeni bir düzeltme kodu hazır.",
    optionA: {
      key: "A",
      label: "Düzeltmeyi önce simülasyon ortamında dene",
      whatHappened:
        "Sentetik verilerle yapılan testte kalp ritmi eşiğindeki bir yan etki yakalandı. Düzeltme temizlendikten sonra canlıya güvenle alındı.",
      whyItHappened:
        "Test edilmemiş bir düzeltme başka alarmları bozabilir. Simülasyon ortamı regresyon hatalarını canlı hastaları etkilemeden görünür kılar.",
    },
    optionB: {
      key: "B",
      label: "Direkt canlıya al",
      whatHappened:
        "Yama doğrudan canlıya çıkınca oksijen düşüşü uyarısı tetiklenmemeye başladı. Yeni bir regresyon hatası başka alarmları sessizce kapattı.",
      whyItHappened:
        "Test edilmemiş bir düzeltme başka alarmları bozabilir. Baskı altında bile doğrulama adımını atlamak krizin boyutunu büyütür.",
    },
    timeoutWhatHappened:
      "60 saniye dolduğu için düzeltme doğrulanmadan doğrudan canlıya alınmış (B) sayıldı. Beklenmeyen bir yan etki diğer alarmları etkiledi.",
    timeoutWhyItHappened:
      "Simülasyon doğrulaması yapılmadan canlıya geçildiğinde regresyon hataları fark edilmeden aktif sisteme yayılır.",
    failureSummary: "Karar 2 (Test) — Test edilmemiş düzeltme diğer alarmları bozdu",
  },
  {
    id: "kvkk",
    number: 3,
    label: "Karar 3 (KVKK)",
    shortTitle: "Karar 3: KVKK",
    category: "KVKK",
    goalMatch: "KVKK öğrenmek",
    clockTime: "03:15",
    imagePath: "/src/assets/images/scene_privacy_phone_1797612562586.jpg",
    imageAlt: "Karanlık masada duran kilitli akıllı telefon",
    title: "Telefon bildiriminde hangi veri görünsün?",
    roleNarration: {
      "Nöbetçi yazılımcı":
        "Alarmların nöbetçi hemşire ve doktorların telefonlarına anlık bildirim olarak düşmesi için şablonu yapılandırıyorsun. Nöbetçi yazılımcı olarak bildirim içeriğinde hangi verilerin yer alacağını belirle.",
      "Test mühendisi":
        "Mobil bildirim akışının son kabul kontrolünü yapıyorsun. Test mühendisi olarak anlık bildirim içeriğinde hangi bilgilerin yer alacağına karar ver.",
      "Güvenlik uzmanı":
        "Alarmlar nöbetçi hemşire ve doktorların telefonlarına anlık bildirim olarak gönderilecek. Güvenlik uzmanı olarak bildirim içeriğinde hangi bilginin yer alacağına karar ver.",
    },
    contextLine: "Durum: nöbetçi ekip telefon bildirim şablonu bekleniyor.",
    optionA: {
      key: "A",
      label: "Bildirimde bebek adını maskele, sadece oda no gönder",
      whatHappened:
        "Nöbetçi ekip kilit ekranında yalnızca oda numarasını ve uyarı kodunu gördü. Kimlik ve tanı bilgisi yalnız yetkili hastane ekranında açıldı.",
      whyItHappened:
        "KVKK kapsamında özel nitelikli kişisel sağlık verileri kilitsiz veya herkesin görebileceği telefon ekranlarında yer almamalıdır. Veri minimizasyonu gizliliği korur.",
    },
    optionB: {
      key: "B",
      label: "Ad ve tanıyı olduğu gibi gönder",
      whatHappened:
        "Bebek adı ve tanı bilgisi kilitli telefon ekranlarına ve bildirim sunucusuna açık metin olarak düştü. Ciddi bir KVKK veri ihlali oluştu.",
      whyItHappened:
        "Kişisel sağlık verileri açık telefon ekranlarında ve üçüncü taraf bildirim kanallarında görünmemelidir. Gereksiz veri paylaşımı hem yasal ihlal hem gizlilik riskidir.",
    },
    timeoutWhatHappened:
      "60 saniye dolduğu için maskesiz bildirim seçeneği (B) işlendi. Ad ve tanı bilgisi kilit ekranlarına açık şekilde gönderildi.",
    timeoutWhyItHappened:
      "Zamanında veri maskeleme uygulanmadığında özel nitelikli kişisel sağlık verileri KVKK'ya aykırı biçimde dışarı sızar.",
    failureSummary: "Karar 3 (KVKK) — Kişisel sağlık verisi açık bildirimle sızdı",
  },
];

export const GOOD_ENDING_TITLE = "İyi Son: 03:20 alarm geri geldi, veri güvende";
export const BAD_ENDING_TITLE = "Kötü Son";
