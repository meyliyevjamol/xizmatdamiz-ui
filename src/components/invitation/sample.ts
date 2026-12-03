import type { CardData } from "./types";

export const sampleCardData: CardData = {
  groomName: "Aziz",
  brideName: "Madina",
  weddingDate: "2027-06-14T00:00:00.000Z",
  headline: "Nikoh to‘yimizga taklif etamiz",
  message:
    "Hayotimizdagi eng baxtli kunni siz bilan birga nishonlashni istaymiz. Marhamat qilib, to‘yimizning aziz mehmoni bo‘ling!",
  hosts: "Hurmat bilan, Karimovlar va Rahimovlar oilasi",
  url: "https://xizmatdamiz24.netlify.app/t/aziz-va-madina",
  events: [
    {
      kind: "nahorgi_osh",
      title: "Nahorgi osh",
      date: "2027-06-14T00:00:00.000Z",
      time: "06:00",
      placeName: "Kuyovning uyi",
      address: "Toshkent, Yunusobod tumani, 4-kvartal, 12-uy",
      lat: 41.3646,
      lng: 69.2873,
    },
    {
      kind: "bazm",
      title: "To‘y bazmi",
      date: "2027-06-14T00:00:00.000Z",
      time: "18:00",
      placeName: "“Navro‘z” to‘yxonasi",
      address: "Toshkent, Chilonzor tumani, Bunyodkor ko‘chasi, 15",
      lat: 41.2856,
      lng: 69.2034,
    },
  ],
};
