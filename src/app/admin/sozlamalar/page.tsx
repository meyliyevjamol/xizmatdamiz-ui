import { requirePanel } from "@/lib/admin-auth";
import { getSetting } from "@/lib/settings";
import { PageTitle } from "@/components/ui/card";
import { AdminSettings } from "./settings-form";

export default async function AdminSettingsPage() {
  const me = await requirePanel();
  return (
    <>
      <PageTitle title="Sozlamalar" />
      <AdminSettings login={me.login} telegramLinked={!!me.telegramId} channel={await getSetting("vendor_channel_title")} />
    </>
  );
}
