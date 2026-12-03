import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { QuickCalculator } from "@/components/landing/quick-calculator";
import { BOT_USERNAME } from "@/lib/telegram";

export const metadata: Metadata = {
  title: "To‘y xarajatlari kalkulyatori — 1 daqiqada",
  description: "Hudud, mehmonlar soni va to‘y darajasini tanlang — to‘yxona, nahorgi osh, artistlar, libos va dekor uchun taxminiy summa darhol chiqadi. To‘liq 40 bandli smetani Telegram’ga bepul oling.",
};

export default async function CalculatorPage() {
  const user = await getUser();
  return <QuickCalculator loggedIn={!!user} botUsername={BOT_USERNAME} />;
}
