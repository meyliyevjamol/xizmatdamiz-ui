/** Background music for the online invitation. Generated in the browser (Web Audio) — no licensing issues. */
export const MUSIC_TRACKS = [
  { id: "nafis", label: "Nafis", hint: "Musiqa qutisi, sokin" },
  { id: "bahor", label: "Bahor", hint: "Nay ohangi, yengil" },
  { id: "kecha", label: "Oqshom", hint: "Iliq akkordlar" },
  { id: "sharq", label: "Sharq", hint: "Sharqona kuy, doira" },
] as const;
export const MUSIC_IDS: string[] = MUSIC_TRACKS.map((t) => t.id);
