import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { InviteWizard } from "@/components/landing/invite-wizard";
import { BOT_USERNAME } from "@/lib/telegram";

export const metadata: Metadata = {
  title: "Bepul onlayn to‘y taklifnomasi — 2 daqiqada",
  description: "Ro‘yxatdan o‘tmasdan to‘y taklifnomasini yarating: 12 ta milliy va zamonaviy dizayn, surat va musiqa. Telegram orqali PNG rasm, chop etish uchun PDF va onlayn havolani bepul oling.",
};

export default async function Home() {
  const user = await getUser();
  return <InviteWizard loggedIn={!!user} botUsername={BOT_USERNAME} />;
}
