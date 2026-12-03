import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Ro‘yxatdan o‘tish" };

export default async function SignupPage({ searchParams }: PageProps<"/royxatdan-otish">) {
  const { next } = await searchParams;
  if (await getUser()) redirect("/kabinet");
  return (
    <AuthShell title="Hisob yarating" description="Bir daqiqada ro‘yxatdan o‘ting — bepul.">
      <AuthForm mode="signup" next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  );
}
