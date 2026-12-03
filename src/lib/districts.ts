/** Uzbekistan: regions → districts (tumanlar) and cities of regional subordination (sh.). */
export const DISTRICTS: Record<string, string[]> = {
  "Toshkent shahri": [
    "Bektemir", "Chilonzor", "Mirobod", "Mirzo Ulug‘bek", "Olmazor", "Sergeli", "Shayxontohur", "Uchtepa", "Yakkasaroy", "Yangihayot", "Yashnobod", "Yunusobod",
  ],
  "Toshkent viloyati": [
    "Nurafshon sh.", "Olmaliq sh.", "Angren sh.", "Bekobod sh.", "Chirchiq sh.", "Ohangaron sh.", "Yangiyo‘l sh.",
    "Bekobod tumani", "Bo‘ka", "Bo‘stonliq", "Chinoz", "Qibray", "Ohangaron tumani", "Oqqo‘rg‘on", "Parkent", "Piskent", "Quyichirchiq",
    "O‘rtachirchiq", "Toshkent tumani", "Yangiyo‘l tumani", "Yuqorichirchiq", "Zangiota",
  ],
  Samarqand: [
    "Samarqand sh.", "Kattaqo‘rg‘on sh.",
    "Bulung‘ur", "Ishtixon", "Jomboy", "Kattaqo‘rg‘on tumani", "Qo‘shrabot", "Narpay", "Nurobod", "Oqdaryo", "Paxtachi", "Payariq", "Pastdarg‘om",
    "Samarqand tumani", "Toyloq", "Urgut",
  ],
  Buxoro: [
    "Buxoro sh.", "Kogon sh.",
    "Buxoro tumani", "G‘ijduvon", "Jondor", "Kogon tumani", "Olot", "Peshku", "Qorako‘l", "Qorovulbozor", "Romitan", "Shofirkon", "Vobkent",
  ],
  Andijon: [
    "Andijon sh.", "Xonobod sh.",
    "Andijon tumani", "Asaka", "Baliqchi", "Bo‘ston", "Buloqboshi", "Izboskan", "Jalaquduq", "Xo‘jaobod", "Qo‘rg‘ontepa", "Marhamat", "Oltinko‘l",
    "Paxtaobod", "Shahrixon", "Ulug‘nor",
  ],
  "Farg‘ona": [
    "Farg‘ona sh.", "Qo‘qon sh.", "Marg‘ilon sh.", "Quvasoy sh.",
    "Bag‘dod", "Beshariq", "Buvayda", "Dang‘ara", "Farg‘ona tumani", "Furqat", "Oltiariq", "Qo‘shtepa", "Quva", "Rishton", "So‘x", "Toshloq",
    "Uchko‘prik", "O‘zbekiston", "Yozyovon",
  ],
  Namangan: [
    "Namangan sh.",
    "Chortoq", "Chust", "Davlatobod", "Kosonsoy", "Mingbuloq", "Namangan tumani", "Norin", "Pop", "To‘raqo‘rg‘on", "Uchqo‘rg‘on", "Uychi", "Yangiqo‘rg‘on",
  ],
  Qashqadaryo: [
    "Qarshi sh.", "Shahrisabz sh.",
    "Chiroqchi", "Dehqonobod", "G‘uzor", "Kasbi", "Kitob", "Koson", "Ko‘kdala", "Mirishkor", "Muborak", "Nishon", "Qamashi", "Qarshi tumani",
    "Shahrisabz tumani", "Yakkabog‘",
  ],
  Surxondaryo: [
    "Termiz sh.",
    "Angor", "Bandixon", "Boysun", "Denov", "Jarqo‘rg‘on", "Muzrabot", "Oltinsoy", "Qiziriq", "Qumqo‘rg‘on", "Sariosiyo", "Sherobod", "Sho‘rchi",
    "Termiz tumani", "Uzun",
  ],
  Xorazm: [
    "Urganch sh.", "Xiva sh.",
    "Bog‘ot", "Gurlan", "Hazorasp", "Xonqa", "Xiva tumani", "Qo‘shko‘pir", "Shovot", "Tuproqqal’a", "Urganch tumani", "Yangiariq", "Yangibozor",
  ],
  Navoiy: [
    "Navoiy sh.", "Zarafshon sh.", "G‘ozg‘on sh.",
    "Karmana", "Konimex", "Navbahor", "Nurota", "Qiziltepa", "Tomdi", "Uchquduq", "Xatirchi",
  ],
  Jizzax: [
    "Jizzax sh.",
    "Arnasoy", "Baxmal", "Do‘stlik", "Forish", "G‘allaorol", "Mirzacho‘l", "Paxtakor", "Sharof Rashidov", "Yangiobod", "Zafarobod", "Zarbdor", "Zomin",
  ],
  Sirdaryo: [
    "Guliston sh.", "Yangiyer sh.", "Shirin sh.",
    "Boyovut", "Guliston tumani", "Mirzaobod", "Oqoltin", "Sardoba", "Sayxunobod", "Sirdaryo tumani", "Xovos",
  ],
  "Qoraqalpog‘iston": [
    "Nukus sh.", "Taxiatosh sh.",
    "Amudaryo", "Beruniy", "Bo‘zatov", "Chimboy", "Ellikqal’a", "Kegeyli", "Mo‘ynoq", "Nukus tumani", "Qanliko‘l", "Qo‘ng‘irot", "Qorao‘zak",
    "Shumanay", "Taxtako‘pir", "To‘rtko‘l", "Xo‘jayli",
  ],
};

export function districtsOf(region: string | null | undefined) {
  return (region && DISTRICTS[region]) || [];
}

export function isDistrict(region: string | null | undefined, district: string | null | undefined) {
  return !!district && districtsOf(region).includes(district);
}

/** "Toshkent shahri, Chilonzor" */
export function placeLabel(region: string | null | undefined, district: string | null | undefined) {
  return [region, district].filter(Boolean).join(", ");
}
