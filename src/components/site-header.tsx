import { getUser } from "@/lib/auth";
import { BOT_USERNAME } from "@/lib/telegram";
import { SiteHeaderView } from "./site-nav";

export async function SiteHeader() {
  const user = await getUser();
  return <SiteHeaderView loggedIn={!!user} botUsername={BOT_USERNAME} />;
}
