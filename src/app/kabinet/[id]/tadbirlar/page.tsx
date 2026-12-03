import { notFound } from "next/navigation";
import { can, requireMember } from "@/lib/access";
import { getWeddingFull } from "@/lib/queries";
import { EventsEditor } from "@/components/cabinet/events-editor";
import { PageTitle } from "@/components/ui/card";

export const metadata = { title: "Tadbirlar va manzillar" };

export default async function EventsPage({ params }: PageProps<"/kabinet/[id]/tadbirlar">) {
  const { id } = await params;
  const { member } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w) notFound();
  return (
    <>
      <PageTitle
        title="Tadbirlar va manzillar"
        description="Har bir marosimning vaqti va joyini kiriting. Xaritada belgilangan nuqta taklifnomada “Yandex’da ochish” va “Google’da ochish” tugmalari bo‘lib chiqadi."
      />
      <EventsEditor weddingId={w.id} events={w.events} readOnly={!can.manageWedding(member)} />
    </>
  );
}
