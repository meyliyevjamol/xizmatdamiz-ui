export type CardEvent = {
  id?: string;
  kind: string;
  title: string;
  date: string | null; // ISO
  time: string | null;
  placeName: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  mapUrl?: string | null;
};

export type CardData = {
  groomName: string;
  brideName: string;
  weddingDate: string | null; // ISO
  headline: string;
  message: string;
  hosts: string | null;
  events: CardEvent[];
  url: string;
  fontId?: string | null;
  photoUrl?: string | null;
};

export type TemplateId = string;
