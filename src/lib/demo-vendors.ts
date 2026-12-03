/* Demo catalogue so the site doesn't look empty. All names are fictional and flagged isDemo (shown with a "Namuna" badge, no contacts). */

type Pkg = { name: string; price: number; unit: "FIXED" | "PER_PERSON" | "PER_HOUR"; description?: string };
type Demo = {
  name: string;
  category: string;
  region: string;
  district: string;
  address: string;
  lat?: number;
  lng?: number;
  description: string;
  priceFrom: number;
  priceUnit: "FIXED" | "PER_PERSON" | "PER_HOUR";
  capacityMin?: number;
  capacityMax?: number;
  rating: number;
  reviews: number;
  tags: string[];
  isVerified?: boolean;
  packages: Pkg[];
};

const T = "Toshkent shahri";

export const DEMO_VENDORS: Demo[] = [
  // To'yxonalar
  {
    name: "Oq Saroy Grand Hall", category: "toyxona", region: T, district: "Yunusobod", address: "Yunusobod tumani, Amir Temur ko‘chasi", lat: 41.3602, lng: 69.2881,
    description: "Ikki zalli zamonaviy to‘yxona: katta zal 600 kishilik, kichik zal 250 kishilik. Sahna, LED ekran, professional ovoz va yorug‘lik tizimi, keng avtoturargoh.",
    priceFrom: 230_000, priceUnit: "PER_PERSON", capacityMin: 150, capacityMax: 600, rating: 4.8, reviews: 126, isVerified: true,
    tags: ["Avtoturargoh", "LED ekran", "Ikki zal", "Kelin xonasi"],
    packages: [
      { name: "Standart menyu", price: 230_000, unit: "PER_PERSON", description: "4 xil salat, 2 issiq taom, meva, ichimliklar" },
      { name: "Premium menyu", price: 320_000, unit: "PER_PERSON", description: "6 xil salat, 3 issiq taom, shashlik, tort" },
      { name: "Kichik zal (to‘liq)", price: 45_000_000, unit: "FIXED", description: "250 kishigacha, standart menyu bilan" },
    ],
  },
  {
    name: "Bog‘ishamol Koshonasi", category: "toyxona", region: T, district: "Chilonzor", address: "Chilonzor tumani, Bunyodkor shoh ko‘chasi", lat: 41.2856, lng: 69.2034,
    description: "Klassik uslubdagi milliy to‘yxona. Ganchkor naqshlar, billur qandillar, yozgi ochiq hovli.",
    priceFrom: 180_000, priceUnit: "PER_PERSON", capacityMin: 100, capacityMax: 450, rating: 4.6, reviews: 88,
    tags: ["Milliy uslub", "Yozgi hovli", "Avtoturargoh"],
    packages: [
      { name: "Milliy menyu", price: 180_000, unit: "PER_PERSON" },
      { name: "Kengaytirilgan menyu", price: 245_000, unit: "PER_PERSON" },
    ],
  },
  {
    name: "Navbahor Palace", category: "toyxona", region: T, district: "Mirzo Ulug‘bek", address: "Mirzo Ulug‘bek tumani, Buyuk Ipak yo‘li", lat: 41.3265, lng: 69.3346,
    description: "Katta to‘ylar uchun 1000 kishilik zal. Ikki qavatli sahna, valet parking va VIP xonalar.",
    priceFrom: 290_000, priceUnit: "PER_PERSON", capacityMin: 300, capacityMax: 1000, rating: 4.9, reviews: 204, isVerified: true,
    tags: ["1000 kishi", "VIP xona", "Valet parking"],
    packages: [
      { name: "Gold menyu", price: 290_000, unit: "PER_PERSON" },
      { name: "Platinum menyu", price: 380_000, unit: "PER_PERSON", description: "Choy-shirinlik stoli va milliy dasturxon bilan" },
    ],
  },
  {
    name: "Samarqand Ziyo Zali", category: "toyxona", region: "Samarqand", district: "Samarqand sh.", address: "Samarqand shahri, Universitet xiyoboni",
    description: "Samarqanddagi ko‘rkam to‘yxona. Registon uslubidagi interyer, 500 kishilik zal.",
    priceFrom: 150_000, priceUnit: "PER_PERSON", capacityMin: 100, capacityMax: 500, rating: 4.7, reviews: 61,
    tags: ["Sharqona interyer", "Avtoturargoh"],
    packages: [{ name: "To‘y menyusi", price: 150_000, unit: "PER_PERSON" }],
  },
  {
    name: "Buxoro Mehmonxona Zali", category: "toyxona", region: "Buxoro", district: "Buxoro sh.", address: "Buxoro shahri, Mustaqillik ko‘chasi",
    description: "Ixcham va shinam zal, 300 kishigacha bo‘lgan to‘ylar uchun.",
    priceFrom: 120_000, priceUnit: "PER_PERSON", capacityMin: 80, capacityMax: 300, rating: 4.5, reviews: 34,
    tags: ["Shinam", "Markazda"],
    packages: [{ name: "Standart menyu", price: 120_000, unit: "PER_PERSON" }],
  },
  // Oshpaz
  {
    name: "Usta Rustam oshxonasi", category: "oshpaz", region: T, district: "Sergeli", address: "Sergeli tumani",
    description: "Nahorgi osh uchun 30 yillik tajribali oshpaz. Qozon, o‘choq, xizmatchilar va idish-tovoq bilan.",
    priceFrom: 3_000_000, priceUnit: "FIXED", rating: 4.9, reviews: 143, isVerified: true,
    tags: ["Nahorgi osh", "Qozon bilan", "Xizmatchilar"],
    packages: [
      { name: "300 kishilik osh (xizmat)", price: 3_000_000, unit: "FIXED", description: "Mahsulot mijozdan" },
      { name: "Osh mahsulotlari bilan", price: 45_000, unit: "PER_PERSON", description: "Guruch, go‘sht, yog‘, sabzi — hammasi" },
    ],
  },
  {
    name: "Choyxona Catering", category: "oshpaz", region: T, district: "Yakkasaroy", address: "Yakkasaroy tumani",
    description: "Uyda o‘tadigan marosimlar uchun to‘liq catering: osh, somsa, salatlar, choy-shirinlik.",
    priceFrom: 60_000, priceUnit: "PER_PERSON", rating: 4.6, reviews: 52,
    tags: ["Catering", "Uyga chiqish"],
    packages: [
      { name: "Nahorgi osh to‘plami", price: 60_000, unit: "PER_PERSON" },
      { name: "Kelin salom dasturxoni", price: 90_000, unit: "PER_PERSON" },
    ],
  },
  // Karnay
  {
    name: "Shodiyona karnay-surnay guruhi", category: "karnay", region: T, district: "Olmazor", address: "Olmazor tumani",
    description: "3 karnay, 2 surnay va 2 doira. Nahorgi osh, kelin olib kelish va bazm uchun.",
    priceFrom: 2_500_000, priceUnit: "FIXED", rating: 4.8, reviews: 97, isVerified: true,
    tags: ["Nahorgi osh", "Kelin olib kelish"],
    packages: [
      { name: "Nahorgi osh (2 soat)", price: 2_500_000, unit: "FIXED" },
      { name: "Butun kun", price: 5_500_000, unit: "FIXED" },
    ],
  },
  {
    name: "Navro‘z doira ansambli", category: "karnay", region: "Toshkent viloyati", district: "Chirchiq sh.", address: "Chirchiq shahri",
    description: "Doira, nay va karnay-surnay bilan milliy kuylar. Raqqosalar guruhi ham mavjud.",
    priceFrom: 3_000_000, priceUnit: "FIXED", rating: 4.5, reviews: 28,
    tags: ["Raqqosalar", "Milliy kuylar"],
    packages: [{ name: "Bazm (3 soat)", price: 3_000_000, unit: "FIXED" }],
  },
  // Artist
  {
    name: "Tamada Jahongir", category: "artist", region: T, district: "Shayxontohur", address: "Toshkent shahri",
    description: "Kulgili va madaniyatli boshlovchi. Ssenariy, o‘yinlar va DJ bilan birga.",
    priceFrom: 6_000_000, priceUnit: "FIXED", rating: 4.9, reviews: 112, isVerified: true,
    tags: ["Boshlovchi", "DJ bilan"],
    packages: [
      { name: "Boshlovchi", price: 6_000_000, unit: "FIXED" },
      { name: "Boshlovchi + DJ", price: 9_000_000, unit: "FIXED" },
    ],
  },
  {
    name: "Ovoz Live Band", category: "artist", region: T, district: "Mirobod", address: "Toshkent shahri",
    description: "Jonli ijro: xonanda, klavishli, gitara va saksofon. O‘zbek va xorijiy repertuar.",
    priceFrom: 12_000_000, priceUnit: "FIXED", rating: 4.7, reviews: 45,
    tags: ["Jonli musiqa", "Saksofon"],
    packages: [{ name: "2 soatlik dastur", price: 12_000_000, unit: "FIXED" }],
  },
  // Dekor
  {
    name: "Gulsara Dekor Studio", category: "dekor", region: T, district: "Yunusobod", address: "Yunusobod tumani",
    description: "Zal dekori, kelin-kuyov stoli, gul kompozitsiyalari va fotozona. 3D vizualizatsiya bepul.",
    priceFrom: 8_000_000, priceUnit: "FIXED", rating: 4.8, reviews: 76, isVerified: true,
    tags: ["Fotozona", "Jonli gullar", "3D dizayn"],
    packages: [
      { name: "Kelin-kuyov stoli", price: 8_000_000, unit: "FIXED" },
      { name: "To‘liq zal dekori", price: 25_000_000, unit: "FIXED" },
    ],
  },
  {
    name: "Lola Flowers", category: "dekor", region: "Samarqand", district: "Samarqand sh.", address: "Samarqand shahri",
    description: "Kelin guldastasi, mashina bezagi va kichik zal dekori.",
    priceFrom: 1_200_000, priceUnit: "FIXED", rating: 4.6, reviews: 19,
    tags: ["Guldasta", "Mashina bezagi"],
    packages: [
      { name: "Kelin guldastasi", price: 1_200_000, unit: "FIXED" },
      { name: "Kortej bezagi", price: 2_500_000, unit: "FIXED" },
    ],
  },
  // Foto
  {
    name: "Kadr Wedding Studio", category: "foto", region: T, district: "Mirzo Ulug‘bek", address: "Toshkent shahri",
    description: "2 fotograf, 2 videograf, dron va love story. Tayyor film 3 hafta ichida.",
    priceFrom: 9_000_000, priceUnit: "FIXED", rating: 4.9, reviews: 158, isVerified: true,
    tags: ["Dron", "Love story", "4K"],
    packages: [
      { name: "To‘y kuni (foto + video)", price: 9_000_000, unit: "FIXED" },
      { name: "To‘liq paket + love story", price: 15_000_000, unit: "FIXED" },
    ],
  },
  {
    name: "Lahza Foto", category: "foto", region: "Andijon", district: "Andijon sh.", address: "Andijon shahri",
    description: "Reportaj uslubidagi to‘y suratlari va qisqa klip.",
    priceFrom: 4_500_000, priceUnit: "FIXED", rating: 4.5, reviews: 23,
    tags: ["Reportaj", "Klip"],
    packages: [{ name: "Foto + klip", price: 4_500_000, unit: "FIXED" }],
  },
  // Libos
  {
    name: "Malika Bridal Salon", category: "libos", region: T, district: "Chilonzor", address: "Chilonzor tumani",
    description: "Kelinlik liboslari ijarasi va tikish. 300 dan ortiq model, individual moslash.",
    priceFrom: 3_500_000, priceUnit: "FIXED", rating: 4.7, reviews: 64,
    tags: ["Ijara", "Tikish", "Milliy libos"],
    packages: [
      { name: "Libos ijarasi", price: 3_500_000, unit: "FIXED" },
      { name: "Kelin salom milliy libosi", price: 2_000_000, unit: "FIXED" },
    ],
  },
  {
    name: "Janob Kostyum", category: "libos", region: T, district: "Mirobod", address: "Toshkent shahri",
    description: "Kuyov kostyumlari: tayyor va buyurtma asosida.",
    priceFrom: 2_800_000, priceUnit: "FIXED", rating: 4.6, reviews: 31,
    tags: ["Kuyov", "Buyurtma"],
    packages: [{ name: "Klassik kostyum", price: 2_800_000, unit: "FIXED" }],
  },
  // Salon
  {
    name: "Nafosat Beauty", category: "salon", region: T, district: "Yakkasaroy", address: "Yakkasaroy tumani",
    description: "Kelin turmagi, makiyaj va manikyur. Sinov makiyaj bepul.",
    priceFrom: 2_000_000, priceUnit: "FIXED", rating: 4.8, reviews: 89, isVerified: true,
    tags: ["Sinov bepul", "Uyga chiqish"],
    packages: [
      { name: "Kelin obrazi", price: 2_000_000, unit: "FIXED" },
      { name: "Kelin + 2 dugona", price: 3_500_000, unit: "FIXED" },
    ],
  },
  // Kortej
  {
    name: "Oq Kortej", category: "kortej", region: T, district: "Uchtepa", address: "Toshkent shahri",
    description: "Oq rangli premium avtomobillar kortejasi, bezak bilan.",
    priceFrom: 600_000, priceUnit: "PER_HOUR", rating: 4.6, reviews: 40,
    tags: ["Bezak bilan", "Haydovchi"],
    packages: [
      { name: "Kelin mashinasi (soatiga)", price: 600_000, unit: "PER_HOUR" },
      { name: "5 mashinalik kortej (4 soat)", price: 9_000_000, unit: "FIXED" },
    ],
  },
  // Tort
  {
    name: "Shirin Lahzalar", category: "tort", region: T, district: "Yunusobod", address: "Toshkent shahri",
    description: "Ko‘p qavatli to‘y tortlari, shirinlik stoli va bonbonyerkalar.",
    priceFrom: 2_500_000, priceUnit: "FIXED", rating: 4.8, reviews: 57,
    tags: ["Ko‘p qavatli", "Bonbonyerka"],
    packages: [
      { name: "3 qavatli tort", price: 2_500_000, unit: "FIXED" },
      { name: "Bonbonyerka", price: 15_000, unit: "PER_PERSON" },
    ],
  },
  // Zargar
  {
    name: "Oltin Uzuk Zargarlik", category: "zargar", region: T, district: "Shayxontohur", address: "Toshkent shahri",
    description: "Nikoh uzuklari, kelin uchun to‘plamlar. Gravyura bepul.",
    priceFrom: 6_000_000, priceUnit: "FIXED", rating: 4.7, reviews: 38,
    tags: ["Gravyura", "585 oltin"],
    packages: [
      { name: "Nikoh uzuklari (juft)", price: 8_000_000, unit: "FIXED" },
      { name: "Kelin to‘plami", price: 18_000_000, unit: "FIXED" },
    ],
  },
  // Matbaa
  {
    name: "Naqsh Print", category: "matbaa", region: T, district: "Chilonzor", address: "Toshkent shahri",
    description: "Taklifnomalarni premium qog‘ozda chop etish: oltin folga, bo‘rttirma, konvert. Xizmatdamiz24 PDF fayllarini to‘g‘ridan-to‘g‘ri qabul qiladi.",
    priceFrom: 6_000, priceUnit: "FIXED", rating: 4.8, reviews: 44, isVerified: true,
    tags: ["Oltin folga", "Konvert", "PDF qabul"],
    packages: [
      { name: "A5 taklifnoma (dona)", price: 6_000, unit: "FIXED" },
      { name: "Folga + konvert (dona)", price: 14_000, unit: "FIXED" },
    ],
  },
];
