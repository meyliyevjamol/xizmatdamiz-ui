import { notFound } from "next/navigation";
import { InvitationCard } from "@/components/invitation/card";
import { TEMPLATE_IDS } from "@/components/invitation/templates";
import type { CardData } from "@/components/invitation/types";

export const metadata = { robots: { index: false } };

/** Bare sample of one template front (no personal data). Used to photograph templates for the landing 3D carousel. */
export default async function Namuna({ params }: PageProps<"/namuna/[id]">) {
  const { id } = await params;
  if (!TEMPLATE_IDS.includes(id)) notFound();
  const data: CardData = {
    groomName: "Azizbek",
    brideName: "Madina",
    weddingDate: "2027-06-12T00:00:00.000Z",
    headline: "Nikoh to‘yimizga taklif etamiz",
    message: "Hayotimizdagi eng baxtli kunni siz bilan birga nishonlashni istaymiz. Marhamat qilib, to‘yimizning aziz mehmoni bo‘ling!",
    hosts: "Hurmat bilan, Azizbek va Madina",
    url: "https://xizmatdamiz24.uz",
    events: [{ kind: "bazm", title: "To‘y bazmi", date: "2027-06-12T00:00:00.000Z", time: "18:00", placeName: "“Navro‘z” to‘yxonasi", address: null, lat: null, lng: null }],
  };
  return (
    <>
      <style>{`html,body{margin:0;padding:0;background:#fff;min-height:0}`}</style>
      <div id="card" style={{ width: 400 }}>
        <InvitationCard data={data} template={id} side="front" ratio={148 / 210} />
      </div>
    </>
  );
}
