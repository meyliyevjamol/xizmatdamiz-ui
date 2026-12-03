import { notFound } from "next/navigation";
import { can, requireMember } from "@/lib/access";
import { getWeddingFull } from "@/lib/queries";
import { EventsEditor } from "@/components/cabinet/events-editor";

export const metadata = { title: "Tadbirlar va manzillar" };

export default async function EventsPage({ params }: PageProps<"/kabinet/[id]/tadbirlar">) {
  const { id } = await params;
  const { member } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w) notFound();
  return (
    <>
      <div className="mb-5">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Tadbirlar va manzillar</h2>
        <p className="mt-1 max-w-2xl text-[14px] text-muted">
          Har bir marosimning vaqti va joyini kiriting. Xaritada belgilangan nuqta taklifnomada “Yandex’da ochish” va
          “Google’da ochish” tugmalari bo‘lib chiqadi.
        </p>
      </div>
      <EventsEditor weddingId={w.id} events={w.events} readOnly={!can.manageWedding(member)} />
    </>
  );
}
