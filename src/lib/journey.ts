/* The Uzbek wedding journey: stages → concrete things to do, who usually does them, and where to get them. */

export type JourneySide = "KUYOV" | "KELIN" | "UMUMIY";
export type JourneyLink = { label: string; to: "taklifnoma" | "tadbirlar" | "mehmonlar" | "xarajatlar" | "vazifalar" | "oila" | "chop-etish" } | { label: string; url: string };

export type JourneyItem = {
  id: string;
  title: string;
  desc: string;
  side: JourneySide;
  /** vendor categories for "Qayerdan?" */
  cats?: string[];
  link?: JourneyLink;
};

export type JourneyStage = {
  id: StageId;
  title: string;
  short: string;
  emoji: string;
  question: string; // how it's phrased in onboarding
  hint: string;
  items: JourneyItem[];
};

export type StageId = "sovchilik" | "fotiha" | "nikoh" | "toy" | "kun" | "keyin";

export const JOURNEY: JourneyStage[] = [
  {
    id: "sovchilik",
    title: "Tanishuv va sovchilik",
    short: "Sovchilik",
    emoji: "🤝",
    question: "Endi tanishdik, sovchilik boshlanmoqda",
    hint: "Ikki oila tanishadi, sovchilar boriladi",
    items: [
      { id: "sov_tanishuv", title: "Ikki oilani tanishtirish", desc: "Avval yaqin qarindoshlar orqali niyat bildiriladi. Oilalar bir-birini yaxshiroq bilishi uchun suhbat qiling.", side: "UMUMIY", link: { label: "Oilani taklif qilish", to: "oila" } },
      { id: "sov_sovchi", title: "Sovchilarni tanlash va yuborish", desc: "Odatda kuyovning onasi, ammasi yoki xolasi boradi. Bir necha marta borish odatiy hol — shoshilmang.", side: "KUYOV" },
      { id: "sov_dasturxon", title: "Sovchilar uchun dasturxon", desc: "Kelin xonadoni sovchilarni choy-dasturxon bilan kutib oladi. Xarajatlar ro‘yxatida bor.", side: "KELIN", link: { label: "Xarajatlar", to: "xarajatlar" } },
      { id: "sov_rozilik", title: "Rozilik va fotiha kunini kelishish", desc: "Ikki tomon rozi bo‘lgach, fotiha (non sindirish) kunini birga belgilang.", side: "UMUMIY" },
    ],
  },
  {
    id: "fotiha",
    title: "Fotiha (non sindirish)",
    short: "Fotiha",
    emoji: "🍞",
    question: "Fotiha bo‘ldi yoki yaqinda bo‘ladi",
    hint: "Non sindiriladi, sarpo va uzuk beriladi",
    items: [
      { id: "fot_sana", title: "Fotiha kunini va mehmonlarni belgilash", desc: "Fotihaga odatda yaqin qarindoshlar va mahalla oqsoqollari chaqiriladi.", side: "UMUMIY" },
      { id: "fot_dasturxon", title: "Fotiha dasturxoni va osh", desc: "Kelin tomoni dasturxon tuzaydi. Oshpaz kerak bo‘lsa — katalogdan toping.", side: "KELIN", cats: ["oshpaz"] },
      { id: "fot_sarpo", title: "Kelin uchun sarpo", desc: "Kuyov tomoni kelinga kiyim-kechak va sovg‘alar tayyorlaydi.", side: "KUYOV", cats: ["libos"] },
      { id: "fot_uzuk", title: "Unashtirish uzugi", desc: "Uzuk o‘lchamini oldindan bilib oling. Gravyura uchun zargarga vaqt qoldiring.", side: "KUYOV", cats: ["zargar"] },
      { id: "fot_toysana", title: "To‘y sanasini kelishish", desc: "Sanani belgilashdan oldin to‘yxonalarning bo‘sh kunlarini tekshiring — mashhurlari oylar oldin band bo‘ladi.", side: "UMUMIY", cats: ["toyxona"] },
    ],
  },
  {
    id: "nikoh",
    title: "Nikoh (FHDYo) ga tayyorgarlik",
    short: "FHDYo",
    emoji: "📜",
    question: "Nikohdan o‘tishga (FHDYo) tayyorlanyapmiz",
    hint: "Tibbiy ko‘rik, ariza, uzuklar",
    items: [
      { id: "nik_tibbiy", title: "Nikohdan oldingi tibbiy ko‘rik", desc: "Kelin va kuyov oilaviy poliklinikada majburiy tibbiy ko‘rikdan o‘tib, ma’lumotnoma oladi. Natijalar bir necha kunda tayyor bo‘ladi — erta boshlang.", side: "UMUMIY" },
      { id: "nik_ariza", title: "FHDYo ga ariza topshirish", desc: "Ariza FHDYo bo‘limida yoki my.gov.uz orqali onlayn beriladi, ikkalangizning pasportingiz kerak. Nikoh ariza berilgandan keyin belgilangan muddat o‘tib qayd etiladi — muddatni FHDYo’dan aniqlab, sanani shunga qarab rejalashtiring.", side: "UMUMIY", link: { label: "my.gov.uz", url: "https://my.gov.uz" } },
      { id: "nik_boj", title: "Davlat bojini to‘lash", desc: "Miqdorini FHDYo yoki my.gov.uz da aniqlang va kvitansiyani saqlab qo‘ying.", side: "KUYOV" },
      { id: "nik_uzuk", title: "Nikoh uzuklari", desc: "Juft uzuklar. O‘lchamni oldindan oling, tayyorlash uchun vaqt kerak bo‘lishi mumkin.", side: "KUYOV", cats: ["zargar"] },
      { id: "nik_libos", title: "Nikoh kuni uchun libos va kostyum", desc: "Nikoh kuni uchun alohida libos yoki to‘y libosining o‘zi. Kelin saloniga oldindan yoziling.", side: "UMUMIY", cats: ["libos", "salon"] },
      { id: "nik_foto", title: "Nikoh kuni fotosessiya", desc: "FHDYo’dan keyin shahar bo‘ylab fotosessiya — fotografni oldindan band qiling.", side: "UMUMIY", cats: ["foto"] },
      { id: "nik_mashina", title: "Mashina va gul", desc: "Kelin mashinasi, bezak va kelin guldastasi.", side: "KUYOV", cats: ["kortej", "dekor"] },
    ],
  },
  {
    id: "toy",
    title: "To‘yga tayyorgarlik",
    short: "To‘yga tayyorgarlik",
    emoji: "🎉",
    question: "To‘y sanasi bor, to‘yga tayyorlanyapmiz",
    hint: "To‘yxona, osh, musiqa, taklifnoma",
    items: [
      { id: "toy_toyxona", title: "To‘yxonani band qilish", desc: "Sig‘imi, menyu narxi, avtoturargoh va zal bezagini so‘rang. Shartnoma va oldindan to‘lovni rasmiylashtiring.", side: "KUYOV", cats: ["toyxona"] },
      { id: "toy_mehmon", title: "Mehmonlar ro‘yxatini tuzish", desc: "Ikki tomon alohida ro‘yxat tuzadi. Mehmonlar soni to‘yxona va osh narxiga bevosita ta’sir qiladi.", side: "UMUMIY", link: { label: "Xarajatlar", to: "xarajatlar" } },
      { id: "toy_taklifnoma", title: "Taklifnoma tayyorlash va tarqatish", desc: "Onlayn taklifnomani shu yerda yarating, Telegram’da yuboring. Qog‘ozdagisi uchun PDF yuklab, bosmaxonaga bering.", side: "UMUMIY", cats: ["matbaa"], link: { label: "Taklifnoma yaratish", to: "taklifnoma" } },
      { id: "toy_osh", title: "Nahorgi osh: oshpaz va mahsulotlar", desc: "Oshpaz bilan necha kishilik osh, guruch va go‘sht miqdorini kelishing. Karnay-surnay ham kerak bo‘ladi.", side: "KUYOV", cats: ["oshpaz", "karnay"] },
      { id: "toy_musiqa", title: "Xonanda, tamada va karnay-surnay", desc: "Yaxshi artistlar oldindan band bo‘ladi. Dastur va vaqtini kelishib oling.", side: "KUYOV", cats: ["artist", "karnay"] },
      { id: "toy_dekor", title: "Zal dekori va tort", desc: "Kelin-kuyov stoli, fotozona va gullar. To‘y tortini 1–2 hafta oldin buyurtma qiling.", side: "UMUMIY", cats: ["dekor", "tort"] },
      { id: "toy_foto", title: "Foto va video operator", desc: "Portfoliosini ko‘ring, tayyor film qachon berilishini kelishing.", side: "UMUMIY", cats: ["foto"] },
      { id: "toy_libos", title: "Kelinlik libosi va kelin saloni", desc: "Libos tanlash va moslash bir necha marta borishni talab qiladi. Salonda sinov makiyajini qiling.", side: "UMUMIY", cats: ["libos", "salon"] },
      { id: "toy_sep", title: "Sep va uy jihozlari", desc: "Kelin tomoni sep, mebel va maishiy texnikani tayyorlaydi. Ro‘yxat tuzib, xarajatlarga kiriting.", side: "KELIN", link: { label: "Xarajatlar", to: "xarajatlar" } },
      { id: "toy_kortej", title: "Kortej", desc: "Kelin olib kelish uchun mashinalar va bezak.", side: "KUYOV", cats: ["kortej"] },
      { id: "toy_qizbazm", title: "Sabzi to‘g‘rar va qiz bazmi", desc: "To‘ydan bir-ikki kun oldin o‘tkaziladi. Mehmonlar va dasturxonni belgilang.", side: "UMUMIY" },
    ],
  },
  {
    id: "kun",
    title: "To‘y kuni",
    short: "To‘y kuni",
    emoji: "💍",
    question: "To‘y juda yaqin — 2 haftadan kam qoldi",
    hint: "Oxirgi tekshiruvlar va mas’ullar",
    items: [
      { id: "kun_dastur", title: "Kun dasturini tasdiqlash", desc: "Nahorgi osh, kelin olib kelish va bazm vaqtlari hamma uchun aniq bo‘lsin.", side: "UMUMIY", link: { label: "Tadbirlar", to: "tadbirlar" } },
      { id: "kun_masul", title: "Mas’ullarni belgilash", desc: "Kim mehmon kutadi, kim oshxonada, kim kelinni olib keladi — vazifa qilib taqsimlang.", side: "UMUMIY", link: { label: "Vazifalar", to: "vazifalar" } },
      { id: "kun_rsvp", title: "Kim kelishini tekshirish", desc: "Taklifnoma orqali javob berganlarni ko‘ring va to‘yxonaga aniq sonni ayting.", side: "UMUMIY", link: { label: "Mehmonlar", to: "mehmonlar" } },
      { id: "kun_tolov", title: "Qolgan to‘lovlarni tayyorlash", desc: "Kimga qancha to‘lanishi kerakligini tekshiring — naqd pulni oldindan ajrating.", side: "UMUMIY", link: { label: "Xarajatlar", to: "xarajatlar" } },
    ],
  },
  {
    id: "keyin",
    title: "To‘ydan keyin",
    short: "To‘ydan keyin",
    emoji: "🌸",
    question: "To‘y o‘tdi — kelin salom, charlar",
    hint: "Kelin salom, charlar, rahmat",
    items: [
      { id: "key_kelinsalom", title: "Kelin salom", desc: "Ertalabki dasturxon, milliy libos va musiqachilar.", side: "KUYOV", cats: ["oshpaz", "libos"] },
      { id: "key_charlar", title: "Charlar (kelin ko‘rdi)", desc: "Qarindoshlar kelin-kuyovni mehmonga chaqiradi. Ro‘yxat va navbatni tuzing.", side: "UMUMIY" },
      { id: "key_rahmat", title: "Mehmonlarga rahmat aytish", desc: "Kelgan mehmonlar va to‘yona yuborganlarga rahmat xabarini yuboring.", side: "UMUMIY", link: { label: "Mehmonlar", to: "mehmonlar" } },
      { id: "key_hisob", title: "Xarajatlarni yakunlash", desc: "Barcha to‘lovlar yopilganini tekshiring.", side: "UMUMIY", link: { label: "Xarajatlar", to: "xarajatlar" } },
    ],
  },
];

export const STAGE_IDS = JOURNEY.map((s) => s.id);
export function stageOf(id: string | null | undefined) {
  return JOURNEY.find((s) => s.id === id) ?? JOURNEY[3];
}
export function stageIndex(id: string | null | undefined) {
  return Math.max(0, JOURNEY.findIndex((s) => s.id === id));
}
export const ALL_ITEM_IDS = new Set(JOURNEY.flatMap((s) => s.items.map((i) => i.id)));
