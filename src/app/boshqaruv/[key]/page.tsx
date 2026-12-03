import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { adminPathOk, getAdmin } from "@/lib/admin-auth";
import { AdminLoginForm } from "./login-form";

export const metadata = { title: "Boshqaruv", robots: { index: false, follow: false } };

/** Secret admin entrance. Any other key → 404, so the panel can’t be discovered. */
export default async function AdminEntrance({ params }: PageProps<"/boshqaruv/[key]">) {
  const { key } = await params;
  if (!adminPathOk(key)) notFound();
  if (await getAdmin()) redirect("/admin");
  const setup = (await db.adminAccount.count()) === 0;
  return <AdminLoginForm k={key} setup={setup} />;
}
