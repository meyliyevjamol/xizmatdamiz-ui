import type { Metadata, Viewport } from "next";
import { Alex_Brush, Cinzel, Cormorant_Garamond, Dancing_Script, Great_Vibes, Manrope, Marcellus, Montserrat, Pinyon_Script, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { TelegramBridge } from "@/components/telegram-bridge";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "latin-ext", "cyrillic"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});
const vibes = Great_Vibes({ variable: "--font-vibes", subsets: ["latin", "latin-ext"], weight: "400" });
const marcellus = Marcellus({ variable: "--font-marcellus", subsets: ["latin", "latin-ext"], weight: "400" });
// Invitation name fonts — not preloaded, the browser fetches only the ones actually used.
const pinyon = Pinyon_Script({ variable: "--font-pinyon", subsets: ["latin", "latin-ext"], weight: "400", preload: false });
const alex = Alex_Brush({ variable: "--font-alex", subsets: ["latin", "latin-ext"], weight: "400", preload: false });
const dancing = Dancing_Script({ variable: "--font-dancing", subsets: ["latin", "latin-ext"], weight: ["500", "700"], preload: false });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin", "latin-ext"], weight: ["400", "600"], style: ["normal", "italic"], preload: false });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin", "latin-ext"], weight: ["400", "600"], preload: false });
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin", "latin-ext"], weight: ["400", "600"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.URL ?? "http://localhost:3000"),
  title: {
    default: "Xizmatdamiz24 — to‘y taklifnomasi va xarajatlar kalkulyatori",
    template: "%s · Xizmatdamiz24",
  },
  description:
    "Onlayn to‘y taklifnomasi, chop etishga tayyor PDF, xaritadagi manzil, to‘yona va to‘y xarajatlari kalkulyatori — barchasi bir joyda.",
};

export const viewport: Viewport = { themeColor: "#fbf8f3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="uz"
      className={`${manrope.variable} ${cormorant.variable} ${vibes.variable} ${marcellus.variable} ${pinyon.variable} ${alex.variable} ${dancing.variable} ${playfair.variable} ${cinzel.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <TelegramBridge />
        {children}
        <Toaster position="top-center" toastOptions={{ style: { fontFamily: "var(--font-sans)", borderRadius: 14 } }} />
      </body>
    </html>
  );
}
