import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Kirish" };

export default async function LoginPage({ searchParams }: PageProps<"/kirish">) {
  const { next, eskirgan } = await searchParams;
  if (await getUser()) redirect(typeof next === "string" && next.startsWith("/") ? next : "/kabinet");
  return (
    <AuthShell title="Xush kelibsiz" description="Davom etish uchun hisobingizga kiring.">
      {eskirgan && (
        <div className="mb-4 rounded-xl bg-warn-50 px-3.5 py-2.5 text-sm text-ink-2">Bot havolasi eskirgan. “Telegram orqali kirish” tugmasini bosing — bir bosishda kirasiz.</div>
      )}
      <AuthForm mode="login" next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  );
}
