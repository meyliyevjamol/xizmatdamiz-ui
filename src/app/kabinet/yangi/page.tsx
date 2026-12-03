import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { OnboardingWizard } from "@/components/onboarding/wizard";

export const metadata = { title: "Yangi to‘y" };

export default async function NewWeddingPage() {
  const user = await requireUser();
  // one wedding per user — open the existing one instead of creating a duplicate
  const own = await db.weddingMember.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { weddingId: true } });
  if (own) redirect(`/kabinet/${own.weddingId}`);
  return (
    <div className="container-page py-6 sm:py-10">
      <OnboardingWizard firstName={user.fullName.split(" ")[0]} />
    </div>
  );
}
